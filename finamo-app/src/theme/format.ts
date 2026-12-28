const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatMoney(amount: number, currency = '₹', decimals = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? '-' : '';
  const formatted = Math.abs(safe).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${currency}${formatted}`;
}

export function currentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidMonthKey(val: string | undefined | null): val is string {
  if (!val) return false;
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(val.trim());
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = parseInt(yStr, 10) || new Date().getFullYear();
  const m = (parseInt(mStr, 10) || 1) - 1;
  const next = new Date(y, m + deltaMonths, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = (parseInt(mStr, 10) || 1) - 1;
  return `${MONTHS_SHORT[mIdx] || mStr} ${yStr}`;
}

export function formatDateShort(isoDate: string): string {
  const parts = (isoDate || '').split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const mIdx = (parseInt(m, 10) || 1) - 1;
  return `${d} ${MONTHS_SHORT[mIdx] || m} ${y}`;
}

/**
 * Exact 1:1 password strength score from static/js/main.js (#passStrengthBar).
 */
export function computePasswordStrength(val: string): number {
  let score = 0;
  if (val.length >= 8) score += 35;
  if (val.length >= 12) score += 25;
  if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score += 20;
  if (/[^A-Za-z0-9]/.test(val)) score += 20;
  return Math.min(100, score);
}
