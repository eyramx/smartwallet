import { BalanceCard } from "@/components/BalanceCard";
import { CategoryIcon } from "@/components/CategoryIcon";
import { GoalsCard } from "@/components/GoalsCard";
import { TransactionCard } from "@/components/TransactionCard";
import { useBudget } from "@/contexts/BudgetContext";
import { useGoal } from "@/contexts/GoalContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useTransaction } from "@/contexts/TransactionContext";
import {
    transactionMatchesWalletFilter,
    useWallet,
} from "@/contexts/WalletContext";
import { useAuthenticationStatus, useUserData } from "@/lib/auth";
import { formatCurrency } from "@/lib/formatCurrency";
import { Transaction } from "@/lib/TransactionService";
import { cn } from "@/lib/utils";
import { runningBalanceForWalletScope } from "@/lib/walletBalance";
import { useRouter } from "expo-router";
import { Bell, Plus } from "lucide-react-native";
import * as React from "react";
import {
    ActivityIndicator,
    ScrollView,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

type PeriodFilter = "Daily" | "Weekly" | "Monthly";

export default function HomeScreen() {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] =
    React.useState<PeriodFilter>("Monthly");

  const { isLoading: authLoading } = useAuthenticationStatus();
  const user = useUserData();
  const { transactions, loading: loadingTransactions } = useTransaction();
  const { loading: loadingBudgets } = useBudget();
  const { loading: loadingGoals } = useGoal();
  const { preferences } = usePreferences();
  const {
    selectedWalletId,
    setSelectedWalletId,
    wallets,
    loading: loadingWallets,
    adjustmentTotalsByWallet,
    adjustments,
  } = useWallet();

  const visibleTransactions = React.useMemo(
    () =>
      transactions.filter((tx) =>
        transactionMatchesWalletFilter(tx.walletId, selectedWalletId),
      ),
    [transactions, selectedWalletId],
  );

  const walletIdsInScope = React.useMemo(() => {
    if (selectedWalletId === "all") return wallets.map((w) => w.id);
    return [selectedWalletId];
  }, [selectedWalletId, wallets]);

  const availableBalance = React.useMemo(
    () =>
      runningBalanceForWalletScope(
        transactions,
        adjustmentTotalsByWallet,
        walletIdsInScope,
      ),
    [transactions, adjustmentTotalsByWallet, walletIdsInScope],
  );

  const balanceScopeSubtitle =
    selectedWalletId === "all"
      ? "All wallets combined"
      : (wallets.find((w) => w.id === selectedWalletId)?.name ?? "Wallet");

  const periodIncomeExpenseLabels = React.useMemo(() => {
    if (selectedPeriod === "Monthly") {
      return { inc: "This month income", exp: "This month expense" };
    }
    if (selectedPeriod === "Weekly") {
      return { inc: "This week income", exp: "This week expense" };
    }
    return { inc: "Today income", exp: "Today expense" };
  }, [selectedPeriod]);

  const greeting = React.useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  const displayName = user?.displayName || user?.email?.split("@")[0] || "User";

  const filterDate = React.useMemo(() => {
    const date = new Date();
    if (selectedPeriod === "Daily") date.setHours(0, 0, 0, 0);
    else if (selectedPeriod === "Weekly") date.setDate(date.getDate() - 7);
    else if (selectedPeriod === "Monthly") date.setMonth(date.getMonth() - 1);
    return date;
  }, [selectedPeriod]);

  const adjustmentPeriodTotals = React.useMemo(() => {
    let topUps = 0;
    let pullouts = 0;
    const thresholdMs = filterDate.getTime();
    for (const row of adjustments) {
      if (!walletIdsInScope.includes(row.wallet_id)) continue;
      if (new Date(row.created_at).getTime() < thresholdMs) continue;
      if (row.amount > 0) topUps += row.amount;
      else pullouts += Math.abs(row.amount);
    }
    return { topUps, pullouts };
  }, [adjustments, walletIdsInScope, filterDate]);

  const incomeLastWeek = React.useMemo(() => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return visibleTransactions
      .filter(
        (tx) =>
          tx.category.type === "income" && new Date(tx.date) >= oneWeekAgo,
      )
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [visibleTransactions]);

  const foodLastWeek = React.useMemo(() => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return visibleTransactions
      .filter(
        (tx) =>
          tx.category.name.toLowerCase().includes("food") &&
          new Date(tx.date) >= oneWeekAgo,
      )
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [visibleTransactions]);

  if (
    loadingTransactions ||
    loadingBudgets ||
    loadingGoals ||
    loadingWallets ||
    authLoading
  ) {
    return (
      <View className="flex-1 bg-secondary dark:bg-dark-bg items-center justify-center">
        <ActivityIndicator size="large" color="#1A3B34" />
      </View>
    );
  }

  const filteredTransactions = visibleTransactions.filter(
    (tx) => new Date(tx.date) >= filterDate,
  );

  const totalIncome = filteredTransactions
    .filter((tx) => tx.category.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpense = filteredTransactions
    .filter((tx) => tx.category.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const displayPeriodIncome = totalIncome + adjustmentPeriodTotals.topUps;
  const displayPeriodExpense = totalExpense + adjustmentPeriodTotals.pullouts;

  const expensePercentage =
    displayPeriodIncome > 0
      ? (displayPeriodExpense / displayPeriodIncome) * 100
      : 0;

  const recentTransactions = filteredTransactions.slice(0, 5);

  return (
    <View className="flex-1 bg-secondary dark:bg-dark-bg">
      <StatusBar barStyle="light-content" />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
      >
        {/* Header Section (will scroll away) */}
        <View className="bg-primary dark:bg-dark-primary pt-12 pb-6 px-6">
          <View className="flex-row items-center justify-between mb-6">
            <View>
              <Text className="text-text-dark dark:text-white text-2xl font-bold">
                Hi, {displayName}
              </Text>
              <Text className="text-text-dark/70 dark:text-white/80 text-sm">
                {greeting}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/notifications")}
              className="w-10 h-10 bg-white dark:bg-dark-surface rounded-full items-center justify-center"
            >
              {/* @ts-ignore */}
              <Bell size={20} color="#1A3B34" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Balance Card (sticky) */}
        <View className="px-6 py-3 bg-transparent">
          <BalanceCard
            availableBalance={availableBalance}
            periodIncome={displayPeriodIncome}
            periodExpense={displayPeriodExpense}
            expensePercentage={expensePercentage}
            balanceSubtitle={`${balanceScopeSubtitle} · Manual top-ups + income − expenses (all time)`}
            periodIncomeLabel={periodIncomeExpenseLabels.inc}
            periodExpenseLabel={periodIncomeExpenseLabels.exp}
            periodCaption="Period strip includes categorized income/expense transactions plus Adjust balance top-ups and removals in this period."
            onCurrencyPress={() => router.push("/profile/settings")}
            onAddFundsPress={() =>
              router.push({
                pathname: "/adjust-balance",
                params:
                  selectedWalletId !== "all"
                    ? { walletId: selectedWalletId }
                    : {},
              })
            }
          />
        </View>

        {/* Main Content (pad inside ScrollView) */}
        <View className="px-6 pt-6">
          <GoalsCard
            revenueLastWeek={formatCurrency(
              incomeLastWeek,
              preferences.currency,
            )}
            foodLastWeek={formatCurrency(foodLastWeek, preferences.currency)}
          />

          <Text className="mb-2 text-sm font-semibold text-text-dark dark:text-dark-text">
            Ledger
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-6 max-h-12"
            contentContainerStyle={{
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <TouchableOpacity
              onPress={() => setSelectedWalletId("all")}
              className={cn(
                "mr-2 rounded-full px-4 py-2",
                selectedWalletId === "all"
                  ? "bg-primary dark:bg-dark-primary"
                  : "border border-black/10 bg-white dark:border-white/15 dark:bg-dark-surface",
              )}
            >
              <Text
                className={cn(
                  "text-sm font-semibold",
                  selectedWalletId === "all"
                    ? "text-white"
                    : "text-text-dark dark:text-dark-text",
                )}
              >
                All
              </Text>
            </TouchableOpacity>

            {wallets.map((w) => (
              <TouchableOpacity
                key={w.id}
                onPress={() => setSelectedWalletId(w.id)}
                className={cn(
                  "mr-2 rounded-full border-2 px-4 py-2",
                  selectedWalletId === w.id
                    ? "border-primary bg-primary/10 dark:border-dark-primary dark:bg-dark-primary/20"
                    : "border-transparent bg-white dark:bg-dark-surface",
                )}
              >
                <Text
                  className="text-sm font-semibold text-text-dark dark:text-dark-text"
                  numberOfLines={1}
                >
                  {w.name}
                </Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              onPress={() => router.push("/wallets" as any)}
              className="rounded-full bg-secondary px-3 py-2 dark:bg-dark-bg"
            >
              <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
                Manage
              </Text>
            </TouchableOpacity>
          </ScrollView>

          <View className="flex-row mb-6 bg-white/50 dark:bg-dark-surface/50 rounded-full p-1">
            {(["Daily", "Weekly", "Monthly"] as PeriodFilter[]).map(
              (period) => (
                <TouchableOpacity
                  key={period}
                  onPress={() => setSelectedPeriod(period)}
                  className={cn(
                    "flex-1 py-3 rounded-full items-center",
                    selectedPeriod === period
                      ? "bg-primary dark:bg-dark-primary"
                      : "bg-transparent",
                  )}
                >
                  <Text
                    className={cn(
                      "font-semibold",
                      selectedPeriod === period
                        ? "text-white"
                        : "text-text-gray dark:text-dark-text-secondary",
                    )}
                  >
                    {period}
                  </Text>
                </TouchableOpacity>
              ),
            )}
          </View>

          <View className="mb-4">
            <Text className="text-lg font-bold text-text-dark dark:text-white mb-4">
              Recent Transactions
            </Text>

            {recentTransactions.length === 0 ? (
              <Text className="text-text-gray text-center py-8">
                No transactions yet
              </Text>
            ) : (
              recentTransactions.map((tx: Transaction) => (
                <TransactionCard
                  key={tx.id}
                  icon={
                    <CategoryIcon
                      iconName={tx.category.icon}
                      size={26}
                      color="#FFFFFF"
                    />
                  }
                  iconBg={tx.category.color}
                  title={tx.description}
                  date={new Date(tx.date).toLocaleDateString()}
                  time={new Date(tx.date).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  category={tx.category.name}
                  amount={tx.amount}
                  type={tx.category.type}
                  walletName={tx.wallet?.name}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <TouchableOpacity
        onPress={() => router.push("/add-transaction" as any)}
        className="absolute bottom-8 right-6 w-14 h-14 bg-primary rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 5 }}
      >
        {/* @ts-ignore */}
        <Plus size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}
