import { useAIAssistant } from "@/contexts/AIAssistantContext";
import {
    AI_ASSISTANT_BUBBLE_RESET_EVENT,
    AI_ASSISTANT_BUBBLE_STORAGE_KEY,
} from "@/lib/assistantBubble";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePathname, useRouter } from "expo-router";
import { MessageCircle, Send, Sparkles, Trash2, X } from "lucide-react-native";
import React from "react";
import {
    DeviceEventEmitter,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    useWindowDimensions,
    View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BUBBLE_SIZE = 56;

const MINI_SUGGESTIONS = [
  "Where am I overspending?",
  "How are my budgets doing?",
  "Any tips to save more this month?",
];

export function AIAssistantBubble() {
  const router = useRouter();
  const pathname = usePathname();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const scrollRef = React.useRef<ScrollView>(null);
  const {
    messages,
    isSending,
    isMiniChatOpen,
    setMiniChatOpen,
    sendMessage,
    clearMessages,
  } = useAIAssistant();
  const [input, setInput] = React.useState("");

  const layoutSV = useSharedValue({
    W: winW,
    H: winH,
    topInset: insets.top,
    bottomInset: insets.bottom,
  });

  React.useEffect(() => {
    layoutSV.value = {
      W: winW,
      H: winH,
      topInset: insets.top,
      bottomInset: insets.bottom,
    };
  }, [winW, winH, insets.top, insets.bottom, layoutSV]);

  const defaultLeft = 24;
  const defaultTop = winH - Math.max(insets.bottom, 12) - 32 - BUBBLE_SIZE;

  const posX = useSharedValue(defaultLeft);
  const posY = useSharedValue(defaultTop);
  const dragOrigin = useSharedValue({ x: 0, y: 0 });

  // Modal dragging
  const modalTranslateY = useSharedValue(0);
  const modalDragOrigin = useSharedValue(0);
  const maxModalHeight = Math.floor(winH * 0.88);
  const minModalHeight = maxModalHeight * 0.4; // 40% of max

  React.useEffect(() => {
    // Reset modal position when opened
    if (isMiniChatOpen) {
      modalTranslateY.value = 0;
    }
  }, [isMiniChatOpen, modalTranslateY]);

  React.useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(AI_ASSISTANT_BUBBLE_STORAGE_KEY).then((raw) => {
      if (!alive || !raw) return;
      try {
        const p = JSON.parse(raw) as { left?: unknown; top?: unknown };
        if (typeof p.left === "number" && typeof p.top === "number") {
          posX.value = p.left;
          posY.value = p.top;
        }
      } catch {
        /* ignore */
      }
    });
    return () => {
      alive = false;
    };
  }, [posX, posY]);

  React.useEffect(() => {
    const margin = 12;
    const maxX = winW - margin - BUBBLE_SIZE;
    const maxY = winH - insets.bottom - margin - BUBBLE_SIZE;
    const minX = margin;
    const minY = insets.top + margin;
    posX.value = Math.min(Math.max(posX.value, minX), maxX);
    posY.value = Math.min(Math.max(posY.value, minY), maxY);
  }, [winW, winH, insets.top, insets.bottom, posX, posY]);

  React.useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      AI_ASSISTANT_BUBBLE_RESET_EVENT,
      () => {
        const margin = 12;
        const left = margin * 2;
        const top = winH - Math.max(insets.bottom, 12) - 32 - BUBBLE_SIZE;
        posX.value = Math.min(
          Math.max(left, margin),
          winW - margin - BUBBLE_SIZE,
        );
        posY.value = Math.min(
          Math.max(top, insets.top + margin),
          winH - insets.bottom - margin - BUBBLE_SIZE,
        );
      },
    );
    return () => sub.remove();
  }, [winW, winH, insets.top, insets.bottom, posX, posY]);

  const persistPosition = React.useCallback((x: number, y: number) => {
    void AsyncStorage.setItem(
      AI_ASSISTANT_BUBBLE_STORAGE_KEY,
      JSON.stringify({ left: x, top: y }),
    );
  }, []);

  const openMiniChat = React.useCallback(() => {
    setMiniChatOpen(true);
  }, [setMiniChatOpen]);

  const tapGesture = React.useMemo(
    () =>
      Gesture.Tap().onEnd(() => {
        runOnJS(openMiniChat)();
      }),
    [openMiniChat],
  );

  const panGesture = React.useMemo(
    () =>
      Gesture.Pan()
        .onStart(() => {
          dragOrigin.value = { x: posX.value, y: posY.value };
        })
        .onUpdate((e) => {
          posX.value = dragOrigin.value.x + e.translationX;
          posY.value = dragOrigin.value.y + e.translationY;
        })
        .onEnd((e) => {
          "worklet";
          const moved = Math.hypot(e.translationX, e.translationY);
          const { W, H, topInset, bottomInset } = layoutSV.value;
          const margin = 12;
          const b = BUBBLE_SIZE;
          posX.value = Math.min(Math.max(posX.value, margin), W - margin - b);
          posY.value = Math.min(
            Math.max(posY.value, topInset + margin),
            H - bottomInset - margin - b,
          );
          if (moved < 14) {
            runOnJS(openMiniChat)();
          }
          runOnJS(persistPosition)(posX.value, posY.value);
        }),
    [dragOrigin, layoutSV, openMiniChat, persistPosition, posX, posY],
  );

  const composedGesture = React.useMemo(
    () => Gesture.Exclusive(tapGesture, panGesture),
    [tapGesture, panGesture],
  );

  const modalDragGesture = React.useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-10, 10])
        .failOffsetX([-10, 10])
        .onStart(() => {
          modalDragOrigin.value = modalTranslateY.value;
        })
        .onUpdate((e) => {
          modalTranslateY.value = Math.max(
            modalDragOrigin.value - e.translationY,
            0,
          );
        })
        .onEnd((e) => {
          "worklet";
          const velocity = -e.velocityY;
          const threshold = 50;

          if (
            velocity > threshold ||
            modalTranslateY.value > maxModalHeight * 0.5
          ) {
            // Snap to top
            modalTranslateY.value = 0;
          } else if (
            velocity < -threshold ||
            modalTranslateY.value < minModalHeight
          ) {
            // Close modal
            runOnJS(setMiniChatOpen)(false);
          } else {
            // Snap back to normal position
            modalTranslateY.value = 0;
          }
        }),
    [
      modalDragOrigin,
      modalTranslateY,
      maxModalHeight,
      minModalHeight,
      setMiniChatOpen,
    ],
  );

  const modalAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: modalTranslateY.value }],
  }));

  const bubbleAnimatedStyle = useAnimatedStyle(() => ({
    position: "absolute",
    left: posX.value,
    top: posY.value,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#02C38E",
    elevation: 32,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    zIndex: 99999,
  }));

  const scrollToBottom = React.useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  React.useEffect(() => {
    if (pathname.includes("add-transaction")) {
      setMiniChatOpen(false);
    }
  }, [pathname, setMiniChatOpen]);

  React.useEffect(() => {
    if (!isMiniChatOpen) return;
    scrollToBottom();
  }, [messages, isSending, isMiniChatOpen, scrollToBottom]);

  if (
    pathname.includes("add-transaction") ||
    pathname.includes("ai-assistant")
  ) {
    return null;
  }

  const onSend = async (raw?: string) => {
    const content = (raw ?? input).trim();
    if (!content) return;
    setInput("");
    await sendMessage(content);
  };

  const bottomPad = Math.max(insets.bottom, 12);

  return (
    <>
      <GestureDetector gesture={composedGesture}>
        <Animated.View
          collapsable={false}
          style={bubbleAnimatedStyle}
          accessibilityRole="button"
          accessibilityLabel="Finance assistant"
          accessibilityHint="Tap to open chat or drag to move on screen."
        >
          <MessageCircle size={26} color="#fff" strokeWidth={2.2} />
        </Animated.View>
      </GestureDetector>

      <Modal
        visible={isMiniChatOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMiniChatOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setMiniChatOpen(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="max-h-[88%]"
            onStartShouldSetResponder={() => true}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <Animated.View
                style={[
                  {
                    overflow: "hidden",
                    borderTopLeftRadius: 24,
                    borderTopRightRadius: 24,
                    backgroundColor: scheme === "dark" ? "#1a2332" : "#ffffff",
                    paddingBottom: bottomPad,
                    shadowColor: "#000",
                    shadowOpacity: 0.15,
                    shadowRadius: 16,
                    elevation: 24,
                  },
                  modalAnimatedStyle,
                ]}
              >
                <GestureDetector gesture={modalDragGesture}>
                  <View className="border-b border-gray-100 px-4 pb-3 pt-4 dark:border-dark-bg">
                    <View className="mb-3 h-1 w-10 self-center rounded-full bg-gray-300 dark:bg-gray-600" />
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 flex-row items-center gap-3 pr-2">
                        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 dark:bg-dark-primary/25">
                          <Sparkles size={22} color="#02C38E" />
                        </View>
                        <View className="flex-1">
                          <Text className="text-lg font-bold text-text-dark dark:text-dark-text">
                            Finance assistant
                          </Text>
                          <Text className="text-xs text-text-gray dark:text-dark-text-secondary">
                            Budgets, spending & goals — based on your data
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row items-center gap-1">
                        <TouchableOpacity
                          onPress={() => router.push("/ai-assistant")}
                          className="rounded-full bg-secondary px-3 py-2 dark:bg-dark-bg"
                        >
                          <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
                            Full screen
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={clearMessages}
                          className="rounded-full p-2"
                          accessibilityLabel="Clear chat"
                        >
                          <Trash2 size={18} color="#ef4444" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => setMiniChatOpen(false)}
                          className="rounded-full p-2"
                          accessibilityLabel="Close"
                        >
                          <X size={20} color="#64748b" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </GestureDetector>

                <ScrollView
                  ref={scrollRef}
                  className="max-h-72 px-4 pt-3"
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  onContentSizeChange={scrollToBottom}
                >
                  {messages.length === 0 ? (
                    <View>
                      <Text className="mb-3 text-sm text-text-gray dark:text-dark-text-secondary">
                        Try one of these:
                      </Text>
                      <View className="flex-row flex-wrap gap-2">
                        {MINI_SUGGESTIONS.map((line) => (
                          <TouchableOpacity
                            key={line}
                            onPress={() => void onSend(line)}
                            className="rounded-full border border-primary/30 bg-primary/5 px-3 py-2 dark:border-dark-primary/40 dark:bg-dark-primary/10"
                          >
                            <Text className="text-xs font-medium text-text-dark dark:text-dark-text">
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
                        className={`mb-3 max-w-[92%] rounded-2xl px-4 py-3 ${
                          m.role === "user"
                            ? "self-end bg-primary dark:bg-dark-primary"
                            : "self-start bg-secondary dark:bg-dark-bg"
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
                    <View className="mb-3 max-w-[85%] self-start rounded-2xl bg-secondary px-4 py-3 dark:bg-dark-bg">
                      <Text className="text-sm text-text-gray dark:text-dark-text-secondary">
                        Thinking…
                      </Text>
                    </View>
                  ) : null}
                </ScrollView>

                <View className="mt-2 px-4 pt-2">
                  <View className="flex-row items-center rounded-2xl border border-gray-200 bg-secondary px-3 py-2 dark:border-dark-bg dark:bg-dark-bg">
                    <TextInput
                      value={input}
                      onChangeText={setInput}
                      placeholder="Ask about your money…"
                      placeholderTextColor="#94a3b8"
                      className="flex-1 py-2 text-[15px] text-text-dark dark:text-dark-text"
                      onSubmitEditing={() => void onSend()}
                      editable={!isSending}
                    />
                    <TouchableOpacity
                      onPress={() => void onSend()}
                      disabled={isSending}
                      className={`ml-2 rounded-xl bg-primary p-2.5 dark:bg-dark-primary ${
                        isSending ? "opacity-50" : ""
                      }`}
                      accessibilityLabel="Send message"
                    >
                      <Send size={18} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </View>
              </Animated.View>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </>
  );
}
