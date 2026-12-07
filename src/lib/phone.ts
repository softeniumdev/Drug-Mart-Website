/**
 * Pakistani phone formatting and strict +92 3XXXXXXXXX validation helpers.
 */

/**
 * Normalizes Pakistani input formats (03054294420, 3054294420, 923054294420, +923054294420)
 * into E.164 format (+923054294420). Returns "" if not a valid 10-digit PK mobile number.
 */
export function normalizePakistanPhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return "";

  if (cleaned.startsWith("0092")) {
    return normalizePakistanPhone(`+${cleaned.slice(2)}`);
  }

  // Handle +920305... typo -> +92305...
  if (/^\+9203\d{9}$/.test(cleaned)) {
    return `+92${cleaned.slice(4)}`;
  }

  // Strict Pakistani mobile E.164: +92 followed by 3 and 9 digits (+923054294420)
  if (/^\+923\d{9}$/.test(cleaned)) {
    return cleaned;
  }

  // Local Pakistani format: 03XXXXXXXXX -> +923XXXXXXXXX
  if (/^03\d{9}$/.test(cleaned)) {
    return `+92${cleaned.slice(1)}`;
  }

  // Without '+': 923XXXXXXXXX -> +923XXXXXXXXX
  if (/^923\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  // Bare 10-digit subscriber number: 3XXXXXXXXX -> +923XXXXXXXXX
  if (/^3\d{9}$/.test(cleaned)) {
    return `+92${cleaned}`;
  }

  return "";
}

/**
 * Extracts the 10-digit subscriber part (3XXXXXXXXX) for display alongside a "+92" prefix badge.
 * Allows typing a temporary leading "0" until "03..." converts to "3...".
 */
export function sanitizePkSubscriberInput(raw: string): string {
  let digits = raw.replace(/\D/g, "");

  if (digits.startsWith("0092")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("92") && digits.length > 2) {
    digits = digits.slice(2);
  }

  if (digits.startsWith("03")) {
    digits = digits.slice(1);
  } else if (digits.startsWith("0") && digits.length > 1) {
    digits = digits.slice(1);
  }

  return digits.slice(0, 10);
}

/** Formats 10 subscriber digits (3054294420) as "305 4294420" for readability. */
export function formatPkSubscriberDisplay(subscriberDigits: string): string {
  const digits = subscriberDigits.slice(0, 10);
  if (digits.length <= 3) return digits;
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}

export function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return "";
  const normalized = normalizePakistanPhone(raw) || raw.trim();
  const match = normalized.match(/^\+92(3\d{2})(\d{7})$/);
  if (match) {
    return `+92 ${match[1]} ${match[2]}`;
  }
  return normalized;
}
