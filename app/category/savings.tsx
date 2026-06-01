import { useGoal } from "@/contexts/GoalContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Calendar, Car, Heart, Home, Plane } from "lucide-react-native";
import * as React from "react";
import type { ComponentType } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type ShortcutIcon = ComponentType<{ size?: number; color?: string }>;

const SHORTCUTS: {
  title: string;
  route: "/savings/travel" | "/savings/house" | "/savings/car" | "/savings/wedding";
  keywords: string[];
  Icon: ShortcutIcon;
}[] = [
  { title: "Travel", route: "/savings/travel", keywords: ["travel"], Icon: Plane },
  { title: "New house", route: "/savings/house", keywords: ["house", "home"], Icon: Home },
  { title: "Car", route: "/savings/car", keywords: ["car"], Icon: Car },
  { title: "Wedding", route: "/savings/wedding", keywords: ["wedding"], Icon: Heart },
];

function GoalShortcutRow({
  title,
  subtitle,
  Icon,
  onPress,
}: {
  title: string;
  subtitle: string;
  Icon: ShortcutIcon;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="mb-4 flex-row items-center justify-between rounded-3xl bg-white p-6 dark:bg-dark-surface"
      activeOpacity={0.7}
    >
      <View className="flex-row items-center">
        <View className="mr-4 h-20 w-20 items-center justify-center rounded-2xl bg-primary/20 dark:bg-dark-primary/25">
          <Icon size={40} color="#1A3B34" />
        </View>
        <View className="flex-1">
          <Text className="text-lg font-semibold text-text-dark dark:text-dark-text">{title}</Text>
          <Text className="mt-1 text-sm text-text-gray dark:text-dark-text-secondary">
            {subtitle}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function SavingsCategoryHubScreen() {
  const router = useRouter();
  const { goals, loading } = useGoal();
  const { preferences } = usePreferences();

  const fmt = React.useCallback(
    (n: number) => formatCurrency(n, preferences.currency),
    [preferences.currency],
  );

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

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
        <Text className="text-xl font-bold text-text-dark dark:text-white">Savings</Text>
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
            All goals
          </Text>
          <Text className="text-lg font-semibold text-text-dark dark:text-dark-text">
            Saved {fmt(totalSaved)}
          </Text>
          <Text className="mt-1 text-lg font-semibold text-primary dark:text-dark-primary">
            Targets {fmt(totalTarget)}
          </Text>
          <Text className="mt-2 text-sm text-text-gray dark:text-dark-text-secondary">
            {goals.length} goal{goals.length === 1 ? "" : "s"} · Open any shortcut for detail
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-8 dark:bg-dark-bg">
        {SHORTCUTS.map((item) => {
          const kw = item.keywords.map((k) => k.toLowerCase());
          const g = goals.find((goal) =>
            kw.some((w) => goal.name.toLowerCase().includes(w)),
          );
          const subtitle = g
            ? `${fmt(g.currentAmount)} of ${fmt(g.targetAmount)}`
            : "No matching goal yet — create one in Financial goals";

          return (
            <GoalShortcutRow
              key={item.route}
              title={item.title}
              subtitle={subtitle}
              Icon={item.Icon}
              onPress={() => router.push(item.route)}
            />
          );
        })}

        <View className="items-center py-8">
          <TouchableOpacity
            className="rounded-full bg-primary px-12 py-4 dark:bg-dark-primary"
            onPress={() => router.push("/financial-goals")}
          >
            <Text className="text-base font-semibold text-white">Financial goals</Text>
          </TouchableOpacity>
        </View>

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
