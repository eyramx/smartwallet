import { usePreferences } from "@/contexts/PreferencesContext";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell } from "lucide-react-native";
import { ScrollView, Switch, Text, TouchableOpacity, View } from "react-native";

interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

function ToggleRow({
  label,
  description,
  value,
  onValueChange,
}: ToggleRowProps) {
  return (
    <View className="flex-row items-center justify-between border-b border-black/10 py-5 dark:border-white/10">
      <View className="mr-4 flex-1">
        <Text className="text-base font-medium text-text-dark dark:text-dark-text">
          {label}
        </Text>
        {description ? (
          <Text className="mt-1 text-xs leading-5 text-text-gray dark:text-dark-text-secondary">
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: "#D1D5DB", true: "#00D9A3" }}
        thumbColor="#ffffff"
      />
    </View>
  );
}

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const { preferences, updatePreferences } = usePreferences();

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">
          Notifications
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-6 dark:bg-dark-bg">
        <Text className="mb-4 text-sm leading-6 text-text-gray dark:text-dark-text-secondary">
          Your choices are saved on this device. Push delivery and scheduled reminders are not wired
          up yet — when they are, these toggles will control what we notify you about.
        </Text>

        <ToggleRow
          label="Enable notifications"
          description="Master switch for budget, goal, and summary alerts."
          value={preferences.notificationsEnabled}
          onValueChange={(value) =>
            updatePreferences({ notificationsEnabled: value })
          }
        />
        <ToggleRow
          label="Budget alerts"
          description="When you’re close to or over a category budget."
          value={preferences.budgetAlerts}
          onValueChange={(value) => updatePreferences({ budgetAlerts: value })}
        />
        <ToggleRow
          label="Goal reminders"
          description="Reminders related to savings goals."
          value={preferences.goalReminders}
          onValueChange={(value) =>
            updatePreferences({ goalReminders: value })
          }
        />
        <ToggleRow
          label="Weekly summaries"
          description="Periodic spending summaries when delivery is available."
          value={preferences.weeklyReports}
          onValueChange={(value) =>
            updatePreferences({ weeklyReports: value })
          }
        />

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
