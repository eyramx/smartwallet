import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useSignInEmailPassword } from "@/lib/auth";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { signInEmailPassword, isLoading, isSuccess, isError, error } =
    useSignInEmailPassword();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter both email and password");
      return;
    }

    try {
      await signInEmailPassword(email, password);
    } catch (err) {
      console.error("Login error:", err);
      Alert.alert("Login Failed", "An unexpected error occurred");
    }
  };

  useEffect(() => {
    if (isSuccess) {
      router.replace("/(tabs)");
    }
  }, [isSuccess, router]);

  useEffect(() => {
    if (isError) {
      const rawMessage = error?.message || "";
      Alert.alert(
        "Login Failed",
        rawMessage || "Invalid email or password",
      );
    }
  }, [isError, error, router]);

  return (
    <View className="flex-1 bg-white dark:bg-dark-bg">
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        className="px-6 pt-12 pb-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="mt-10 mb-12">
          <Text className="text-4xl font-bold text-text-dark dark:text-dark-text text-center">
            Welcome
          </Text>
        </View>

        {/* Form */}
        <View className="mb-6">
          <Input
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <View className="mb-4">
            <Input
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              className="mb-2"
            />
            {/* Forgot Password - Aligned relative to password input if needed, or just right aligned */}
            <TouchableOpacity
              onPress={() => router.push("/(auth)/forgot-password")}
              className="items-end"
            >
              <Text className="text-text-dark/60 dark:text-dark-text-secondary font-medium">
                Forgot Password?
              </Text>
            </TouchableOpacity>
          </View>

          {/* Login Button */}
          <Button
            title="Log In"
            onPress={handleLogin}
            variant="primary"
            loading={isLoading}
            className="mt-4 mb-8"
          />
        </View>

        {/* Sign Up Link */}
        <View className="flex-1 justify-end items-center mb-4">
          <Text className="text-text-gray dark:text-dark-text-secondary">
            Don&apos;t have an account?{" "}
            <Text
              onPress={() => router.push("/(auth)/sign-up")}
              className="text-primary dark:text-dark-primary font-bold"
            >
              Sign Up
            </Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
