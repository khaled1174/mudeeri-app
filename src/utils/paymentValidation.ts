/**
 * Payment and Card Validation Utilities
 */

// Luhn Algorithm (Mod 10) Checksum
export function isValidLuhn(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

// Validate expiration date (MM/YY)
export function isValidExpiry(expiry: string): { isValid: boolean; message?: string } {
  const parts = expiry.split('/');
  if (parts.length !== 2) {
    return { isValid: false, message: 'صيغة تاريخ الانتهاء غير صحيحة (شهر/سنة)' };
  }

  const month = parseInt(parts[0], 10);
  const yearStr = parts[1].trim();
  const year = parseInt(yearStr.length === 2 ? `20${yearStr}` : yearStr, 10);

  if (isNaN(month) || isNaN(year) || month < 1 || month > 12) {
    return { isValid: false, message: 'الشهر يجب أن يكون بين 01 و 12' };
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-12

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return { isValid: false, message: 'البطاقة منتهية الصلاحية!' };
  }

  if (year > currentYear + 20) {
    return { isValid: false, message: 'تاريخ انتهاء البطاقة غير منطقي' };
  }

  return { isValid: true };
}

// Detect Card Brand
export function detectCardBrand(cardNumber: string): 'Visa' | 'Mastercard' | 'Mada' | 'Amex' | 'Card' {
  const clean = cardNumber.replace(/\D/g, '');
  if (!clean) return 'Card';

  // Mada Saudi Card BINs
  const madaPrefixes = [
    '4008', '4017', '4071', '4073', '4092', '4176', '4228', '4286', '4313', '4323',
    '4341', '4399', '4406', '4407', '4455', '4463', '4464', '4466', '4578', '4579',
    '4584', '4847', '4860', '5043', '5081', '5132', '5210', '5241', '5294', '5297',
    '5300', '5309', '5310', '5320', '5358', '5359', '5360', '5377', '5399', '5430',
    '5433', '5497', '5541', '5576', '5588', '5888', '6049', '6051', '6361', '9682'
  ];
  if (madaPrefixes.some((prefix) => clean.startsWith(prefix))) {
    return 'Mada';
  }

  if (clean.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(clean)) return 'Mastercard';
  if (/^3[47]/.test(clean)) return 'Amex';

  return 'Card';
}
