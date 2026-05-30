import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useSignUpEmailPassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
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

export default function SignUpScreen() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    mobile: "",

    password: "",
    confirmPassword: "",
  });

  const { signUpEmailPassword, isLoading } = useSignUpEmailPassword();

  // Sign out on mount to ensure clean state
  useEffect(() => {
    supabase.auth.signOut();
  }, []);

  const handleSignUp = async () => {
    const { fullName, email, password, confirmPassword, mobile } = formData;

    if (!email || !password || !fullName) {
      const missing = [];
      if (!fullName) missing.push("Full Name");
      if (!email) missing.push("Email");
      if (!password) missing.push("Password");
      Alert.alert("Error", `Please fill in: ${missing.join(", ")}`);
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    try {
      const result = await signUpEmailPassword(email, password, {
        displayName: fullName,
        metadata: { mobile },
      });

      if (result.error) {
        Alert.alert("Sign Up Error", result.error.message);
        return;
      }

      if (result.session) {
        Alert.alert(
          "Success",
          "Account created successfully! Let's set up your wallet.",
          [
            {
              text: "Continue",
              onPress: () => router.replace("/(tabs)"),
            },
          ],
        );
      } else {
        Alert.alert(
          "Verify Your Email",
          "We sent you a verification link. Please confirm your email, then log in.",
          [
            {
              text: "Go to Login",
              onPress: () => router.replace("/(auth)/login"),
            },
          ],
        );
      }
    } catch (err) {
      console.error("signUpEmailPassword caught error:", err);
      Alert.alert("Error", "An unexpected error occurred during sign up.");
    }
  };

  return (
    <View className="flex-1 bg-white dark:bg-dark-bg">
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        className="px-6 pt-12 pb-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="mt-10 mb-8">
          <Text className="text-3xl font-bold text-text-dark dark:text-dark-text text-center">
            Create Account
          </Text>
        </View>

        {/* Form */}
        <View className="mb-6">
          <Input
            label="Full Name"
            placeholder="First and last name"
            value={formData.fullName}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, fullName: text }))
            }
          />

          <Input
            label="Email"
            placeholder="you@example.com"
            value={formData.email}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, email: text }))
            }
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Input
            label="Mobile Number"
            placeholder="Include country code"
            value={formData.mobile}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, mobile: text }))
            }
            keyboardType="phone-pad"
          />

          <Input
            label="Password"
            placeholder="••••••••"
            value={formData.password}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, password: text }))
            }
            secureTextEntry
            autoCapitalize="none"
          />

          <Input
            label="Confirm Password"
            placeholder="••••••••"
            value={formData.confirmPassword}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, confirmPassword: text }))
            }
            secureTextEntry
            autoCapitalize="none"
          />

          {/* Terms */}
          <Text className="text-text-gray dark:text-dark-text-secondary text-sm text-center mt-2 mb-6">
            By continuing, you agree to{" "}
            <Text className="text-text-dark dark:text-dark-text font-semibold">
              Terms of Use
            </Text>{" "}
            and{" "}
            <Text className="text-text-dark dark:text-dark-text font-semibold">
              Privacy Policy
            </Text>
            .
          </Text>

          {/* Sign Up Button */}
          <Button
            title={isLoading ? "Creating Account..." : "Sign Up"}
            onPress={handleSignUp}
            variant="primary"
            className="mb-8"
            disabled={isLoading}
          />

          {/* Login Link */}
          <View className="flex-row justify-center items-center mb-4">
            <Text className="text-text-gray dark:text-dark-text-secondary">
              Already have an account?{" "}
            </Text>
            <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
              <Text className="text-primary dark:text-dark-primary font-bold">
                Log In
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
