import { useGoal } from "@/contexts/GoalContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";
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

export function SavingsGoalDetailScreen({
  title,
  keywords,
  icon,
}: {
  title: string;
  keywords: string[];
  icon: React.ReactNode;
}) {
  const router = useRouter();
  const { goals, loading } = useGoal();
  const { preferences } = usePreferences();

  const goal = React.useMemo(() => {
    const k = keywords.map((w) => w.toLowerCase());
    return goals.find((g) =>
      k.some((word) => g.name.toLowerCase().includes(word)),
    );
  }, [goals, keywords]);

  const fmt = React.useCallback(
    (n: number) => formatCurrency(n, preferences.currency),
    [preferences.currency],
  );

  const percentage =
    goal && goal.targetAmount > 0
      ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
      : 0;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-secondary dark:bg-dark-bg">
        <ActivityIndicator size="large" color="#02C38E" />
      </View>
    );
  }

  if (!goal) {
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
        <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-10 dark:bg-dark-bg">
          <Text className="mb-6 text-center text-base leading-6 text-text-gray dark:text-dark-text-secondary">
            You don&apos;t have a matching goal yet. Create one named something like &quot;{title}&quot;
            under Financial goals — progress is tracked there when you contribute.
          </Text>
          <TouchableOpacity
            className="rounded-full bg-primary py-4 dark:bg-dark-primary"
            onPress={() => router.push("/financial-goals")}
          >
            <Text className="text-center text-base font-semibold text-white">
              Open financial goals
            </Text>
          </TouchableOpacity>
          <View className="h-24" />
        </ScrollView>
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
        <Text className="text-xl font-bold text-text-dark dark:text-white">{goal.name}</Text>
        <TouchableOpacity
          onPress={() => router.push("/calendar")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Calendar size={20} color="#00D9A3" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-8 dark:bg-dark-bg">
        <View className="mb-6 rounded-3xl bg-white p-6 dark:bg-dark-surface">
          <View className="mb-6 flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <Text className="mb-2 text-sm text-text-gray dark:text-dark-text-secondary">
                Target
              </Text>
              <Text className="text-2xl font-bold text-text-dark dark:text-dark-text">
                {fmt(goal.targetAmount)}
              </Text>
              <Text className="mt-2 text-sm text-text-gray dark:text-dark-text-secondary">
                Saved so far
              </Text>
              <Text className="text-xl font-semibold text-primary dark:text-dark-primary">
                {fmt(goal.currentAmount)}
              </Text>
            </View>
            <View className="h-24 w-24 items-center justify-center rounded-2xl bg-primary/20 dark:bg-dark-primary/25">
              {icon}
            </View>
          </View>

          <View className="mb-4">
            <View className="h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-dark-bg">
              <View
                className="h-full bg-primary dark:bg-dark-primary"
                style={{ width: `${percentage}%` }}
              />
            </View>
            <Text className="mt-2 text-sm text-text-gray dark:text-dark-text-secondary">
              {percentage.toFixed(0)}% of target
            </Text>
          </View>

          <Text className="text-sm leading-5 text-text-gray dark:text-dark-text-secondary">
            Contributions are recorded when you update this goal from Financial goals (they are not
            inferred automatically from unrelated transactions).
          </Text>
        </View>

        <TouchableOpacity
          className="rounded-full bg-primary py-4 dark:bg-dark-primary"
          onPress={() => router.push("/financial-goals")}
        >
          <Text className="text-center text-base font-semibold text-white">
            Manage goal
          </Text>
        </TouchableOpacity>

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
