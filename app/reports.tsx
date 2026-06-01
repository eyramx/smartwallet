import { Button } from "@/components/Button";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useTransaction } from "@/contexts/TransactionContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
    ArrowLeft,
    Calendar,
    Download,
    FileSpreadsheet,
    FileText,
    Upload,
} from "lucide-react-native";
import React, { useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Share,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function ReportsScreen() {
  const router = useRouter();
  const { transactions } = useTransaction();
  const { preferences } = usePreferences();
  const [selectedPeriod, setSelectedPeriod] = useState<
    "week" | "month" | "year"
  >("month");
  const [isExporting, setIsExporting] = useState(false);

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const start = new Date(now);

    if (selectedPeriod === "week") {
      start.setDate(now.getDate() - 7);
    } else if (selectedPeriod === "month") {
      start.setMonth(now.getMonth() - 1);
    } else {
      start.setFullYear(now.getFullYear() - 1);
    }

    return transactions.filter((t) => new Date(t.date) >= start);
  }, [transactions, selectedPeriod]);

  const quickIncome = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.category.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions],
  );
  const quickExpense = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.category.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions],
  );

  const generateCSV = async () => {
    if (filteredTransactions.length === 0) {
      Alert.alert("No Data", "No transactions to export");
      return;
    }

    setIsExporting(true);
    try {
      const headers = ["Date", "Description", "Category", "Type", "Amount"];
      const data = filteredTransactions.map((t) => [
        new Date(t.date).toLocaleDateString(),
        `"${t.description}"`, // Quote to handle commas in description
        t.category.name,
        t.category.type,
        t.amount.toFixed(2),
      ]);

      const csv = [headers, ...data].map((row) => row.join(",")).join("\n");

      // Share the CSV text directly
      try {
        await Share.share({
          message: csv,
          title: "Share Transactions CSV",
        });
      } catch (err) {
        // User cancelled share
        if ((err as any).code !== "E_SHARE_CANCELLED") {
          Alert.alert(
            "Success",
            `${filteredTransactions.length} transactions exported as CSV.`,
          );
        }
      }
    } catch (error) {
      console.error("CSV export error:", error);
      Alert.alert("Error", "Failed to export CSV. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const generateSummaryReport = async () => {
    if (filteredTransactions.length === 0) {
      Alert.alert("No Data", "No transactions to export");
      return;
    }

    setIsExporting(true);
    try {
      const income = filteredTransactions
        .filter((t) => t.category.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

      const expenses = filteredTransactions
        .filter((t) => t.category.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

      const savings = income - expenses;
      const savingsRate =
        income > 0 ? ((savings / income) * 100).toFixed(1) : "0";

      const fmt = (n: number) => formatCurrency(n, preferences.currency);

      // Generate formatted report text
      const report = `FINWISE FINANCIAL REPORT\nGenerated: ${new Date().toLocaleString()}\n\n${"=".repeat(50)}\nFINANCIAL SUMMARY\n${"=".repeat(50)}\n\nTotal Income:       ${fmt(income)}\nTotal Expenses:     ${fmt(expenses)}\nNet Savings:        ${fmt(savings)}\nSavings Rate:       ${savingsRate}%\n\n${"=".repeat(50)}\nEXPENSE BREAKDOWN\n${"=".repeat(50)}\n\n`;

      const categoryBreakdown = filteredTransactions
        .filter((t) => t.category.type === "expense")
        .reduce(
          (acc, t) => {
            acc[t.category.name] = (acc[t.category.name] || 0) + t.amount;
            return acc;
          },
          {} as Record<string, number>,
        );

      const sortedCategories = Object.entries(categoryBreakdown).sort(
        ([, a], [, b]) => b - a,
      );

      const categoryList = sortedCategories
        .map(([cat, amt]) => `${cat.padEnd(25)} ${fmt(amt)}`)
        .join("\n");

      const transactionsList = filteredTransactions
        .slice(0, 50) // Show first 50 transactions
        .map(
          (t) =>
            `${new Date(t.date).toLocaleDateString().padEnd(15)} ${t.description.padEnd(25)} ${fmt(t.amount)}`,
        )
        .join("\n");

      const fullReport = `${report}${categoryList}\n\n${"=".repeat(50)}\nRECENT TRANSACTIONS (First 50)\n${"=".repeat(50)}\n\n${transactionsList}\n\n${"=".repeat(50)}\nEnd of Report\n`;

      // Share the report text directly
      try {
        await Share.share({
          message: fullReport,
          title: "Share Financial Report",
        });
      } catch (err) {
        // User cancelled share
        if ((err as any).code !== "E_SHARE_CANCELLED") {
          Alert.alert(
            "Success",
            "Financial report exported.\n\nReport includes income, expenses, categories, and recent transactions.",
          );
        }
      }
    } catch (error) {
      console.error("Report export error:", error);
      Alert.alert("Error", "Failed to export report. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const generatePeriodReport = () => {
    const income = filteredTransactions
      .filter((t) => t.category.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = filteredTransactions
      .filter((t) => t.category.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const savings = income - expenses;
    const savingsRate =
      income > 0 ? ((savings / income) * 100).toFixed(1) : "0";

    const fmt = (n: number) => formatCurrency(n, preferences.currency);

    const categoryBreakdown = filteredTransactions
      .filter((t) => t.category.type === "expense")
      .reduce(
        (acc, t) => {
          acc[t.category.name] = (acc[t.category.name] || 0) + t.amount;
          return acc;
        },
        {} as Record<string, number>,
      );

    const topCategories = Object.entries(categoryBreakdown)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);

    Alert.alert(
      `${selectedPeriod.toUpperCase()} Financial Report`,
      `Total Income: ${fmt(income)}\nTotal Expenses: ${fmt(expenses)}\nNet Savings: ${fmt(savings)}\nSavings Rate: ${savingsRate}%\n\nTop Spending Categories:\n${topCategories.map(([cat, amt]) => `• ${cat}: ${fmt(amt)}`).join("\n")}`,
      [{ text: "OK" }],
    );
  };

  return (
    <View className="flex-1 bg-secondary dark:bg-dark-bg">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="bg-white dark:bg-dark-surface px-6 pb-4 pt-14">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.back()}
            className="mr-4 rounded-full bg-secondary dark:bg-dark-bg p-2"
          >
            <ArrowLeft size={24} color="#1A3B34" />
          </TouchableOpacity>
          <Text className="flex-1 text-2xl font-bold text-text-dark dark:text-dark-text">
            Reports & Export
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1 px-6 py-6">
        {/* Period Selection */}
        <Text className="mb-3 text-base font-semibold text-text-dark dark:text-dark-text">
          Report Period
        </Text>
        <View className="mb-6 flex-row gap-2">
          {(["week", "month", "year"] as const).map((period) => (
            <TouchableOpacity
              key={period}
              onPress={() => setSelectedPeriod(period)}
              className={`flex-1 rounded-xl py-3 ${
                selectedPeriod === period
                  ? "bg-primary dark:bg-dark-primary"
                  : "bg-white dark:bg-dark-surface"
              }`}
            >
              <Text
                className={`text-center font-medium ${
                  selectedPeriod === period
                    ? "text-white"
                    : "text-text-dark dark:text-dark-text"
                }`}
              >
                This {period.charAt(0).toUpperCase() + period.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Export Options */}
        <Text className="mb-3 text-base font-semibold text-text-dark dark:text-dark-text">
          Export Formats
        </Text>

        <TouchableOpacity
          onPress={() => router.push("/import-csv")}
          className="mb-3 flex-row items-center rounded-2xl bg-white dark:bg-dark-surface p-4"
        >
          <View className="mr-4 h-12 w-12 items-center justify-center rounded-xl bg-teal-100 dark:bg-teal-900/30">
            <Upload size={24} color="#0D9488" />
          </View>
          <View className="flex-1">
            <Text className="mb-1 text-base font-semibold text-text-dark dark:text-dark-text">
              Import CSV
            </Text>
            <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
              Map columns and load transactions into a wallet
            </Text>
          </View>
          <Download size={20} color="#6B7280" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={generateCSV}
          disabled={isExporting}
          className="mb-3 flex-row items-center rounded-2xl bg-white dark:bg-dark-surface p-4 opacity-100"
        >
          <View className="mr-4 h-12 w-12 items-center justify-center rounded-xl bg-green-100 dark:bg-green-900/30">
            {isExporting ? (
              <ActivityIndicator size="small" color="#10B981" />
            ) : (
              <FileSpreadsheet size={24} color="#10B981" />
            )}
          </View>
          <View className="flex-1">
            <Text className="mb-1 text-base font-semibold text-text-dark dark:text-dark-text">
              {isExporting ? "Exporting..." : "Export to CSV"}
            </Text>
            <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
              Download transactions as spreadsheet
            </Text>
          </View>
          <Download size={20} color="#6B7280" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={generateSummaryReport}
          disabled={isExporting}
          className="mb-3 flex-row items-center rounded-2xl bg-white dark:bg-dark-surface p-4 opacity-100"
        >
          <View className="mr-4 h-12 w-12 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/30">
            {isExporting ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <FileText size={24} color="#EF4444" />
            )}
          </View>
          <View className="flex-1">
            <Text className="mb-1 text-base font-semibold text-text-dark dark:text-dark-text">
              {isExporting ? "Generating..." : "Share Summary Report"}
            </Text>
            <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
              Share a formatted text report for this period
            </Text>
          </View>
          <Download size={20} color="#6B7280" />
        </TouchableOpacity>

        {/* Reports */}
        <Text className="mb-3 mt-4 text-base font-semibold text-text-dark dark:text-dark-text">
          Financial Reports
        </Text>

        <TouchableOpacity
          onPress={generatePeriodReport}
          className="mb-3 rounded-2xl bg-white dark:bg-dark-surface p-4"
        >
          <View className="mb-3 flex-row items-center">
            <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-primary/20 dark:bg-dark-primary/20">
              <Calendar size={20} color="#02C38E" />
            </View>
            <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
              Period Summary
            </Text>
          </View>
          <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
            Income, expenses, and savings overview
          </Text>
        </TouchableOpacity>

        <View className="rounded-2xl bg-white dark:bg-dark-surface p-4">
          <Text className="mb-2 text-base font-semibold text-text-dark dark:text-dark-text">
            Tax Summary
          </Text>
          <Text className="mb-4 text-sm text-text-gray dark:text-dark-text-secondary">
            Coming soon: Tax-ready summaries for filing (FinWise does not provide tax advice).
          </Text>
          <Button title="Coming Soon" variant="secondary" />
        </View>

        {/* Quick Stats */}
        <View className="mt-6 rounded-2xl bg-white dark:bg-dark-surface p-4">
          <Text className="mb-4 text-base font-semibold text-text-dark dark:text-dark-text">
            Quick Stats
          </Text>
          <View className="gap-3">
            <View className="flex-row justify-between">
              <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
                Total Transactions
              </Text>
              <Text className="text-sm font-semibold text-text-dark dark:text-dark-text">
                {filteredTransactions.length}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
                This Month&apos;s Income
              </Text>
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                {formatCurrency(quickIncome, preferences.currency)}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
                This Month&apos;s Expenses
              </Text>
              <Text className="text-sm font-semibold text-red-500">
                {formatCurrency(quickExpense, preferences.currency)}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
