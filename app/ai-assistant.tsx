import { useAIAssistant } from "@/contexts/AIAssistantContext";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react-native";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

const COPILOT_SUGGESTIONS = [
  "Where am I overspending?",
  "Summarize my income vs expenses this month",
  "Which budget is closest to its limit?",
  "How can I reach my goals faster?",
];

export default function AIAssistantScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const backIconColor = scheme === "dark" ? "#F8FAFC" : "#1A3B34";
  const scrollRef = React.useRef<ScrollView>(null);
  const { messages, isSending, sendMessage, clearMessages, setMiniChatOpen } =
    useAIAssistant();
  const [input, setInput] = React.useState("");

  React.useEffect(() => {
    setMiniChatOpen(false);
  }, [setMiniChatOpen]);

  const scrollToBottom = React.useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  React.useEffect(() => {
    scrollToBottom();
  }, [messages, isSending, scrollToBottom]);

  const onSend = async (raw?: string) => {
    const content = (raw ?? input).trim();
    if (!content) return;
    setInput("");
    await sendMessage(content);
  };

  return (
    <SafeAreaView className="flex-1 bg-secondary dark:bg-dark-bg" edges={["top"]}>
      <StatusBar style="auto" />

      <View className="border-b border-gray-100 bg-white px-4 pb-4 pt-2 dark:border-dark-bg dark:bg-dark-surface">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="rounded-full bg-secondary p-2.5 dark:bg-dark-bg"
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={22} color={backIconColor} />
          </TouchableOpacity>
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 dark:bg-dark-primary/25">
              <Sparkles size={22} color="#02C38E" />
            </View>
            <View className="flex-1">
              <Text className="text-xl font-bold text-text-dark dark:text-dark-text">
                Finance copilot
              </Text>
              <Text className="text-xs text-text-gray dark:text-dark-text-secondary">
                Answers use your synced budgets & transactions
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={clearMessages}
            className="rounded-full bg-red-500/10 p-2.5"
            accessibilityLabel="Clear conversation"
          >
            <Trash2 size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <ScrollView
          ref={scrollRef}
          className="flex-1 px-4 py-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
        >
          {messages.length === 0 ? (
            <View className="rounded-3xl bg-white p-5 dark:bg-dark-surface">
              <Text className="mb-4 text-base font-semibold text-text-dark dark:text-dark-text">
                Ask anything about your finances
              </Text>
              <Text className="mb-4 text-sm leading-5 text-text-gray dark:text-dark-text-secondary">
                Spending patterns, budget health, savings goals — tap a starter below or type your own question.
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {COPILOT_SUGGESTIONS.map((line) => (
                  <TouchableOpacity
                    key={line}
                    onPress={() => void onSend(line)}
                    className="rounded-full border border-primary/35 bg-primary/8 px-4 py-2.5 dark:border-dark-primary/45 dark:bg-dark-primary/12"
                  >
                    <Text className="text-sm font-medium text-text-dark dark:text-dark-text">
                      {line}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            messages.map((m) => (
              <View
                key={m.id}
                className={`mb-3 max-w-[90%] rounded-2xl px-4 py-3 ${
                  m.role === "user"
                    ? "self-end bg-primary dark:bg-dark-primary"
                    : "self-start bg-white dark:bg-dark-surface"
                }`}
              >
                <Text
                  className={`text-[15px] leading-[22px] ${
                    m.role === "user"
                      ? "text-white"
                      : "text-text-dark dark:text-dark-text"
                  }`}
                >
                  {m.content}
                </Text>
              </View>
            ))
          )}
          {isSending ? (
            <View className="mb-4 max-w-[85%] self-start rounded-2xl bg-white px-4 py-3 dark:bg-dark-surface">
              <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
                Thinking…
              </Text>
            </View>
          ) : null}
          <View className="h-8" />
        </ScrollView>

        <SafeAreaView edges={["bottom"]} className="border-t border-gray-200 bg-white px-4 pt-3 dark:border-dark-bg dark:bg-dark-surface">
          <View className="mb-2 flex-row items-center rounded-2xl border border-gray-200 bg-secondary px-3 py-2 dark:border-dark-bg dark:bg-dark-bg">
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Message your copilot…"
              placeholderTextColor="#94a3b8"
              className="flex-1 py-2.5 text-[15px] text-text-dark dark:text-dark-text"
              onSubmitEditing={() => void onSend()}
              editable={!isSending}
            />
            <TouchableOpacity
              onPress={() => void onSend()}
              disabled={isSending}
              className={`ml-2 rounded-xl bg-primary p-2.5 dark:bg-dark-primary ${
                isSending ? "opacity-50" : ""
              }`}
            >
              <Send size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
