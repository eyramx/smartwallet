/** Start of current budget window (Monday-start week; calendar month). */
export function startOfBudgetPeriod(
  period: "weekly" | "monthly",
  now = new Date(),
): Date {
  if (period === "monthly") {
    return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  }
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = (day + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}
