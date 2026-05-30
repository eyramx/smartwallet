/**
 * Format amounts using the user's ISO 4217 currency (e.g. USD, EUR, GHS).
 * Uses a sensible locale per currency so symbols look right (avoids odd "US$" on some devices).
 */
const LOCALE_FOR_CURRENCY: Record<string, string> = {
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
  GHS: "en-GH",
};

export function formatCurrency(
  amount: number,
  currencyCode: string,
  options?: Intl.NumberFormatOptions,
): string {
  const locale = LOCALE_FOR_CURRENCY[currencyCode] ?? undefined;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      ...options,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}
