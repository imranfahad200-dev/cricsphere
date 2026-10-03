// Canonical Phone Number Normalization Utility for CricSphere
// Implements Core Business Rule: ONE VERIFIED MOBILE NUMBER = ONE CRICSPHERE ACCOUNT

export interface PhoneNormalizationResult {
  normalized: string;
  isValid: boolean;
  raw: string;
  countryCode: string;
  nationalNumber: string;
  error?: string;
}

/**
 * Normalizes phone numbers to standard E.164 canonical format.
 * Handles Pakistani domestic formats (03XX..., 3XX..., 923XX..., 00923XX...)
 * and international phone numbers.
 */
export function normalizePhoneNumber(rawPhone: string): PhoneNormalizationResult {
  if (!rawPhone || typeof rawPhone !== 'string') {
    return {
      normalized: '',
      isValid: false,
      raw: rawPhone || '',
      countryCode: '',
      nationalNumber: '',
      error: 'Mobile number is required',
    };
  }

  // Remove whitespace, dashes, parentheses, dots
  let cleaned = rawPhone.trim().replace(/[\s\-\(\)\.]/g, '');

  // Handle leading 00 (international call prefix)
  if (cleaned.startsWith('00')) {
    cleaned = '+' + cleaned.slice(2);
  }

  // Handle Pakistani formats
  // Domestic 11 digits: 03001234567 -> +923001234567
  if (/^03\d{9}$/.test(cleaned)) {
    cleaned = '+92' + cleaned.slice(1);
  } else if (/^3\d{9}$/.test(cleaned)) {
    // Missing leading zero: 3001234567 -> +923001234567
    cleaned = '+92' + cleaned;
  } else if (/^923\d{9}$/.test(cleaned)) {
    // 923001234567 without leading +
    cleaned = '+' + cleaned;
  }

  // If starts with digits only (e.g. international format without plus)
  if (!cleaned.startsWith('+') && /^\d{10,14}$/.test(cleaned)) {
    cleaned = '+' + cleaned;
  }

  // Validate standard E.164: + followed by 10 to 15 digits
  const e164Regex = /^\+[1-9]\d{9,14}$/;
  const isValid = e164Regex.test(cleaned);

  if (!isValid) {
    return {
      normalized: cleaned,
      isValid: false,
      raw: rawPhone,
      countryCode: '',
      nationalNumber: '',
      error: 'Please enter a valid mobile number (e.g. 0300 1234567 or +92 300 1234567)',
    };
  }

  // Extract country code & national number
  let countryCode = '+92';
  let nationalNumber = cleaned;
  if (cleaned.startsWith('+92')) {
    countryCode = '+92';
    nationalNumber = '0' + cleaned.slice(3);
  } else {
    countryCode = cleaned.slice(0, 3);
    nationalNumber = cleaned.slice(3);
  }

  return {
    normalized: cleaned,
    isValid: true,
    raw: rawPhone,
    countryCode,
    nationalNumber,
  };
}

/**
 * Pretty-formats phone number for display (e.g. +92 300 1234567)
 */
export function formatPhoneNumber(normalizedPhone: string): string {
  if (!normalizedPhone) return '';
  if (normalizedPhone.startsWith('+92') && normalizedPhone.length === 13) {
    return `${normalizedPhone.slice(0, 3)} ${normalizedPhone.slice(3, 6)} ${normalizedPhone.slice(6)}`;
  }
  return normalizedPhone;
}
