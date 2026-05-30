import { useBudget } from "@/contexts/BudgetContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { claimBudgetAlertSlot } from "@/lib/budgetAlertDedupe";
import {
    configureNotificationChannels,
    presentBudgetAlertNotification,
    requestNotificationPermissions,
    syncGoalReminderSchedule,
    syncWeeklySummarySchedule,
} from "@/lib/notifications";
import { useUserData } from "@/lib/auth";
import * as React from "react";
import { Platform } from "react-native";

/**
 * Hooks OS notifications into saved preferences (no bank feeds — local schedules + threshold alerts).
 */
export function NotificationCoordinator() {
  const user = useUserData();
  const { preferences } = usePreferences();
  const { budgets } = useBudget();

  React.useEffect(() => {
    if (Platform.OS === "web") return;

    let cancelled = false;
    (async () => {
      await configureNotificationChannels();
      if (!preferences.notificationsEnabled) {
        await syncWeeklySummarySchedule(false);
        await syncGoalReminderSchedule(false);
        return;
      }
      const ok = await requestNotificationPermissions();
      if (cancelled || !ok) return;

      await syncWeeklySummarySchedule(preferences.weeklyReports);
      await syncGoalReminderSchedule(preferences.goalReminders);
    })();

    return () => {
      cancelled = true;
    };
  }, [
    preferences.notificationsEnabled,
    preferences.weeklyReports,
    preferences.goalReminders,
  ]);

  const budgetSignature = React.useMemo(
    () =>
      budgets
        .map(
          (b) =>
            `${b.id}:${b.spent.toFixed(2)}:${b.amount}:${b.alertThreshold}:${b.period}`,
        )
        .join("|"),
    [budgets],
  );

  React.useEffect(() => {
    if (
      Platform.OS === "web" ||
      !user ||
      !preferences.notificationsEnabled ||
      !preferences.budgetAlerts
    ) {
      return;
    }

    let cancelled = false;
    (async () => {
      const ok = await requestNotificationPermissions();
      if (!ok || cancelled) return;

      for (const b of budgets) {
        if (b.amount <= 0) continue;
        const pct = (b.spent / b.amount) * 100;
        if (pct < b.alertThreshold) continue;

        const first = await claimBudgetAlertSlot(b.id, b.period);
        if (!first || cancelled) continue;

        await presentBudgetAlertNotification({
          title: `Budget · ${b.category?.name ?? "Category"}`,
          body: `${formatCurrency(b.spent, preferences.currency)} of ${formatCurrency(b.amount, preferences.currency)} (${pct.toFixed(0)}%) — ${b.period} limit.`,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    user,
    budgetSignature,
    preferences.notificationsEnabled,
    preferences.budgetAlerts,
    preferences.currency,
  ]);

  return null;
}
