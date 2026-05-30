import { getPublicWebsiteUrl, getSupportMailto } from "@/lib/contact";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Globe,
  Headphones,
  MessageCircle,
} from "lucide-react-native";
import * as Linking from "expo-linking";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function SupportScreen() {
  const router = useRouter();
  const supportMailto = getSupportMailto();
  const websiteUrl = getPublicWebsiteUrl();

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">
          Support
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-8 dark:bg-dark-bg">
        <Text className="mb-2 text-lg font-semibold text-text-dark dark:text-dark-text">
          How we can help
        </Text>
        <Text className="mb-6 text-sm leading-5 text-text-gray dark:text-dark-text-secondary">
          Use the options below. Live chat history is not stored in the app yet — use Help & FAQ or
          email when configured.
        </Text>

        <TouchableOpacity
          onPress={() => router.push("/profile/help")}
          className="mb-3 flex-row items-center rounded-2xl bg-white/80 p-4 dark:bg-dark-surface"
          activeOpacity={0.75}
        >
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-primary dark:bg-dark-primary">
            <Headphones size={22} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
              Help & FAQ
            </Text>
            <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
              Answers about accounts, passwords, and features
            </Text>
          </View>
          <ChevronRight size={20} color="#64748b" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/ai-assistant")}
          className="mb-3 flex-row items-center rounded-2xl bg-white/80 p-4 dark:bg-dark-surface"
          activeOpacity={0.75}
        >
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-primary dark:bg-dark-primary">
            <MessageCircle size={22} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
              Finance copilot
            </Text>
            <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
              Questions about your budgets and spending in this app
            </Text>
          </View>
          <ChevronRight size={20} color="#64748b" />
        </TouchableOpacity>

        {websiteUrl ? (
          <TouchableOpacity
            onPress={() => Linking.openURL(websiteUrl)}
            className="mb-3 flex-row items-center rounded-2xl bg-white/80 p-4 dark:bg-dark-surface"
            activeOpacity={0.75}
          >
            <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-primary dark:bg-dark-primary">
              <Globe size={22} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
                Website
              </Text>
              <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
                Open your published site
              </Text>
            </View>
            <ChevronRight size={20} color="#64748b" />
          </TouchableOpacity>
        ) : null}

        {supportMailto ? (
          <TouchableOpacity
            onPress={() => void Linking.openURL(supportMailto)}
            className="mb-8 flex-row items-center rounded-2xl bg-white/80 p-4 dark:bg-dark-surface"
            activeOpacity={0.75}
          >
            <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-primary dark:bg-dark-primary">
              <MessageCircle size={22} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
                Email support
              </Text>
              <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
                Opens your mail app
              </Text>
            </View>
            <ChevronRight size={20} color="#64748b" />
          </TouchableOpacity>
        ) : (
          <Text className="mb-8 text-sm leading-6 text-text-dark dark:text-dark-text">
            For personalized help, open Help & FAQ or use the finance copilot. Your administrator can add a website or
            support email link for your deployment.
          </Text>
        )}

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
