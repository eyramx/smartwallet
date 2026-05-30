import { useRouter } from "expo-router";
import { ArrowLeft, Bell, Settings } from "lucide-react-native";
import {
    ScrollView,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function NotificationScreen() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-secondary dark:bg-dark-bg">
      <StatusBar barStyle="light-content" />

      <View className="bg-primary px-6 pb-4 pt-12 dark:bg-dark-primary">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#1A3B34" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-text-dark dark:text-white">
            Notifications
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/profile/settings/notifications")}
            className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
            accessibilityLabel="Notification settings"
          >
            <Settings size={20} color="#1A3B34" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-6 pt-10"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 items-center justify-center pb-24">
          <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-primary/15 dark:bg-dark-primary/25">
            <Bell size={40} color="#02C38E" />
          </View>
          <Text className="mb-2 text-center text-lg font-semibold text-text-dark dark:text-dark-text">
            No notifications yet
          </Text>
          <Text className="max-w-xs text-center text-base leading-6 text-text-gray dark:text-dark-text-secondary">
            Alerts for budgets, goals, and summaries will appear here once notification delivery is
            enabled. Until then, manage what you want to hear about under Profile → Settings →
            Notification preferences.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
