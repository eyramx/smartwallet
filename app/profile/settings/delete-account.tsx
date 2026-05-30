import { useSignOut } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell, Eye, EyeOff } from "lucide-react-native";
import { useState } from "react";
import {
    Alert,
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

export default function DeleteAccountScreen() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { signOut } = useSignOut();

  const handleDeleteAccount = () => {
    if (!password) {
      Alert.alert("Error", "Please enter your password to confirm deletion");
      return;
    }
    setShowConfirmModal(true);
  };

  const confirmDelete = async () => {
    setShowConfirmModal(false);
    setIsLoading(true);

    try {
      // Verify password by attempting re-authentication
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.email) {
        Alert.alert("Error", "Unable to verify user");
        setIsLoading(false);
        return;
      }

      // Attempt to verify credentials before deletion
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password,
      });
      if (signInError) {
        throw signInError;
      }

      // Requires a Postgres function named delete_my_account that removes
      // app data and deletes/deactivates the auth user with security definer.
      const { error: deleteError } = await supabase.rpc("delete_my_account");
      if (deleteError) {
        throw deleteError;
      }

      // Sign out and redirect
      await signOut();
      Alert.alert(
        "Account Deleted",
        "Your account has been permanently deleted.",
        [
          {
            text: "OK",
            onPress: () => router.replace("/welcome"),
          },
        ],
      );
    } catch (error) {
      console.error("Account deletion error:", error);
      Alert.alert(
        "Error",
        "Failed to delete account. Please check your password and try again.",
      );
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      {/* Header */}
      <View className="pt-12 pb-6 px-6 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-text-dark dark:text-white text-xl font-bold">
          Delete Account
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="w-10 h-10 bg-white dark:bg-dark-surface rounded-full items-center justify-center"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 bg-secondary dark:bg-dark-bg rounded-t-3xl px-6 pt-8">
        <Text className="text-text-dark dark:text-dark-text text-lg font-bold text-center mb-4">
          Are You Sure You Want To Delete Your Account?
        </Text>

        <View className="bg-white/30 dark:bg-dark-surface/50 rounded-2xl p-4 mb-6">
          <Text className="text-text-dark dark:text-dark-text text-sm leading-6 mb-2">
            This action will permanently delete all of your data, and you will
            not be able to recover it. Please keep the following in mind before
            proceeding:
          </Text>
          <Text className="text-text-dark dark:text-dark-text text-sm leading-6 mb-1">
            • All your expenses, income and associated transactions will be
            eliminated.
          </Text>
          <Text className="text-text-dark dark:text-dark-text text-sm leading-6 mb-1">
            • You will not be able to access your account or any related
            information.
          </Text>
          <Text className="text-text-dark dark:text-dark-text text-sm leading-6">
            • This action cannot be undone.
          </Text>
        </View>

        <Text className="text-text-dark dark:text-dark-text text-base font-semibold text-center mb-4">
          Please Enter Your Password To Confirm Deletion Of Your Account.
        </Text>

        {/* Password Input */}
        <View className="mb-8">
          <View className="flex-row items-center bg-white/50 dark:bg-dark-surface rounded-2xl px-4">
            <TextInput
              className="flex-1 text-text-dark dark:text-dark-text text-2xl tracking-widest py-4"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor="#A8C5BC"
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? (
                <EyeOff size={20} color="#A8C5BC" />
              ) : (
                <Eye size={20} color="#A8C5BC" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Delete Account Button */}
        <TouchableOpacity
          className="bg-primary rounded-full py-4 mb-4 opacity-100"
          onPress={handleDeleteAccount}
          disabled={isLoading}
        >
          <Text className="text-white text-center font-semibold text-base">
            {isLoading ? "Processing..." : "Yes, Delete Account"}
          </Text>
        </TouchableOpacity>

        {/* Cancel Button */}
        <TouchableOpacity
          className="bg-white/30 rounded-full py-4 mb-8"
          onPress={() => router.back()}
        >
          <Text className="text-text-dark text-center font-semibold text-base">
            Cancel
          </Text>
        </TouchableOpacity>

        {/* Bottom Spacing */}
        <View className="h-24" />
      </ScrollView>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-8">
          <View className="bg-white rounded-3xl p-8 w-full max-w-sm">
            <Text className="text-text-dark text-xl font-bold text-center mb-4">
              Delete Account
            </Text>
            <Text className="text-text-gray text-center mb-6">
              Are You Sure You Want To Log Out?
            </Text>
            <Text className="text-text-gray text-sm text-center mb-6">
              By deleting your account, you agree that you understand the
              consequences of this action and that you agree to permanently
              delete your account and all associated data.
            </Text>

            {/* Yes, Delete Account Button */}
            <TouchableOpacity
              className="bg-primary rounded-full py-4 mb-3 opacity-100"
              onPress={confirmDelete}
              disabled={isLoading}
            >
              <Text className="text-white text-center font-semibold text-base">
                {isLoading ? "Deleting..." : "Yes, Delete Account"}
              </Text>
            </TouchableOpacity>

            {/* Cancel Button */}
            <TouchableOpacity
              className="bg-secondary rounded-full py-4"
              onPress={() => setShowConfirmModal(false)}
            >
              <Text className="text-text-dark text-center font-semibold text-base">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
