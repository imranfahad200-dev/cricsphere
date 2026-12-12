import { PaymentProviderType, PaymentOrder, PaymentProduct } from '../types';

export interface ProviderCapability {
  supportsRecurring: boolean;
  supportsRefunds: boolean;
  supportsWebhooks: boolean;
  supportsMobileWallet: boolean;
  supportsQrScan: boolean;
  supports3DSecure: boolean;
  requiresStepUpReauth: boolean;
}

export interface PaymentProviderAdapter {
  providerId: PaymentProviderType;
  displayName: string;
  shortCode: string;
  accentColor: string;
  badgeLabel?: string;
  isPakistanFirst: boolean;
  description: string;
  capabilities: ProviderCapability;
  instructions: {
    en: string;
    ur: string;
  };
  validateAccountInput?: (identifier: string) => { valid: boolean; message?: string };
}

export const JazzCashAdapter: PaymentProviderAdapter = {
  providerId: 'JazzCash',
  displayName: 'JazzCash Mobile Wallet',
  shortCode: 'JC',
  accentColor: 'from-red-600 to-rose-700',
  badgeLabel: 'Jazz / Warid',
  isPakistanFirst: true,
  description: 'Instant mobile account debit via USSD MPIN prompt or JazzCash App push notification across Pakistan.',
  capabilities: {
    supportsRecurring: false,
    supportsRefunds: true,
    supportsWebhooks: true,
    supportsMobileWallet: true,
    supportsQrScan: true,
    supports3DSecure: false,
    requiresStepUpReauth: false,
  },
  instructions: {
    en: 'You will receive an MPIN prompt on your registered Jazz/Warid mobile phone. Enter your 4-digit MPIN within 60 seconds to approve payment.',
    ur: 'You will receive an MPIN prompt on your registered mobile phone. Enter your 4-digit MPIN within 60 seconds to approve payment.',
  },
  validateAccountInput: (phone: string) => {
    const cleaned = phone.replace(/[^0-9]/g, '');
    if (!cleaned.match(/^(03\d{9}|923\d{9})$/)) {
      return { valid: false, message: 'Please enter a valid Pakistani mobile number (e.g., 03001234567).' };
    }
    return { valid: true };
  },
};

export const EasypaisaAdapter: PaymentProviderAdapter = {
  providerId: 'Easypaisa',
  displayName: 'Easypaisa Direct Account',
  shortCode: 'EP',
  accentColor: 'from-emerald-600 to-teal-700',
  badgeLabel: 'Telenor Bank',
  isPakistanFirst: true,
  description: 'Real-time digital payment via Easypaisa Mobile Wallet or OTC retail vouchers.',
  capabilities: {
    supportsRecurring: false,
    supportsRefunds: true,
    supportsWebhooks: true,
    supportsMobileWallet: true,
    supportsQrScan: true,
    supports3DSecure: false,
    requiresStepUpReauth: false,
  },
  instructions: {
    en: 'Approve the direct debit notification on your Easypaisa Mobile App or dial *786# to authorize this transaction.',
    ur: 'Approve the direct debit notification on your Easypaisa Mobile App or dial *786# to authorize this transaction.',
  },
  validateAccountInput: (phone: string) => {
    const cleaned = phone.replace(/[^0-9]/g, '');
    if (!cleaned.match(/^(03\d{9}|923\d{9})$/)) {
      return { valid: false, message: 'Please enter a valid Easypaisa mobile number.' };
    }
    return { valid: true };
  },
};

export const RaastBankAdapter: PaymentProviderAdapter = {
  providerId: 'RaastBank',
  displayName: 'Raast SBP Instant Payment',
  shortCode: 'RAAST',
  accentColor: 'from-cyan-600 to-blue-700',
  badgeLabel: 'State Bank SBP',
  isPakistanFirst: true,
  description: 'National Instant Payment System by State Bank of Pakistan (SBP). Zero-fee bank account transfers via Raast ID or IBAN.',
  capabilities: {
    supportsRecurring: false,
    supportsRefunds: true,
    supportsWebhooks: true,
    supportsMobileWallet: false,
    supportsQrScan: true,
    supports3DSecure: true,
    requiresStepUpReauth: false,
  },
  instructions: {
    en: 'Scan the dynamic SBP Raast QR code or transfer to the generated Raast payment identifier via your bank mobile banking app.',
    ur: 'Scan the dynamic SBP Raast QR code or complete the payment via your banking app.',
  },
};

