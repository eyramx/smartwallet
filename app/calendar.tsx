import { CategoryIcon } from "@/components/CategoryIcon";
import { TransactionCard } from "@/components/TransactionCard";
import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { useTransaction } from "@/contexts/TransactionContext";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell, ChevronDown } from "lucide-react-native";
import * as React from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";

const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function CalendarScreen() {
  const router = useRouter();
  const { transactions } = useTransaction();
  const { preferences } = usePreferences();
  const today = new Date();
  const currentYear = today.getFullYear();

  const [selectedMonth, setSelectedMonth] = React.useState(months[today.getMonth()]);
  const [selectedYear, setSelectedYear] = React.useState(currentYear.toString());
  const [selectedDate, setSelectedDate] = React.useState<number | null>(today.getDate());
  const [selectedTab, setSelectedTab] = React.useState<"spends" | "categories">("spends");
  const [showMonthPicker, setShowMonthPicker] = React.useState(false);
  const [showYearPicker, setShowYearPicker] = React.useState(false);

  const years = React.useMemo(
    () =>
      Array.from({ length: 21 }, (_, i) => (currentYear - 10 + i).toString()),
    [currentYear],
  );

  const calendarData = React.useMemo(() => {
    const monthIndex = months.indexOf(selectedMonth);
    const year = parseInt(selectedYear, 10);
    const firstDay = new Date(year, monthIndex, 1).getDay();
    const firstDayAdjusted = firstDay === 0 ? 6 : firstDay - 1;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const days: (number | null)[] = Array(firstDayAdjusted).fill(null);
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  }, [selectedMonth, selectedYear]);

  React.useEffect(() => {
    const monthIndex = months.indexOf(selectedMonth);
    const year = parseInt(selectedYear, 10);
    const dim = new Date(year, monthIndex + 1, 0).getDate();
    if (selectedDate != null && selectedDate > dim) {
      setSelectedDate(dim);
    }
  }, [selectedMonth, selectedYear, selectedDate]);

  const filteredTransactions = React.useMemo(() => {
    const monthIndex = months.indexOf(selectedMonth);
    const year = parseInt(selectedYear, 10);
    if (selectedDate == null) return [];

    return transactions.filter((t) => {
      const d = new Date(t.date);
      return (
        d.getFullYear() === year &&
        d.getMonth() === monthIndex &&
        d.getDate() === selectedDate
      );
    });
  }, [transactions, selectedMonth, selectedYear, selectedDate]);

  const categoryTotals = React.useMemo(() => {
    const map = new Map<
      string,
      { total: number; color: string; type: "income" | "expense" }
    >();
    filteredTransactions.forEach((t) => {
      const key = t.category.name;
      const prev = map.get(key);
      const nextAmount = (prev?.total ?? 0) + t.amount;
      map.set(key, {
        total: nextAmount,
        color: t.category.color,
        type: t.category.type,
      });
    });
    return Array.from(map.entries())
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.total - a.total);
  }, [filteredTransactions]);

  const formatMoney = React.useCallback(
    (amount: number) => formatCurrency(amount, preferences.currency),
    [preferences.currency],
  );

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">Calendar</Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-6 dark:bg-dark-bg">
        <View className="mb-6 flex-row justify-between">
          <TouchableOpacity
            className="flex-row items-center gap-2"
            onPress={() => setShowMonthPicker(true)}
            activeOpacity={0.7}
          >
            <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
              {selectedMonth}
            </Text>
            <ChevronDown size={20} color="#00D9A3" />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center gap-2"
            onPress={() => setShowYearPicker(true)}
            activeOpacity={0.7}
          >
            <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
              {selectedYear}
            </Text>
            <ChevronDown size={20} color="#00D9A3" />
          </TouchableOpacity>
        </View>

        <View className="mb-6 rounded-3xl bg-white/30 p-4 dark:bg-dark-surface">
          <View className="mb-4 flex-row justify-between">
            {daysOfWeek.map((day) => (
              <View key={day} className="w-10 items-center">
                <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
                  {day}
                </Text>
              </View>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {calendarData.map((day, index) => {
              const isToday =
                day === today.getDate() &&
                selectedMonth === months[today.getMonth()] &&
                selectedYear === today.getFullYear().toString();
              const isSelected = day === selectedDate;

              return (
                <TouchableOpacity
                  key={index}
                  className={`mb-2 h-10 items-center justify-center ${
                    isSelected ? "rounded-full bg-primary dark:bg-dark-primary" : ""
                  }`}
                  style={{ width: `${100 / 7}%` }}
                  onPress={() => day && setSelectedDate(day)}
                  activeOpacity={day ? 0.7 : 1}
                  disabled={!day}
                >
                  {day ? (
                    <Text
                      className={`text-sm font-semibold ${
                        isSelected
                          ? "text-white"
                          : isToday
                            ? "text-primary dark:text-dark-primary"
                            : "text-text-dark dark:text-dark-text"
                      }`}
                    >
                      {day}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View className="mb-6 flex-row gap-3">
          <TouchableOpacity
            onPress={() => setSelectedTab("spends")}
            className={`flex-1 items-center rounded-full py-3 ${
              selectedTab === "spends" ? "bg-primary dark:bg-dark-primary" : "bg-white/30 dark:bg-dark-surface"
            }`}
            activeOpacity={0.8}
          >
            <Text
              className={`text-base font-semibold ${
                selectedTab === "spends"
                  ? "text-text-dark dark:text-white"
                  : "text-text-gray dark:text-dark-text-secondary"
              }`}
            >
              Transactions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedTab("categories")}
            className={`flex-1 items-center rounded-full py-3 ${
              selectedTab === "categories"
                ? "bg-primary dark:bg-dark-primary"
                : "bg-white/30 dark:bg-dark-surface"
            }`}
            activeOpacity={0.8}
          >
            <Text
              className={`text-base font-semibold ${
                selectedTab === "categories"
                  ? "text-text-dark dark:text-white"
                  : "text-text-gray dark:text-dark-text-secondary"
              }`}
            >
              By category
            </Text>
          </TouchableOpacity>
        </View>

        {selectedDate == null ? (
          <Text className="mb-6 text-center text-text-gray dark:text-dark-text-secondary">
            Select a day on the calendar.
          </Text>
        ) : selectedTab === "spends" ? (
          filteredTransactions.length === 0 ? (
            <Text className="mb-6 text-center text-text-gray dark:text-dark-text-secondary">
              No transactions on this date.
            </Text>
          ) : (
            <View className="mb-6 gap-4">
              {filteredTransactions.map((tx) => {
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
                    title={tx.description?.trim() ? tx.description : tx.category.name}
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
          )
        ) : categoryTotals.length === 0 ? (
          <Text className="mb-6 text-center text-text-gray dark:text-dark-text-secondary">
            No category totals for this date.
          </Text>
        ) : (
          <View className="mb-6 gap-3">
            {categoryTotals.map((row) => (
              <View
                key={row.label}
                className="flex-row items-center justify-between rounded-3xl bg-white p-4 dark:bg-dark-surface"
              >
                <View className="flex-row items-center gap-3">
                  <View
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                  <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
                    {row.label}
                  </Text>
                </View>
                <Text
                  className={`text-base font-bold ${
                    row.type === "expense" ? "text-red-500" : "text-primary dark:text-dark-primary"
                  }`}
                >
                  {row.type === "expense" ? "-" : "+"}
                  {formatMoney(row.total)}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View className="h-24" />
      </ScrollView>

      <Modal
        visible={showMonthPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMonthPicker(false)}
      >
        <TouchableOpacity
          className="flex-1 items-center justify-center bg-black/50 px-8"
          activeOpacity={1}
          onPress={() => setShowMonthPicker(false)}
        >
          <View className="w-full max-w-sm rounded-3xl bg-white p-6 dark:bg-dark-surface">
            <Text className="mb-4 text-center text-xl font-bold text-text-dark dark:text-dark-text">
              Select month
            </Text>
            <ScrollView className="max-h-80">
              {months.map((month) => (
                <TouchableOpacity
                  key={month}
                  className={`mb-2 rounded-2xl px-6 py-4 ${
                    month === selectedMonth ? "bg-primary dark:bg-dark-primary" : "bg-secondary dark:bg-dark-bg"
                  }`}
                  onPress={() => {
                    setSelectedMonth(month);
                    setShowMonthPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-center font-semibold ${
                      month === selectedMonth ? "text-white" : "text-text-dark dark:text-dark-text"
                    }`}
                  >
                    {month}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showYearPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowYearPicker(false)}
      >
        <TouchableOpacity
          className="flex-1 items-center justify-center bg-black/50 px-8"
          activeOpacity={1}
          onPress={() => setShowYearPicker(false)}
        >
          <View className="w-full max-w-sm rounded-3xl bg-white p-6 dark:bg-dark-surface">
            <Text className="mb-4 text-center text-xl font-bold text-text-dark dark:text-dark-text">
              Select year
            </Text>
            <ScrollView className="max-h-80">
              {years.map((year) => (
                <TouchableOpacity
                  key={year}
                  className={`mb-2 rounded-2xl px-6 py-4 ${
                    year === selectedYear ? "bg-primary dark:bg-dark-primary" : "bg-secondary dark:bg-dark-bg"
                  }`}
                  onPress={() => {
                    setSelectedYear(year);
                    setShowYearPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-center font-semibold ${
                      year === selectedYear ? "text-white" : "text-text-dark dark:text-dark-text"
                    }`}
                  >
                    {year}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
