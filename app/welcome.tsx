import { Button } from "@/components/Button";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { TrendingUp } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-secondary dark:bg-dark-bg" edges={["top", "bottom"]}>
      <StatusBar style="auto" />

      <View className="flex-1 justify-between px-6 pb-6 pt-4">
        <View className="relative mt-2">
          <View className="overflow-hidden rounded-[2rem] bg-primary pb-14 pt-12 dark:bg-dark-primary">
            <View className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10" />
            <View className="absolute -bottom-10 left-10 h-32 w-32 rounded-full bg-text-dark/5" />

            <View className="items-center px-4">
              <View className="h-24 w-24 items-center justify-center rounded-3xl bg-white/95 shadow-lg dark:bg-dark-surface">
                <TrendingUp size={44} color="#02C38E" strokeWidth={2.4} />
              </View>
              <Text className="mt-6 text-center text-3xl font-extrabold tracking-tight text-text-dark dark:text-white">
                FinWise
              </Text>
              <Text className="mt-3 max-w-xs text-center text-base leading-6 text-text-dark/75 dark:text-white/90">
                Your spending, budgets, and goals—in one calm, private place.
              </Text>
            </View>
          </View>
        </View>

        <View className="rounded-3xl bg-white p-6 shadow-sm dark:bg-dark-surface">
          <Text className="mb-6 text-center text-sm font-medium text-text-gray dark:text-dark-text-secondary">
            Sign in or create an account to sync your data securely.
          </Text>

          <Button
            title="Create account"
            onPress={() => router.push("/(auth)/sign-up")}
            variant="primary"
            className="mb-3"
          />
          <Button
            title="Log in"
            onPress={() => router.push("/(auth)/login")}
            variant="secondary"
            className="mb-6"
          />

          <TouchableOpacity
            onPress={() => router.push("/(auth)/forgot-password")}
            className="items-center py-2"
            accessibilityRole="button"
            accessibilityLabel="Forgot password"
          >
            <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
              Forgot password?
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