export const CardAdapter: PaymentProviderAdapter = {
  providerId: 'Card',
  displayName: 'Debit / Credit Card (Pakistan & Intl)',
  shortCode: 'CARD',
  accentColor: 'from-purple-600 to-indigo-700',
  badgeLabel: '3D Secure 2.0',
  isPakistanFirst: true,
  description: 'Pay securely using PayPak, Visa, or Mastercard with bank-verified 3D Secure OTP authentication.',
  capabilities: {
    supportsRecurring: true,
    supportsRefunds: true,
    supportsWebhooks: true,
    supportsMobileWallet: false,
    supportsQrScan: false,
    supports3DSecure: true,
    requiresStepUpReauth: false,
  },
  instructions: {
    en: 'Your card is protected with tokenized transmission. You will be prompted for your bank One-Time Password (OTP) for 3D Secure authorization.',
    ur: 'Your card is protected with 3D Secure. Enter the One-Time Password (OTP) from your bank.',
  },
};

export const InternationalCardAdapter: PaymentProviderAdapter = {
  providerId: 'InternationalCard',
  displayName: 'International Cards (Global)',
  shortCode: 'INTL',
  accentColor: 'from-blue-600 to-indigo-800',
  badgeLabel: 'Global Gateway',
  isPakistanFirst: false,
  description: 'Accepts Visa, Mastercard, American Express, and UnionPay issued anywhere globally with dynamic currency conversion.',
  capabilities: {
    supportsRecurring: true,
    supportsRefunds: true,
    supportsWebhooks: true,
    supportsMobileWallet: false,
    supportsQrScan: false,
    supports3DSecure: true,
    requiresStepUpReauth: false,
  },
  instructions: {
    en: 'International card gateway processes payments in PKR with real-time conversion. Verified by Visa and Mastercard Identity Check.',
    ur: 'Instant global payment processing via international cards.',
  },
};

export const ApplePayAdapter: PaymentProviderAdapter = {
  providerId: 'ApplePay',
  displayName: 'Apple Pay',
  shortCode: 'APPLE',
  accentColor: 'from-slate-800 to-slate-950',
  badgeLabel: 'Apple Wallet',
  isPakistanFirst: false,
  description: 'One-touch biometric checkout using Face ID or Touch ID on supported Apple devices.',
  capabilities: {
    supportsRecurring: true,
    supportsRefunds: true,
    supportsWebhooks: true,
    supportsMobileWallet: true,
    supportsQrScan: false,
    supports3DSecure: true,
    requiresStepUpReauth: false,
  },
  instructions: {
    en: 'Double-click the side button on your Apple device and authenticate with Face ID to pay.',
    ur: 'Instant Apple Pay checkout verified with Face ID or Touch ID.',
  },
};

export const GooglePayAdapter: PaymentProviderAdapter = {
  providerId: 'GooglePay',
  displayName: 'Google Pay',
  shortCode: 'GPAY',
  accentColor: 'from-amber-600 to-orange-700',
  badgeLabel: 'Google Wallet',
  isPakistanFirst: false,
  description: 'Seamless checkout backed by cards saved in your Google Account.',
  capabilities: {
    supportsRecurring: true,
    supportsRefunds: true,
    supportsWebhooks: true,
    supportsMobileWallet: true,
    supportsQrScan: false,
    supports3DSecure: true,
    requiresStepUpReauth: false,
  },
  instructions: {
    en: 'Authorize payment using the card saved in your Google Wallet with biometrics.',
    ur: 'Fast and secure payment using the card saved in your Google Wallet.',
  },
};

export const ALL_PAYMENT_PROVIDERS: PaymentProviderAdapter[] = [
  JazzCashAdapter,
  EasypaisaAdapter,
  RaastBankAdapter,
  CardAdapter,
  InternationalCardAdapter,
  ApplePayAdapter,
  GooglePayAdapter,
];

export function getProviderAdapter(provider: PaymentProviderType): PaymentProviderAdapter {
  const found = ALL_PAYMENT_PROVIDERS.find((p) => p.providerId === provider);
  return found || JazzCashAdapter;
}
