/** Persian and Arabic digits, the Persian decimal mark and thousands separators, to a plain decimal string. */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.')
    .replace(/[,٬\s]/g, '')
    .replace(/−/g, '-');
}

/** A finite number typed by a person in any digit set, otherwise null. */
export function parseNumber(input: string): number | null {
  const clean = normalizeDigits(input);
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

/** Latin digits in both languages (architecture 11.5). */
export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatSigned(value: number, decimals = 2): string {
  return `${value > 0 ? '+' : ''}${formatNumber(value, decimals)}`;
}
