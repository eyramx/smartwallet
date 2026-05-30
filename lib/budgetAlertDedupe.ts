import AsyncStorage from "@react-native-async-storage/async-storage";
import { startOfBudgetPeriod } from "@/lib/budgetPeriod";

function storageKey(budgetId: string, period: "weekly" | "monthly"): string {
  const now = new Date();
  if (period === "monthly") {
    return `budgetAlert:${budgetId}:m:${now.getFullYear()}-${now.getMonth()}`;
  }
  const wk = startOfBudgetPeriod("weekly", now).toISOString().slice(0, 10);
  return `budgetAlert:${budgetId}:w:${wk}`;
}

/** Returns true if we should fire (first crossing this period); persists dedupe key after you notify. */
export async function claimBudgetAlertSlot(
  budgetId: string,
  period: "weekly" | "monthly",
): Promise<boolean> {
  const key = storageKey(budgetId, period);
  const prev = await AsyncStorage.getItem(key);
  if (prev) return false;
  await AsyncStorage.setItem(key, "1");
  return true;
}
