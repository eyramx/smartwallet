import { getHasSeenOnboarding } from "@/lib/onboarding";
import { supabase } from "@/lib/supabase";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Sparkles, TrendingUp } from "lucide-react-native";
import * as React from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MIN_SPLASH_MS = 1600;

export default function SplashScreen() {
  const router = useRouter();

  React.useEffect(() => {
    let cancelled = false;
    const started = Date.now();

    (async () => {
      const [{ data: sessionData }, seenOnboarding] = await Promise.all([
        supabase.auth.getSession(),
        getHasSeenOnboarding(),
      ]);
      const authed = !!sessionData.session;

      const elapsed = Date.now() - started;
      await new Promise((r) =>
        setTimeout(r, Math.max(0, MIN_SPLASH_MS - elapsed)),
      );
      if (cancelled) return;

      if (authed) {
        router.replace("/(tabs)");
      } else if (seenOnboarding) {
        router.replace("/welcome");
      } else {
        router.replace("/onboarding/step-1");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <SafeAreaView
      className="flex-1 bg-primary dark:bg-dark-primary"
      edges={["top", "bottom"]}
    >
      <StatusBar style="light" />

      <View className="flex-1 items-center justify-center px-8">
        <View className="mb-8 h-28 w-28 items-center justify-center rounded-[2rem] bg-text-dark/10 dark:bg-black/15">
          <TrendingUp size={56} color="#1A3B34" strokeWidth={2.5} />
        </View>

        <Text className="text-center text-4xl font-extrabold tracking-tight text-text-dark dark:text-white">
          FinWise
        </Text>
        <View className="mt-4 flex-row items-center gap-2">
          <Sparkles size={16} color="#1A3B34" />
          <Text className="text-center text-sm font-medium text-text-dark/75 dark:text-white/85">
            Smart money, calmer decisions
          </Text>
        </View>

        <View className="mt-14 h-1 w-16 rounded-full bg-text-dark/20 dark:bg-white/25" />
      </View>
    </SafeAreaView>
  );
}
