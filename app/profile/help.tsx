import { getPublicWebsiteUrl, getSupportMailto } from "@/lib/contact";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronRight,
  Globe,
  Headphones,
  MessageCircle,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const FAQ_ENTRIES: { question: string; answer: string }[] = [
  {
    question: "How do I start using FinWise?",
    answer:
      "Create an account, sign in, then add categories if needed and log income and expenses from the home tab or Add transaction. Budgets and goals use the amounts you enter.",
  },
  {
    question: "How much does FinWise cost?",
    answer:
      "This build does not process in-app purchases. Any future pricing will be communicated inside the app before it applies.",
  },
  {
    question: "How do I contact support?",
    answer:
      "Open Support from your profile for FAQ, the finance copilot, and optional email or website links when your administrator configures them.",
  },
  {
    question: "How do I reset my password?",
    answer:
      "On the login screen, tap Forgot password, enter your email, and follow the reset link. Then choose a new password on the reset screen.",
  },
  {
    question: "How is my data protected?",
    answer:
      "Your session is secured with Supabase Auth. Transaction and budget data is stored under your user account with database access controls. Use a strong password and keep your device secure.",
  },
  {
    question: "Can I change currency, theme, or notifications?",
    answer:
      "Yes. Go to Profile → Settings to set currency and language preferences, toggle dark mode, and choose notification-related options stored on this device.",
  },
  {
    question: "How do I delete my account?",
    answer:
      "Go to Profile → Settings → Delete account and follow the steps. This is intended to remove your app-side access according to your backend configuration.",
  },
  {
    question: "Where is my expense history?",
    answer:
      "Use the Transactions tab for the full list, and Search from the home or analysis screens to filter. Summaries appear on Home and Analysis from the same live data.",
  },
  {
    question: "Does the app work offline?",
    answer:
      "The app expects a network connection to load and sync data with Supabase. Without connectivity, cached views may appear stale until you reconnect.",
  },
];

interface ContactRowProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  onPress: () => void;
}

function ContactRow({ icon, label, description, onPress }: ContactRowProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="mb-3 flex-row items-center rounded-2xl bg-white/80 p-4 dark:bg-dark-surface"
      activeOpacity={0.75}
    >
      <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-primary dark:bg-dark-primary">
        {icon}
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
          {label}
        </Text>
        <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
          {description}
        </Text>
      </View>
      <ChevronRight size={20} color="#64748b" />
    </TouchableOpacity>
  );
}

interface FAQItemProps {
  question: string;
  answer: string;
}

function FAQItem({ question, answer }: FAQItemProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <TouchableOpacity
      onPress={() => setExpanded(!expanded)}
      className="border-b border-white/20 py-4 dark:border-dark-bg"
      activeOpacity={0.7}
    >
      <View className="flex-row items-center justify-between">
        <Text className="mr-2 flex-1 text-sm font-medium text-text-dark dark:text-dark-text">
          {question}
        </Text>
        <ChevronDown
          size={20}
          color="#1A3B34"
          style={{
            transform: [{ rotate: expanded ? "180deg" : "0deg" }],
          }}
        />
      </View>
      {expanded ? (
        <Text className="mt-2 text-sm leading-5 text-text-gray dark:text-dark-text-secondary">
          {answer}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

export default function HelpScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"faq" | "contact">("faq");
  const [searchQuery, setSearchQuery] = useState("");
  const supportMailto = getSupportMailto();
  const websiteUrl = getPublicWebsiteUrl();

  const filteredFaq = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FAQ_ENTRIES;
    return FAQ_ENTRIES.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  return (
    <View className="flex-1 bg-primary dark:bg-dark-primary">
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-6 pb-6 pt-12">
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-text-dark dark:text-white">
          Help & FAQ
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/notifications")}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-dark-surface"
        >
          <Bell size={20} color="#1A3B34" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 rounded-t-3xl bg-secondary px-6 pt-8 dark:bg-dark-bg">
        <Text className="mb-4 text-center text-lg font-semibold text-text-dark dark:text-dark-text">
          How can we help?
        </Text>

        <View className="mb-6 flex-row rounded-full bg-white/30 p-1 dark:bg-dark-surface">
          <TouchableOpacity
            onPress={() => setActiveTab("faq")}
            className={`flex-1 rounded-full py-3 ${activeTab === "faq" ? "bg-primary dark:bg-dark-primary" : ""}`}
          >
            <Text
              className={`text-center font-semibold ${
                activeTab === "faq" ? "text-white" : "text-text-dark dark:text-dark-text"
              }`}
            >
              FAQ
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab("contact")}
            className={`flex-1 rounded-full py-3 ${activeTab === "contact" ? "bg-primary dark:bg-dark-primary" : ""}`}
          >
            <Text
              className={`text-center font-semibold ${
                activeTab === "contact"
                  ? "text-white"
                  : "text-text-dark dark:text-dark-text"
              }`}
            >
              Contact
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === "faq" ? (
          <>
            <TextInput
              className="mb-6 rounded-2xl border-2 border-primary bg-white px-4 py-3 text-base text-text-dark dark:bg-dark-surface dark:text-dark-text"
              placeholder="Search questions…"
              placeholderTextColor="#A8C5BC"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <View>
              {filteredFaq.length === 0 ? (
                <Text className="py-6 text-center text-sm text-text-gray dark:text-dark-text-secondary">
                  No questions match your search.
                </Text>
              ) : (
                filteredFaq.map((item) => (
                  <FAQItem
                    key={item.question}
                    question={item.question}
                    answer={item.answer}
                  />
                ))
              )}
            </View>
          </>
        ) : (
          <View>
            <ContactRow
              icon={<Headphones size={22} color="#ffffff" />}
              label="Support hub"
              description="FAQ, copilot, and optional links"
              onPress={() => router.push("/profile/support")}
            />
            {websiteUrl ? (
              <ContactRow
                icon={<Globe size={22} color="#ffffff" />}
                label="Website"
                description="Open your published site"
                onPress={() => void Linking.openURL(websiteUrl)}
              />
            ) : null}
            {supportMailto ? (
              <ContactRow
                icon={<MessageCircle size={22} color="#ffffff" />}
                label="Email support"
                description="Opens your mail app"
                onPress={() => void Linking.openURL(supportMailto)}
              />
            ) : null}
          </View>
        )}

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
