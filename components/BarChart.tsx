import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { useRouter } from "expo-router";
import { Calendar, Search } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";

interface BarChartProps {
  data: { day: string; value: number }[];
  maxValue?: number;
}

/** Four descending axis labels aligned with `maxValue` (matches bar scaling). */
function labelTicks(maxValue: number): number[] {
  const safeMax = Math.max(maxValue, 1);
  const raw = [
    safeMax,
    Math.round((safeMax * 2) / 3),
    Math.round(safeMax / 3),
    0,
  ];
  const uniq = [...new Set(raw)].sort((a, b) => b - a);
  while (uniq.length < 4) {
    uniq.push(0);
  }
  return uniq.slice(0, 4);
}

export function BarChart({ data, maxValue = 15000 }: BarChartProps) {
  const router = useRouter();
  const { preferences } = usePreferences();

  const ticks = labelTicks(maxValue);
  const chartMax = Math.max(...ticks, 1);

  const compactCurrency = (v: number) =>
    formatCurrency(v, preferences.currency, {
      notation: "compact",
      maximumFractionDigits: 1,
    });

  if (data.length === 0) {
    return (
      <View className="mb-6 rounded-3xl bg-secondary/50 p-8 dark:bg-dark-bg">
        <Text className="mb-4 text-center text-lg font-bold text-text-dark dark:text-dark-text">
          Income & Expenses
        </Text>
        <Text className="text-center text-sm text-text-gray dark:text-dark-text-secondary">
          No transactions in this period yet.
        </Text>
      </View>
    );
  }

  return (
    <View className="mb-6 rounded-3xl bg-secondary/50 p-6">
      <View className="mb-6 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-text-dark dark:text-dark-text">
          Income & Expenses
        </Text>
        <View className="flex-row gap-2">
          <TouchableOpacity
            onPress={() => router.push("/search")}
            className="h-10 w-10 items-center justify-center rounded-xl bg-primary"
            activeOpacity={0.8}
          >
            <Search size={20} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/calendar")}
            className="h-10 w-10 items-center justify-center rounded-xl bg-primary"
            activeOpacity={0.8}
          >
            <Calendar size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      <View className="mb-2 flex-row">
        <View className="mr-2 w-14">
          {ticks.map((tick, idx) => (
            <Text
              key={`${tick}-${idx}`}
              className={`text-xs text-primary dark:text-dark-primary ${idx < ticks.length - 1 ? "mb-8" : ""}`}
            >
              {compactCurrency(tick)}
            </Text>
          ))}
        </View>

      <View className="flex-1 flex-row items-end justify-between pb-2">
        {data.map((item, index) => {
          const heightPercentage = (item.value / chartMax) * 100;
          return (
            <View key={index} className="flex-1 items-center">
              <View
                className="w-8 rounded-t-lg bg-primary dark:bg-dark-primary"
                style={{ height: Math.max(heightPercentage * 0.8, 10) }}
              />
            </View>
          );
        })}
      </View>
      </View>

      <View className="flex-row pl-[3.75rem]">
        {data.map((item, index) => (
          <View key={index} className="flex-1 items-center">
            <Text className="text-xs text-text-gray dark:text-dark-text-secondary">
              {item.day}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
