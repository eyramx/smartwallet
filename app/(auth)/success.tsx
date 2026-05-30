import { Button } from "@/components/Button";
import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import { Text, View, useColorScheme } from "react-native";

export default function SuccessScreen() {
  const router = useRouter();
  const scheme = useColorScheme();

  const handleBackToLogin = () => {
    router.replace("/(auth)/login");
  };

  return (
    <View className="flex-1 items-center justify-center bg-white px-6 dark:bg-dark-bg">
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />

      <View className="mb-8 rounded-full bg-secondary p-8 dark:bg-dark-surface">
        <Check size={48} color="#02C38E" />
      </View>

      <Text className="mb-4 text-center text-3xl font-bold text-text-dark dark:text-dark-text">
        Password Changed
      </Text>

      <Text className="mb-12 text-center text-lg text-text-gray dark:text-dark-text-secondary">
        Your password was reset successfully. Sign in with your new password.
      </Text>

      <Button
        title="Back To Login"
        onPress={handleBackToLogin}
        variant="primary"
      />
    </View>
  );
}
