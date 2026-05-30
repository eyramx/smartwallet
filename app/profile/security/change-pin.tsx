import { Button } from "@/components/Button";
import { APP_PIN_METADATA_KEY, getStoredPinHash, hashAppPin } from "@/lib/pin";
import { supabase } from "@/lib/supabase";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell, Eye, EyeOff } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ChangePinScreen() {
  const router = useRouter();
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const refreshPinState = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      setHasPin(null);
      return;
    }
    setHasPin(!!getStoredPinHash(data.user.user_metadata));
  }, []);

  useEffect(() => {
    void refreshPinState();
  }, [refreshPinState]);

  const validateFourDigits = (pin: string) =>
    pin.length === 4 && /^\d+$/.test(pin);

  const handleSubmit = async () => {
    if (hasPin === null) {
      Alert.alert("Error", "Could not load account. Try again.");
      return;
    }

    if (hasPin && !validateFourDigits(currentPin)) {
      Alert.alert("Error", "Enter your current 4-digit PIN");
      return;
    }

    if (!validateFourDigits(newPin)) {
      Alert.alert("Error", "New PIN must be exactly 4 digits");
      return;
    }

    if (newPin !== confirmPin) {
      Alert.alert("Error", "New PINs do not match");
      return;
    }

    setIsLoading(true);
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        throw userError ?? new Error("Not signed in");
      }

      const user = userData.user;
      const stored = getStoredPinHash(user.user_metadata);

      if (stored) {
        const currentHash = await hashAppPin(currentPin, user.id);
        if (currentHash !== stored) {
          Alert.alert("Error", "Current PIN is incorrect");
          setIsLoading(false);
          return;
        }
      }

      const nextHash = await hashAppPin(newPin, user.id);
      const { error: updateError } = await supabase.auth.updateUser({
        data: { [APP_PIN_METADATA_KEY]: nextHash },
      });

      if (updateError) {
        throw updateError;
      }

      await refreshPinState();
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");

      Alert.alert(
        "Success",
        stored ? "Your PIN has been updated." : "Your PIN has been set.",
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (error) {
      console.error("PIN update error:", error);
      Alert.alert("Error", "Could not save PIN. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const screenTitle = hasPin === false ? "Set PIN" : "Change PIN";
  const submitLabel =
    hasPin === false ? "Save PIN" : hasPin === true ? "Update PIN" : "Save";

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button">
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">
          {screenTitle}
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-8 dark:bg-dark-bg">
        <Text className="mb-6 text-sm leading-5 text-text-gray dark:text-dark-text-secondary">
          {hasPin === false
            ? "Choose a 4-digit PIN for quick app unlock. It is stored securely as a hash on your account."
            : "Enter your current PIN, then choose a new 4-digit PIN."}
        </Text>

        {hasPin ? (
          <View className="mb-6">
            <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
              Current PIN
            </Text>
            <View className="flex-row items-center rounded-2xl bg-white/50 px-4 dark:bg-dark-surface">
              <TextInput
                className="flex-1 py-4 text-2xl tracking-widest text-text-dark dark:text-dark-text"
                value={currentPin}
                onChangeText={setCurrentPin}
                placeholder="••••"
                placeholderTextColor="#A8C5BC"
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showCurrentPin}
              />
              <TouchableOpacity onPress={() => setShowCurrentPin(!showCurrentPin)}>
                {showCurrentPin ? (
                  <EyeOff size={20} color="#A8C5BC" />
                ) : (
                  <Eye size={20} color="#A8C5BC" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <View className="mb-6">
          <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
            New PIN
          </Text>
          <View className="flex-row items-center rounded-2xl bg-white/50 px-4 dark:bg-dark-surface">
            <TextInput
              className="flex-1 py-4 text-2xl tracking-widest text-text-dark dark:text-dark-text"
              value={newPin}
              onChangeText={setNewPin}
              placeholder="••••"
              placeholderTextColor="#A8C5BC"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry={!showNewPin}
            />
            <TouchableOpacity onPress={() => setShowNewPin(!showNewPin)}>
              {showNewPin ? (
                <EyeOff size={20} color="#A8C5BC" />
              ) : (
                <Eye size={20} color="#A8C5BC" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View className="mb-8">
          <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
            Confirm PIN
          </Text>
          <View className="flex-row items-center rounded-2xl bg-white/50 px-4 dark:bg-dark-surface">
            <TextInput
              className="flex-1 py-4 text-2xl tracking-widest text-text-dark dark:text-dark-text"
              value={confirmPin}
              onChangeText={setConfirmPin}
              placeholder="••••"
              placeholderTextColor="#A8C5BC"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry={!showConfirmPin}
            />
            <TouchableOpacity onPress={() => setShowConfirmPin(!showConfirmPin)}>
              {showConfirmPin ? (
                <EyeOff size={20} color="#A8C5BC" />
              ) : (
                <Eye size={20} color="#A8C5BC" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <Button
          title={isLoading ? "Saving…" : submitLabel}
          onPress={() => void handleSubmit()}
          variant="primary"
          loading={isLoading}
          disabled={isLoading || hasPin === null}
          className="mb-8"
        />

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
