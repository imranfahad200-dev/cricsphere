import net from 'node:net';

export type SmsGatewayProvider = 'twilio' | 'webhook' | 'unconfigured';

export interface SmsGatewayStatus {
  configured: boolean;
  provider: SmsGatewayProvider;
  senderLabel?: string;
}

export interface SendSmsOtpParams {
  toE164: string;
  localPhone: string;
  otp: string;
  reason: 'signup' | 'login' | 'recovery' | 'admin_login';
  originHost?: string;
}

export interface SendSmsOtpResult {
  sent: boolean;
  configured: boolean;
  provider: SmsGatewayProvider;
  providerMessageId?: string;
  errorCode?: 'SMS_GATEWAY_NOT_CONFIGURED' | 'INVALID_GATEWAY_URL' | 'SMS_DELIVERY_FAILED';
  error?: string;
}

const PRIVATE_HOSTNAME_SUFFIXES = ['.local', '.internal', '.localhost'];

function isPrivateOrLoopbackIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map((p) => Number(p));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (version === 6) {
    const norm = ip.toLowerCase();
    if (norm === '::1' || norm === '::') return true;
    if (norm.startsWith('fe80:') || norm.startsWith('fc') || norm.startsWith('fd')) return true;
    if (norm.startsWith('::ffff:')) {
      return isPrivateOrLoopbackIp(norm.replace('::ffff:', ''));
    }
    return false;
  }
  return false;
}

/**
 * Validates that an external SMS gateway webhook URL uses HTTPS and does not
 * target loopback, link-local, metadata, or private network ranges (SSRF protection).
 */
export function validateGatewayWebhookUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'https:') {
    throw new Error('SMS_GATEWAY_URL must use HTTPS.');
  }
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname || hostname === 'localhost') {
    throw new Error('SMS_GATEWAY_URL cannot target localhost.');
  }
  if (PRIVATE_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
    throw new Error('SMS_GATEWAY_URL cannot target internal network hostnames.');
  }
  if (net.isIP(hostname) && isPrivateOrLoopbackIp(hostname)) {
    throw new Error('SMS_GATEWAY_URL cannot target private or loopback IP ranges.');
  }
  return parsed;
}

export function getSmsGatewayStatus(env: NodeJS.ProcessEnv = process.env): SmsGatewayStatus {
  const twilioSid = (env.TWILIO_ACCOUNT_SID || '').trim();
  const twilioToken = (env.TWILIO_AUTH_TOKEN || '').trim();
  const twilioFrom = (env.TWILIO_FROM_NUMBER || '').trim();
  const twilioMsgSid = (env.TWILIO_MESSAGING_SERVICE_SID || '').trim();

  if (twilioSid && twilioToken && (twilioFrom || twilioMsgSid)) {
    return {
      configured: true,
      provider: 'twilio',
      senderLabel: twilioFrom || 'MessagingService',
    };
  }

  const webhookUrl = (env.SMS_GATEWAY_URL || '').trim();
  if (webhookUrl) {
    try {
      validateGatewayWebhookUrl(webhookUrl);
      return {
        configured: true,
        provider: 'webhook',
        senderLabel: (env.SMS_GATEWAY_SENDER_ID || 'CricSphere').trim() || 'CricSphere',
      };
    } catch {
      return {
        configured: false,
        provider: 'unconfigured',
      };
    }
  }

  return {
    configured: false,
    provider: 'unconfigured',
  };
}

/**
 * Builds a concise transactional SMS with domain-bound WebOTP / iOS autofill formatting
 * (`@<host> #<code>`) so compatible mobile browsers can safely autofill the code.
 */
