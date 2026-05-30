import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { TrendingDown, Plus } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";

interface BalanceCardProps {
  /** Manual adjustments + all-time income − expenses for current wallet scope */
  availableBalance: number;
  periodIncome: number;
  periodExpense: number;
  expensePercentage?: number;
  /** e.g. "This Monthly" vs "All-time" */
  periodIncomeLabel?: string;
  periodExpenseLabel?: string;
  balanceSubtitle?: string;
  /** Explains what the period strip includes */
  periodCaption?: string;
  onAddFundsPress?: () => void;
  /** Opens currency settings (e.g. Profile → Settings → Currency) */
  onCurrencyPress?: () => void;
}

export function BalanceCard({
  availableBalance,
  periodIncome,
  periodExpense,
  expensePercentage = 0,
  periodIncomeLabel = "Period income",
  periodExpenseLabel = "Period expense",
  balanceSubtitle = "Manual adds + transactions (all time)",
  periodCaption,
  onAddFundsPress,
  onCurrencyPress,
}: BalanceCardProps) {
  const { preferences } = usePreferences();
  const fmtAvailable = formatCurrency(
    availableBalance,
    preferences.currency,
  );
  const fmtIncome = formatCurrency(periodIncome, preferences.currency);
  const fmtExpense = formatCurrency(periodExpense, preferences.currency);

  return (
    <View className="rounded-3xl bg-secondary p-6 shadow-sm dark:bg-dark-surface">
      <View className="mb-4 flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="mb-1 text-base text-text-gray dark:text-dark-text-secondary">
            Available balance
          </Text>
          <Text className="text-4xl font-bold text-text-dark dark:text-dark-text">
            {fmtAvailable}
          </Text>
          <Text className="mt-1 text-xs text-text-gray dark:text-dark-text-secondary">
            {balanceSubtitle}
          </Text>
          {onCurrencyPress ? (
            <TouchableOpacity
              onPress={onCurrencyPress}
              className="mt-2 self-start"
              accessibilityRole="button"
              accessibilityLabel="Change currency"
            >
              <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
                Currency: {preferences.currency} · Change
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {onAddFundsPress ? (
          <TouchableOpacity
            onPress={onAddFundsPress}
            className="flex-row items-center rounded-full bg-primary px-4 py-2.5 dark:bg-dark-primary"
            accessibilityRole="button"
            accessibilityLabel="Add or adjust wallet balance"
          >
            <Plus size={18} color="#fff" strokeWidth={2.5} />
            <Text className="ml-1 text-sm font-semibold text-white">Add</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between rounded-2xl bg-white/50 p-4 dark:bg-dark-bg">
        <View className="flex-row flex-1 items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface">
            <TrendingDown size={20} color="#FF6B6B" />
          </View>
          <View className="flex-1">
            <Text className="text-xs text-text-gray dark:text-dark-text-secondary">
              {periodExpenseLabel}
            </Text>
            <Text className="text-base font-bold text-text-dark dark:text-dark-text">
              {fmtExpense}
            </Text>
          </View>
        </View>

        <View className="ml-3 items-end border-l border-black/10 pl-3 dark:border-white/10">
          <Text className="text-xs text-text-gray dark:text-dark-text-secondary">
            {periodIncomeLabel}
          </Text>
          <Text className="text-base font-bold text-primary dark:text-dark-primary">
            {fmtIncome}
          </Text>
        </View>

        <View className="ml-2 rounded-full bg-red-100 px-3 py-1 dark:bg-red-900/40">
          <Text className="text-xs font-bold text-red-500 dark:text-red-300">
            {expensePercentage.toFixed(1)}%
          </Text>
        </View>
      </View>

      {periodCaption ? (
        <Text className="mt-3 text-[11px] leading-4 text-text-gray dark:text-dark-text-secondary">
          {periodCaption}
        </Text>
      ) : null}
    </View>
  );
}
