export const numberFormat = new Intl.NumberFormat("en-US");
export const currencyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatPercent(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(3)}%`;
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(`${date}T00:00:00Z`));
}
