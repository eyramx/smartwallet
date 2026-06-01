import { BalanceCard } from "@/components/BalanceCard";
import { BarChart } from "@/components/BarChart";
import { LineChart } from "@/components/LineChart";
import { PieChart } from "@/components/PieChart";
import { ProgressCircle } from "@/components/ProgressCircle";
import { useGoal } from "@/contexts/GoalContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useTransaction } from "@/contexts/TransactionContext";
import { useWallet } from "@/contexts/WalletContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { cn } from "@/lib/utils";
import { runningBalanceForWalletScope } from "@/lib/walletBalance";
import { useRouter } from "expo-router";
import {
    ArrowDownLeft,
    ArrowLeft,
    ArrowUpRight,
    Bell,
    Search,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
    ScrollView,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

type PeriodFilter = "Daily" | "Weekly" | "Monthly" | "Year";

export default function AnalysisScreen() {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>("Daily");
  const { transactions } = useTransaction();
  const { wallets, adjustmentTotalsByWallet } = useWallet();
  const { goals } = useGoal();
  const { preferences } = usePreferences();

  // Derived metrics for current period
  const metrics = useMemo(() => {
    const now = new Date();
    let filteredTransactions = transactions;

    if (selectedPeriod === "Daily") {
      const startOfDay = new Date(now.setHours(0, 0, 0, 0));
      filteredTransactions = transactions.filter(
        (t) => new Date(t.date) >= startOfDay,
      );
    } else if (selectedPeriod === "Weekly") {
      const startOfWeek = new Date(now.setDate(now.getDate() - 7));
      filteredTransactions = transactions.filter(
        (t) => new Date(t.date) >= startOfWeek,
      );
    } else if (selectedPeriod === "Monthly") {
      const startOfMonth = new Date(now.setMonth(now.getMonth() - 1));
      filteredTransactions = transactions.filter(
        (t) => new Date(t.date) >= startOfMonth,
      );
    }

    const income = filteredTransactions
      .filter((t) => t.category?.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const expense = filteredTransactions
      .filter((t) => t.category?.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    // Bar/line chart: last few transactions in the selected period (real data only)
    const groupedData = filteredTransactions
      .slice(0, 7)
      .map((t, idx) => ({
        day: new Date(t.date).toLocaleDateString("en-US", { weekday: "short" }),
        value: t.amount,
      }))
      .reverse();

    // Grouping for Pie Chart
    const categoryMap = new Map();
    filteredTransactions
      .filter((t) => t.category?.type === "expense")
      .forEach((t) => {
        const catName = t.category?.name || "Other";
        categoryMap.set(catName, (categoryMap.get(catName) || 0) + t.amount);
      });

    const pieData = Array.from(categoryMap.entries()).map(
      ([label, value], idx) => ({
        label,
        value,
        color: ["#FF6B6B", "#4ECDC4", "#FFE66D", "#A8E6CF", "#FF8B94"][idx % 5],
      }),
    );

    return {
      income,
      expense,
      chartData: groupedData,
      pieData,
    };
  }, [transactions, selectedPeriod]);

  const availableBalance = useMemo(
    () =>
      runningBalanceForWalletScope(
        transactions,
        adjustmentTotalsByWallet,
        wallets.map((w) => w.id),
      ),
    [transactions, adjustmentTotalsByWallet, wallets],
  );

  const periodIncomeExpenseLabels = useMemo(() => {
    switch (selectedPeriod) {
      case "Daily":
        return { inc: "Today income", exp: "Today expense" };
      case "Weekly":
        return { inc: "This week income", exp: "This week expense" };
      case "Monthly":
        return { inc: "This month income", exp: "This month expense" };
      default:
        return { inc: "Period income", exp: "Period expense" };
    }
  }, [selectedPeriod]);

  return (
    <View className="flex-1 bg-secondary dark:bg-dark-bg">
      <StatusBar barStyle="light-content" />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
      >
        {/* Header (scrolls away) */}
        <View className="bg-primary dark:bg-dark-primary pt-12 pb-4 px-6">
          <View className="flex-row items-center justify-between mb-6">
            <TouchableOpacity onPress={() => router.back()}>
              <ArrowLeft size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text className="text-text-dark dark:text-white text-xl font-bold">
              Analysis
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/notifications")}
              className="w-10 h-10 bg-white dark:bg-dark-surface rounded-full items-center justify-center"
            >
              <Bell size={20} color="#1A3B34" />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <TouchableOpacity
            onPress={() => router.push("/search")}
            activeOpacity={0.7}
            className="bg-white rounded-full px-4 py-3 flex-row items-center mb-4"
          >
            <Search size={20} color="#A8C5BC" />
            <Text className="ml-2 flex-1 text-base text-text-gray dark:text-dark-text-secondary">
              Search transactions
            </Text>
          </TouchableOpacity>
        </View>

        {/* Balance Card (sticky) */}
        <View className="px-6 py-3 bg-transparent">
          <BalanceCard
            availableBalance={availableBalance}
            periodIncome={metrics.income}
            periodExpense={metrics.expense}
            expensePercentage={
              metrics.income > 0 ? (metrics.expense / metrics.income) * 100 : 0
            }
            balanceSubtitle="All wallets combined · Manual top-ups + income − expenses (all time)"
            periodIncomeLabel={periodIncomeExpenseLabels.inc}
            periodExpenseLabel={periodIncomeExpenseLabels.exp}
            periodCaption="Analysis period counts categorized transactions only (not manual Adjust balance)."
            onCurrencyPress={() => router.push("/profile/settings")}
            onAddFundsPress={() => router.push("/adjust-balance")}
          />
        </View>

        {/* Main Content */}
        <View className="px-6 pt-6">
          {/* Period Filter */}
          <View className="flex-row mb-6 bg-white/50 rounded-full p-1">
            {(["Daily", "Weekly", "Monthly", "Year"] as PeriodFilter[]).map(
              (period) => (
                <TouchableOpacity
                  key={period}
                  onPress={() => setSelectedPeriod(period)}
                  className={cn(
                    "flex-1 py-3 rounded-full items-center",
                    selectedPeriod === period ? "bg-primary" : "bg-transparent",
                  )}
                >
                  <Text
                    className={cn(
                      "font-semibold text-sm",
                      selectedPeriod === period
                        ? "text-white"
                        : "text-text-gray",
                    )}
                  >
                    {period}
                  </Text>
                </TouchableOpacity>
              ),
            )}
          </View>

          {/* Bar Chart */}
          <BarChart
            data={metrics.chartData}
            maxValue={Math.max(...metrics.chartData.map((d) => d.value), 100)}
          />

          {/* Income & Expense Cards */}
          <View className="flex-row gap-4 mb-6">
            {/* Income */}
            <View className="flex-1 bg-white dark:bg-dark-surface rounded-3xl p-6 items-center">
              <View className="w-12 h-12 bg-primary/20 rounded-xl items-center justify-center mb-3">
                <ArrowUpRight size={24} color="#00D9A3" />
              </View>
              <Text className="text-text-gray text-sm mb-2">Income</Text>
              <Text className="text-text-dark dark:text-dark-text font-bold text-lg">
                {formatCurrency(metrics.income, preferences.currency)}
              </Text>
            </View>

            {/* Expense */}
            <View className="flex-1 bg-white dark:bg-dark-surface rounded-3xl p-6 items-center">
              <View className="w-12 h-12 bg-blue-500/20 rounded-xl items-center justify-center mb-3">
                <ArrowDownLeft size={24} color="#3B82F6" />
              </View>
              <Text className="text-text-gray text-sm mb-2">Expense</Text>
              <Text className="text-blue-500 font-bold text-lg">
                {formatCurrency(metrics.expense, preferences.currency)}
              </Text>
            </View>
          </View>

          {/* Spending by Category - Pie Chart */}
          <View className="mb-6 rounded-3xl bg-white dark:bg-dark-surface p-6">
            <Text className="mb-4 text-lg font-bold text-text-dark dark:text-dark-text">
              Spending by Category
            </Text>
            <PieChart data={metrics.pieData} />
          </View>

          {/* Spending Trend - Line Chart */}
          <View className="mb-6 rounded-3xl bg-white dark:bg-dark-surface p-6">
            <Text className="mb-4 text-lg font-bold text-text-dark dark:text-dark-text">
              Spending Trend
            </Text>
            <LineChart
              data={metrics.chartData.map((item) => ({
                label: item.day,
                value: item.value,
              }))}
            />
          </View>

          {/* My Targets */}
          <Text className="mb-4 text-lg font-bold text-text-dark dark:text-dark-text">
            My Targets
          </Text>

          {/* Progress Circles */}
          <View className="mb-6 flex-row flex-wrap gap-4">
            {goals.slice(0, 3).map((goal) => (
              <ProgressCircle
                key={goal.id}
                percentage={(goal.currentAmount / goal.targetAmount) * 100}
                label={goal.name}
              />
            ))}
            {goals.length === 0 && (
              <Text className="text-text-gray italic">
                No specific goals set
              </Text>
            )}
          </View>

          {/* Bottom Spacing */}
          <View className="h-24" />
        </View>
      </ScrollView>
    </View>
  );
}
