import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { supabase } from "@/lib/supabase";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { token_hash, type, code } = useLocalSearchParams<{
    token_hash?: string;
    type?: string;
    code?: string;
  }>();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleReset = async () => {
    if (!password || !confirmPassword) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            throw exchangeError;
          }
        } else if (token_hash && type === "recovery") {
          const { error: verifyError } = await supabase.auth.verifyOtp({
            token_hash,
            type: "recovery",
          });
          if (verifyError) {
            throw verifyError;
          }
        } else {
          Alert.alert(
            "Invalid Reset Link",
            "Please request a new password reset link and try again.",
          );
          setIsLoading(false);
          return;
        }
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        throw updateError;
      }

      await supabase.auth.signOut();
      router.replace("/(auth)/success");
    } catch (error) {
      console.error("Password reset error:", error);
      Alert.alert(
        "Error",
        "Failed to reset password. The link may have expired. Please try again.",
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
        className="px-6 pt-12 pb-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="mt-10 mb-8">
          <Text className="text-3xl font-bold text-text-dark dark:text-dark-text text-center mb-4">
            Reset Password
          </Text>
          <Text className="text-text-gray dark:text-dark-text-secondary text-center text-lg">
            At least 8 characters, with uppercase and lowercase letters
          </Text>
        </View>

        <View className="mb-8">
          <Input
            label="New Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Input
            label="Confirm Password"
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            className="mb-8"
          />

          <Button
            title={isLoading ? "Resetting..." : "Reset Password"}
            onPress={handleReset}
            variant="primary"
            loading={isLoading}
            disabled={isLoading}
          />
        </View>
      </ScrollView>
    </View>
  );
}
