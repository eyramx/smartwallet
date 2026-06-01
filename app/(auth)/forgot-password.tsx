import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { supabase } from "@/lib/supabase";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft } from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const iconColor = colorScheme === "dark" ? "#F8FAFC" : "#1A3B34";
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleReset = async () => {
    if (!email) {
      Alert.alert("Error", "Please enter your email address");
      return;
    }

    setIsLoading(true);
    try {
      const redirectTo = Linking.createURL("/reset-password");
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) {
        throw error;
      }
      Alert.alert(
        "Email Sent",
        "Check your email for password reset instructions.",
        [
          {
            text: "Back to Login",
            onPress: () => router.replace("/(auth)/login"),
          },
        ],
      );
    } catch (error) {
      console.error("Password reset error:", error);
      Alert.alert(
        "Error",
        "Failed to send reset email. Please check the email address and try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-white dark:bg-dark-bg">
      <StatusBar style="auto" />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        className="px-6 pb-6 pt-12"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="mb-6 flex-row items-center self-start py-2"
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={22} color={iconColor} />
          <Text className="ml-1 text-base font-medium text-text-dark dark:text-dark-text">
            Back
          </Text>
        </TouchableOpacity>

        <View className="mb-8 mt-4">
          <Text className="mb-4 text-center text-3xl font-bold text-text-dark dark:text-dark-text">
            Forgot Password
          </Text>
          <Text className="text-center text-lg text-text-gray dark:text-dark-text-secondary">
            Enter your email and we&apos;ll send a reset link.
          </Text>
        </View>

        <View className="mb-8">
          <Input
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            className="mb-8"
          />

          <Button
            title={isLoading ? "Sending..." : "Send Reset Link"}
            onPress={() => void handleReset()}
            variant="primary"
            loading={isLoading}
            disabled={isLoading}
          />
        </View>
      </ScrollView>
    </View>
  );
}
