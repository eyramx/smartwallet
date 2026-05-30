import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export const WEEKLY_SUMMARY_ID = "finwise-weekly-summary";
export const GOAL_REMINDER_ID = "finwise-goal-reminder";

let configured = false;

export async function configureNotificationChannels(): Promise<void> {
  if (configured) return;
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("finwise-default", {
      name: "FinWise",
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250],
      lightColor: "#02C38E",
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  await configureNotificationChannels();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function cancelNotification(id: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    /* ignore */
  }
}

/** Weekly summary — Sunday 10:00 local time. */
export async function syncWeeklySummarySchedule(enabled: boolean): Promise<void> {
  if (Platform.OS === "web") return;
  await cancelNotification(WEEKLY_SUMMARY_ID);
  if (!enabled) return;

  await Notifications.scheduleNotificationAsync({
    identifier: WEEKLY_SUMMARY_ID,
    content: {
      title: "Weekly summary",
      body: "Open FinWise to review how your spending tracked this week.",
      ...(Platform.OS === "android" ? { channelId: "finwise-default" } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 1,
      hour: 10,
      minute: 0,
    },
  });
}

/** Gentle goal check-in — Wednesday 18:00 local time. */
export async function syncGoalReminderSchedule(enabled: boolean): Promise<void> {
  if (Platform.OS === "web") return;
  await cancelNotification(GOAL_REMINDER_ID);
  if (!enabled) return;

  await Notifications.scheduleNotificationAsync({
    identifier: GOAL_REMINDER_ID,
    content: {
      title: "Savings goals",
      body: "Take a minute to review progress on your FinWise goals.",
      ...(Platform.OS === "android" ? { channelId: "finwise-default" } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 4,
      hour: 18,
      minute: 0,
    },
  });
}

export async function presentBudgetAlertNotification(payload: {
  title: string;
  body: string;
}): Promise<void> {
  if (Platform.OS === "web") return;
  await configureNotificationChannels();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: payload.title,
      body: payload.body,
      ...(Platform.OS === "android" ? { channelId: "finwise-default" } : {}),
    },
    trigger: null,
  });
}
