import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function TermsScreen() {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">
          Terms & conditions
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-8 dark:bg-dark-bg">
        <Text className="mb-4 text-xl font-bold text-text-dark dark:text-dark-text">
          FinWise terms of use
        </Text>

        <Text className="mb-4 text-sm leading-6 text-text-dark dark:text-dark-text">
          By using FinWise (&quot;the app&quot;), you agree to these terms. If you do not agree,
          do not use the app.
        </Text>

        <Text className="mb-2 text-sm font-semibold text-text-dark dark:text-dark-text">
          1. What we provide
        </Text>
        <Text className="mb-4 text-sm leading-6 text-text-dark dark:text-dark-text">
          FinWise helps you record expenses, budgets, goals, and recurring items. Insights and AI
          responses are informational only — they are not financial, legal, or tax advice.
        </Text>

        <Text className="mb-2 text-sm font-semibold text-text-dark dark:text-dark-text">
          2. Your account
        </Text>
        <Text className="mb-4 text-sm leading-6 text-text-dark dark:text-dark-text">
          You are responsible for keeping your login credentials secure and for activity under your
          account. Notify us through Help & support if you suspect unauthorized access.
        </Text>

        <Text className="mb-2 text-sm font-semibold text-text-dark dark:text-dark-text">
          3. Data & privacy
        </Text>
        <Text className="mb-4 text-sm leading-6 text-text-dark dark:text-dark-text">
          Your data is processed to operate the features you use (sync, backups, AI assistant).
          Use only accurate information you are entitled to enter. Do not misuse the service or
          attempt to access others&apos; data.
        </Text>

        <Text className="mb-2 text-sm font-semibold text-text-dark dark:text-dark-text">
          4. Acceptable use
        </Text>
        <Text className="mb-4 text-sm leading-6 text-text-dark dark:text-dark-text">
          Do not reverse engineer, overload, or interfere with the app or its backend except as
          allowed by law. We may suspend access that violates these terms or poses risk to users.
        </Text>

        <Text className="mb-2 text-sm font-semibold text-text-dark dark:text-dark-text">
          5. Limitation of liability
        </Text>
        <Text className="mb-4 text-sm leading-6 text-text-dark dark:text-dark-text">
          To the fullest extent permitted by law, FinWise is provided &quot;as is&quot; without
          warranties of any kind. We are not liable for losses arising from reliance on summaries,
          charts, or assistant replies.
        </Text>

        <Text className="mb-2 text-sm font-semibold text-text-dark dark:text-dark-text">
          6. Changes
        </Text>
        <Text className="mb-6 text-sm leading-6 text-text-dark dark:text-dark-text">
          We may update these terms. Continued use after changes means you accept the updated terms.
          For questions, use Help & FAQ or Support in the app.
        </Text>

        <TouchableOpacity
          onPress={() => setAccepted(!accepted)}
          className="mb-6 flex-row items-center"
          activeOpacity={0.7}
        >
          <View
            className={`mr-3 h-6 w-6 items-center justify-center rounded border-2 ${
              accepted
                ? "border-primary bg-primary"
                : "border-text-dark bg-transparent dark:border-dark-text"
            }`}
          >
            {accepted ? <Text className="font-bold text-white">✓</Text> : null}
          </View>
          <Text className="flex-1 text-sm text-text-dark dark:text-dark-text">
            I have read and accept these terms
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className={`mb-8 rounded-full py-4 ${accepted ? "bg-primary" : "bg-gray-300"}`}
          onPress={() => accepted && router.back()}
          disabled={!accepted}
        >
          <Text
            className={`text-center text-base font-semibold ${
              accepted ? "text-white" : "text-gray-500"
            }`}
          >
            Continue
          </Text>
        </TouchableOpacity>

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
