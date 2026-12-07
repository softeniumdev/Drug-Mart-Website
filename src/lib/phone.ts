/**
 * Pakistani & international phone formatting helpers for website UI.
 */

export function normalizePakistanPhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return "";

  if (cleaned.startsWith("00")) {
    return normalizePakistanPhone(`+${cleaned.slice(2)}`);
  }

  if (/^\+9203\d{9}$/.test(cleaned)) {
    return `+92${cleaned.slice(4)}`;
  }

  if (/^\+\d{8,15}$/.test(cleaned)) {
    return cleaned;
  }

  if (/^03\d{9}$/.test(cleaned)) {
    return `+92${cleaned.slice(1)}`;
  }

  if (/^923\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  if (/^3\d{9}$/.test(cleaned)) {
    return `+92${cleaned}`;
  }

  return "";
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