export function formatOtpSmsMessage(
  otp: string,
  reason: 'signup' | 'login' | 'recovery' | 'admin_login',
  originHost?: string
): string {
  const purposeLabel =
    reason === 'admin_login'
      ? 'App Admin authentication'
      : reason === 'signup'
      ? 'account registration'
      : reason === 'recovery'
      ? 'password recovery'
      : 'sign-in verification';

  const cleanHost = (originHost || 'cricsphere.app')
    .replace(/^https?:\/\//i, '')
    .replace(/:\d+$/, '')
    .split('/')[0]
    .trim();

  const lines = [
    `Your CricSphere ${purposeLabel} OTP is ${otp}.`,
    'Valid for 5 minutes. Never share this code with anyone.',
  ];

  if (cleanHost && /^[a-z0-9.-]+$/i.test(cleanHost)) {
    lines.push(`@${cleanHost} #${otp}`);
  }

  return lines.join('\n');
}

export async function sendSmsOtp(
  params: SendSmsOtpParams,
  options?: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch }
): Promise<SendSmsOtpResult> {
  const env = options?.env ?? process.env;
  const fetchFn = options?.fetchImpl ?? fetch;
  const status = getSmsGatewayStatus(env);

  if (!status.configured) {
    return {
      sent: false,
      configured: false,
      provider: 'unconfigured',
      errorCode: 'SMS_GATEWAY_NOT_CONFIGURED',
      error:
        'Live SMS OTP gateway is not configured on the server. Set TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER or SMS_GATEWAY_URL in server secrets.',
    };
  }

  const bodyText = formatOtpSmsMessage(params.otp, params.reason, params.originHost);

  if (status.provider === 'twilio') {
    const accountSid = (env.TWILIO_ACCOUNT_SID || '').trim();
    const authToken = (env.TWILIO_AUTH_TOKEN || '').trim();
    const fromNumber = (env.TWILIO_FROM_NUMBER || '').trim();
    const messagingServiceSid = (env.TWILIO_MESSAGING_SERVICE_SID || '').trim();

    const form = new URLSearchParams();
    form.set('To', params.toE164);
    if (messagingServiceSid) {
      form.set('MessagingServiceSid', messagingServiceSid);
    } else {
      form.set('From', fromNumber);
    }
    form.set('Body', bodyText);

    const basicAuth = Buffer.from(`${accountSid}:${authToken}`, 'utf-8').toString('base64');

    try {
      const response = await fetchFn(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicAuth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
          signal: AbortSignal.timeout(10000),
        }
      );

      const data: any = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          sent: false,
          configured: true,
          provider: 'twilio',
          errorCode: 'SMS_DELIVERY_FAILED',
          error: data?.message || `SMS provider rejected message delivery (HTTP ${response.status}).`,
        };
      }

      return {
        sent: true,
        configured: true,
        provider: 'twilio',
        providerMessageId: data?.sid,
      };
    } catch (err: any) {
      return {
        sent: false,
        configured: true,
        provider: 'twilio',
        errorCode: 'SMS_DELIVERY_FAILED',
        error: err?.message || 'Network failure communicating with SMS provider.',
      };
    }
  }

  // Generic HTTPS Webhook Gateway
  let validatedUrl: URL;
  try {
    validatedUrl = validateGatewayWebhookUrl((env.SMS_GATEWAY_URL || '').trim());
  } catch (err: any) {
    return {
      sent: false,
      configured: false,
      provider: 'unconfigured',
      errorCode: 'INVALID_GATEWAY_URL',
      error: err?.message || 'Invalid HTTPS SMS gateway URL.',
    };
  }

  const apiKey = (env.SMS_GATEWAY_API_KEY || '').trim();
  const senderId = (env.SMS_GATEWAY_SENDER_ID || 'CricSphere').trim() || 'CricSphere';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
    headers['X-Api-Key'] = apiKey;
  }

  try {
    const response = await fetchFn(validatedUrl.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: params.toE164,
        localPhone: params.localPhone,
        senderId,
        channel: 'sms',
        purpose: params.reason,
        message: bodyText,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        sent: false,
        configured: true,
        provider: 'webhook',
        errorCode: 'SMS_DELIVERY_FAILED',
        error: data?.error || data?.message || `SMS gateway responded with HTTP ${response.status}.`,
      };
    }

    return {
      sent: true,
      configured: true,
      provider: 'webhook',
      providerMessageId: data?.messageId || data?.id || data?.sid,
    };
  } catch (err: any) {
    return {
      sent: false,
      configured: true,
      provider: 'webhook',
      errorCode: 'SMS_DELIVERY_FAILED',
      error: err?.message || 'Network failure communicating with HTTPS SMS gateway.',
    };
  }
}
