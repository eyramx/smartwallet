import { CategoryIcon } from "@/components/CategoryIcon";
import { TransactionCard } from "@/components/TransactionCard";
import { useTransaction } from "@/contexts/TransactionContext";
import { Transaction } from "@/lib/TransactionService";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Calendar } from "lucide-react-native";
import * as React from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";

function groupTransactionsByMonth(transactions: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const d = new Date(tx.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const arr = map.get(key) ?? [];
    arr.push(tx);
    map.set(key, arr);
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, items]) => {
      const d = new Date(items[0].date);
      const label = d.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      });
      return { key, label, items };
    });
}

export function CategoryInsightScreen({
  title,
  matchNames,
}: {
  title: string;
  matchNames: string[];
}) {
  const router = useRouter();
  const { transactions, loading } = useTransaction();
  const { preferences } = usePreferences();

  const filtered = React.useMemo(() => {
    const names = matchNames.map((m) => m.toLowerCase());
    return transactions
      .filter((tx) => names.includes(tx.category.name.trim().toLowerCase()))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, matchNames]);

  const sections = React.useMemo(() => groupTransactionsByMonth(filtered), [filtered]);

  const expenseTotal = React.useMemo(
    () =>
      filtered
        .filter((t) => t.category.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    [filtered],
  );

  const incomeTotal = React.useMemo(
    () =>
      filtered
        .filter((t) => t.category.type === "income")
        .reduce((s, t) => s + t.amount, 0),
    [filtered],
  );

  const fmt = React.useCallback(
    (n: number) => formatCurrency(n, preferences.currency),
    [preferences.currency],
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-secondary dark:bg-dark-bg">
        <ActivityIndicator size="large" color="#02C38E" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">{title}</Text>
        <TouchableOpacity
          onPress={() => router.push("/calendar")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Calendar size={20} color="#00D9A3" />
        </TouchableOpacity>
      </View>

      <View className="mb-4 px-6">
        <View className="rounded-3xl bg-secondary p-5 dark:bg-dark-surface">
          <Text className="mb-1 text-base text-text-gray dark:text-dark-text-secondary">
            Totals for this category
          </Text>
          <Text className="text-lg font-semibold text-text-dark dark:text-dark-text">
            Expenses {fmt(expenseTotal)}
          </Text>
          {incomeTotal > 0 ? (
            <Text className="mt-1 text-lg font-semibold text-primary dark:text-dark-primary">
              Income {fmt(incomeTotal)}
            </Text>
          ) : null}
          <Text className="mt-2 text-sm text-text-gray dark:text-dark-text-secondary">
            {filtered.length} transaction{filtered.length === 1 ? "" : "s"}
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-6 dark:bg-dark-bg">
        {sections.length === 0 ? (
          <Text className="py-8 text-center text-text-gray dark:text-dark-text-secondary">
            No transactions use this category yet. Add one from the home screen or Transactions tab.
          </Text>
        ) : (
          sections.map((section) => (
            <View key={section.key} className="mb-6">
              <Text className="mb-4 text-lg font-semibold text-text-dark dark:text-dark-text">
                {section.label}
              </Text>
              <View className="gap-3">
                {section.items.map((tx) => {
                  const d = new Date(tx.date);
                  const timeStr = d.toLocaleTimeString(undefined, {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const dateStr = d.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  });
                  return (
                    <TransactionCard
                      key={tx.id}
                      icon={
                        <CategoryIcon
                          iconName={tx.category.icon}
                          size={26}
                          color="#FFFFFF"
                        />
                      }
                      title={
                        tx.description?.trim()
                          ? tx.description
                          : tx.category.name
                      }
                      category={tx.category.name}
                      walletName={tx.wallet?.name}
                      amount={tx.amount}
                      type={tx.category.type}
                      iconBg={tx.category.color}
                      time={timeStr}
                      date={dateStr}
                    />
                  );
                })}
              </View>
            </View>
          ))
        )}

        <View className="items-center py-8">
          <TouchableOpacity
            className="rounded-full bg-primary px-12 py-4 dark:bg-dark-primary"
            onPress={() => router.push("/add-transaction")}
          >
            <Text className="text-base font-semibold text-white">Add transaction</Text>
          </TouchableOpacity>
        </View>

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
