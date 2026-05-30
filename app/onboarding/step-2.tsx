import { Button } from "@/components/Button";
import { markOnboardingSeen } from "@/lib/onboarding";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Bell, Target } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingStep2() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-primary dark:bg-dark-primary" edges={["top"]}>
      <StatusBar style="light" />

      <View className="flex-1 px-6 pt-2">
        <View className="mb-6 flex-row items-start justify-between">
          <View className="flex-1 pr-16">
            <Text className="text-xs font-bold uppercase tracking-[0.2em] text-text-dark/55 dark:text-white/60">
              Step 2 of 2
            </Text>
            <Text className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-text-dark dark:text-white">
              Budgets and goals that move with you
            </Text>
          </View>
          <TouchableOpacity
            onPress={async () => {
              await markOnboardingSeen();
              router.replace("/welcome");
            }}
            className="rounded-full bg-text-dark/10 px-4 py-2 dark:bg-white/15"
            hitSlop={12}
          >
            <Text className="text-sm font-semibold text-text-dark dark:text-white">Skip</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-1 rounded-[2rem] bg-secondary px-6 pt-10 pb-8 dark:bg-dark-bg">
          <View className="items-center">
            <View className="h-56 w-56 items-center justify-center rounded-full bg-primary/12 dark:bg-dark-primary/20">
              <View className="h-44 w-44 items-center justify-center rounded-full border-2 border-primary/25 bg-white/80 dark:border-dark-primary/35 dark:bg-dark-surface">
                <View className="absolute -bottom-2 -left-2 h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg dark:bg-dark-primary">
                  <Bell size={26} color="#fff" />
                </View>
                <Target size={68} color="#02C38E" strokeWidth={1.8} />
              </View>
            </View>

            <Text className="mt-10 max-w-sm text-center text-base leading-6 text-text-gray dark:text-dark-text-secondary">
              Set budgets, track goals, and get reminders when it matters—without juggling spreadsheets
              or guesswork.
            </Text>
          </View>

          <View className="mt-auto w-full gap-3 pt-10">
            <Button
              title="Get started"
              onPress={async () => {
                await markOnboardingSeen();
                router.replace("/welcome");
              }}
              variant="primary"
            />
            <TouchableOpacity
              onPress={() => router.replace("/onboarding/step-1")}
              className="items-center rounded-full border-2 border-primary/35 py-4 dark:border-dark-primary/45"
              activeOpacity={0.8}
            >
              <Text className="text-base font-semibold text-text-dark dark:text-dark-text">Back</Text>
            </TouchableOpacity>
            <View className="mt-2 flex-row items-center justify-center gap-2">
              <View className="h-2 w-2 rounded-full bg-gray-300 dark:bg-gray-600" />
              <View className="h-2 w-8 rounded-full bg-primary dark:bg-dark-primary" />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
