import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { useEffect } from "react";
import { View } from "react-native";
import "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BudgetProvider } from "../contexts/BudgetContext";
import { AIAssistantProvider } from "../contexts/AIAssistantContext";
import { CategoryRuleProvider } from "../contexts/CategoryRuleContext";
import { CategoryProvider } from "../contexts/CategoryContext";
import { GoalProvider } from "../contexts/GoalContext";
import { PreferencesProvider } from "../contexts/PreferencesContext";
import { RecurringTransactionProvider } from "../contexts/RecurringTransactionContext";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";
import { TransactionProvider } from "../contexts/TransactionContext";
import { WalletProvider } from "../contexts/WalletContext";
import "../global.css";
import { AIAssistantBubble } from "@/components/AIAssistantBubble";
import { NotificationCoordinator } from "@/components/NotificationCoordinator";
import { AuthProvider, useAuthenticationStatus } from "../lib/auth";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthenticationStatus();
  const segments = useSegments();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const currentSegment = segments[0];
    const inAuthGroup =
      currentSegment === "(auth)" ||
      currentSegment === "welcome" ||
      currentSegment === "onboarding";

    /** Recovery links may open while a session already exists; finish reset before tabs. */
    const authRouteAllowsLoggedIn =
      pathname.includes("reset-password") ||
      (segments as string[]).includes("success");

    if (isAuthenticated && inAuthGroup && !authRouteAllowsLoggedIn) {
      router.replace("/(tabs)");
    } else if (!isAuthenticated && currentSegment === "(tabs)") {
      router.replace("/welcome");
    }
  }, [isAuthenticated, isLoading, segments, pathname, router]);

  return <>{children}</>;
}

function RootNavigator() {
  const { isDarkMode } = useTheme();
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    setColorScheme(isDarkMode ? "dark" : "light");
  }, [isDarkMode, setColorScheme]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="welcome" />
      <Stack.Screen name="(auth)/login" />
      <Stack.Screen name="(auth)/sign-up" />
      <Stack.Screen name="(auth)/forgot-password" />
      <Stack.Screen name="(auth)/reset-password" />
      <Stack.Screen name="(auth)/success" />
      <Stack.Screen name="onboarding/step-1" />
      <Stack.Screen name="onboarding/step-2" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="add-transaction"
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="search" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="budgets" />
      <Stack.Screen name="categories-management" />
      <Stack.Screen name="recurring-transactions" />
      <Stack.Screen name="financial-goals" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="ai-assistant" />
      <Stack.Screen name="wallets" />
      <Stack.Screen name="adjust-balance" />
      <Stack.Screen name="category-rules" />
      <Stack.Screen name="import-csv" />
      <Stack.Screen name="category/food" />
      <Stack.Screen name="category/transport" />
      <Stack.Screen name="category/groceries" />
      <Stack.Screen name="category/rent" />
      <Stack.Screen name="category/gifts" />
      <Stack.Screen name="category/medicine" />
      <Stack.Screen name="category/entertainment" />
      <Stack.Screen name="category/savings" />
      <Stack.Screen name="savings/travel" />
      <Stack.Screen name="savings/house" />
      <Stack.Screen name="savings/car" />
      <Stack.Screen name="savings/wedding" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="profile/edit" />
      <Stack.Screen name="profile/security" />
      <Stack.Screen name="profile/settings" />
      <Stack.Screen name="profile/help" />
      <Stack.Screen name="profile/support" />
      <Stack.Screen name="profile/security/change-pin" />
      <Stack.Screen name="profile/security/terms" />
      <Stack.Screen name="profile/settings/notifications" />
      <Stack.Screen name="profile/settings/password" />
      <Stack.Screen name="profile/settings/delete-account" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <ThemeProvider>
            <WalletProvider>
              <TransactionProvider>
                <PreferencesProvider>
                  <BudgetProvider>
                    <CategoryProvider>
                      <CategoryRuleProvider>
                        <RecurringTransactionProvider>
                          <GoalProvider>
                            <AIAssistantProvider>
                              <AuthGuard>
                                <View className="flex-1">
                                  <RootNavigator />
                                  <NotificationCoordinator />
                                  <AIAssistantBubble />
                                  <StatusBar style="auto" />
                                </View>
                              </AuthGuard>
                            </AIAssistantProvider>
                          </GoalProvider>
                        </RecurringTransactionProvider>
                      </CategoryRuleProvider>
                    </CategoryProvider>
                  </BudgetProvider>
                </PreferencesProvider>
              </TransactionProvider>
            </WalletProvider>
          </ThemeProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
