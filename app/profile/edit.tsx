import { ProfileAvatar } from "@/components/ProfileAvatar";
import { useTheme } from "@/contexts/ThemeContext";
import { uploadAvatarToStorage } from "@/lib/avatarUpload";
import { useUserData } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell, Camera } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function EditProfileScreen() {
  const router = useRouter();
  const user = useUserData();
  const [pushNotifications, setPushNotifications] = useState(true);
  const { isDarkMode, toggleTheme } = useTheme();

  const [displayName, setDisplayName] = useState(
    () => user?.displayName ?? "",
  );
  const [pendingAvatarUri, setPendingAvatarUri] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const pickAvatar = useCallback(async (source: "library" | "camera") => {
    try {
      const perm =
        source === "library"
          ? await ImagePicker.requestMediaLibraryPermissionsAsync()
          : await ImagePicker.requestCameraPermissionsAsync();

      if (!perm.granted) {
        Alert.alert(
          "Permission needed",
          source === "library"
            ? "Allow photo library access to set your profile picture."
            : "Allow camera access to take your profile picture.",
        );
        return;
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      };

      const result =
        source === "library"
          ? await ImagePicker.launchImageLibraryAsync(options)
          : await ImagePicker.launchCameraAsync(options);

      if (!result.canceled && result.assets[0]?.uri) {
        setPendingAvatarUri(result.assets[0].uri);
      }
    } catch (e) {
      Alert.alert(
        "Could not open picker",
        e instanceof Error ? e.message : "Try again.",
      );
    }
  }, []);

  const promptAvatarSource = useCallback(() => {
    Alert.alert("Profile photo", "Choose a source", [
      {
        text: "Photo library",
        onPress: () => void pickAvatar("library"),
      },
      {
        text: "Camera",
        onPress: () => void pickAvatar("camera"),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  }, [pickAvatar]);

  useEffect(() => {
    setDisplayName(user?.displayName ?? "");
  }, [user?.displayName]);

  const handleUpdateProfile = async () => {
    if (!user?.id) return;
    setIsSaving(true);
    try {
      let avatarUrl: string | undefined =
        user.avatarUrl ?? undefined;

      if (pendingAvatarUri) {
        avatarUrl = await uploadAvatarToStorage(user.id, pendingAvatarUri);
      }

      const trimmed = displayName.trim();
      const { error } = await supabase.auth.updateUser({
        data: {
          display_name: trimmed.length > 0 ? trimmed : null,
          ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
        },
      });

      if (error) throw error;

      setPendingAvatarUri(null);
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (e) {
      Alert.alert(
        "Could not save",
        e instanceof Error ? e.message : "Try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const avatarPreviewUri = pendingAvatarUri ?? user?.avatarUrl ?? null;

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      {/* Header */}
      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">
          Edit My Profile
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary dark:bg-dark-bg">
        {/* Profile Image */}
        <View className="items-center pb-6 pt-8">
          <View className="relative">
            <ProfileAvatar uri={avatarPreviewUri} size={128} />
            <TouchableOpacity
              onPress={promptAvatarSource}
              disabled={isSaving}
              className="absolute bottom-0 right-0 h-10 w-10 items-center justify-center rounded-full bg-primary dark:bg-dark-primary"
              accessibilityLabel="Change profile photo"
            >
              <Camera size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <Text className="mb-1 mt-4 text-2xl font-bold text-text-dark dark:text-dark-text">
            {displayName.trim() ||
              user?.email?.split("@")[0] ||
              "User"}
          </Text>
          <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
            {user?.email}
          </Text>
        </View>

        {/* Form */}
        <View className="px-6">
          <Text className="mb-6 text-xl font-bold text-text-dark dark:text-dark-text">
            Account Settings
          </Text>

          {/* Username */}
          <View className="mb-4">
            <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
              Display name
            </Text>
            <TextInput
              className="rounded-2xl bg-white/50 px-4 py-4 text-base text-text-dark dark:bg-dark-surface dark:text-dark-text"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Display name"
              placeholderTextColor="#A8C5BC"
              editable={!isSaving}
            />
          </View>

          {/* Phone */}
          <View className="mb-4">
            <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
              Phone
            </Text>
            <TextInput
              className="rounded-2xl bg-white/50 px-4 py-4 text-base text-text-dark dark:bg-dark-surface dark:text-dark-text"
              placeholder="Phone number"
              placeholderTextColor="#A8C5BC"
              keyboardType="phone-pad"
              editable={!isSaving}
            />
          </View>

          {/* Email */}
          <View className="mb-6">
            <Text className="mb-2 text-sm font-medium text-text-dark">
              Email Address
            </Text>
            <TextInput
              className="rounded-2xl bg-white/50 px-4 py-4 text-base text-text-dark dark:bg-dark-surface dark:text-dark-text"
              defaultValue={user?.email || ""}
              placeholder="Email"
              placeholderTextColor="#A8C5BC"
              keyboardType="email-address"
              editable={false}
            />
          </View>

          {/* Push Notifications Toggle */}
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-base font-medium text-text-dark dark:text-dark-text">
              Push Notifications
            </Text>
            <Switch
              value={pushNotifications}
              onValueChange={setPushNotifications}
              trackColor={{ false: "#D1D5DB", true: "#00D9A3" }}
              thumbColor="#ffffff"
              disabled={isSaving}
            />
          </View>

          {/* Dark Theme Toggle */}
          <View className="mb-8 flex-row items-center justify-between">
            <Text className="text-base font-medium text-text-dark dark:text-dark-text">
              Turn Dark Theme
            </Text>
            <Switch
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{ false: "#D1D5DB", true: "#00D9A3" }}
              thumbColor="#ffffff"
              disabled={isSaving}
            />
          </View>

          {/* Update Button */}
          <TouchableOpacity
            className={`mb-8 rounded-full bg-primary py-4 dark:bg-dark-primary ${isSaving ? "opacity-70" : ""}`}
            onPress={() => void handleUpdateProfile()}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-center text-base font-semibold text-white">
                Update Profile
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Bottom Spacing */}
        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
