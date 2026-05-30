import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useCategory } from "@/contexts/CategoryContext";
import { useCategoryRules } from "@/contexts/CategoryRuleContext";
import type { RuleMatchMode } from "@/lib/applyCategoryRules";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell, Trash2 } from "lucide-react-native";
import { useState } from "react";
import {
    Alert,
    Modal,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const MODES: { key: RuleMatchMode; label: string }[] = [
  { key: "contains", label: "Contains" },
  { key: "starts_with", label: "Starts with" },
  { key: "equals", label: "Equals" },
];

export default function CategoryRulesScreen() {
  const router = useRouter();
  const { categories } = useCategory();
  const { rules, loading, addRule, deleteRule } = useCategoryRules();
  const [modal, setModal] = useState(false);
  const [matchText, setMatchText] = useState("");
  const [mode, setMode] = useState<RuleMatchMode>("contains");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState("0");
  const [busy, setBusy] = useState(false);

  const openAdd = () => {
    setMatchText("");
    setMode("contains");
    setCategoryId(categories[0]?.id ?? "");
    setPriority("0");
    setModal(true);
  };

  const saveRule = async () => {
    if (!matchText.trim() || !categoryId) {
      Alert.alert("Fill in match text and category");
      return;
    }
    setBusy(true);
    try {
      await addRule({
        match_text: matchText.trim(),
        match_mode: mode,
        category_id: categoryId,
        priority: parseInt(priority, 10) || 0,
      });
      setModal(false);
    } catch (e: unknown) {
      Alert.alert("Error", e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-secondary dark:bg-dark-bg">
      <StatusBar style="dark" />

      <View className="bg-white px-6 pb-4 pt-14 dark:bg-dark-surface">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.back()}
            className="mr-4 rounded-full bg-secondary p-2 dark:bg-dark-bg"
          >
            <ArrowLeft size={24} color="#1A3B34" />
          </TouchableOpacity>
          <Text className="flex-1 text-xl font-bold text-text-dark dark:text-dark-text">
            Category rules
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/notifications")}
            className="h-10 w-10 items-center justify-center rounded-full bg-secondary dark:bg-dark-bg"
          >
            <Bell size={20} color="#1A3B34" />
          </TouchableOpacity>
        </View>
        <Text className="mt-2 text-sm text-text-gray dark:text-dark-text-secondary">
          When the description matches, FinWise picks that category before AI suggestions (manual data only).
        </Text>
      </View>

      <ScrollView className="flex-1 px-6 py-6">
        <Button title="Add rule" onPress={openAdd} className="mb-6" />

        {loading ? (
          <Text className="text-text-gray dark:text-dark-text-secondary">Loading…</Text>
        ) : rules.length === 0 ? (
          <Text className="text-text-gray dark:text-dark-text-secondary">
            No rules yet. Example: contains “uber” → Transport.
          </Text>
        ) : (
          <View className="gap-3 pb-24">
            {rules.map((r) => {
              const cat = categories.find((c) => c.id === r.category_id);
              return (
                <View
                  key={r.id}
                  className="rounded-2xl bg-white p-4 dark:bg-dark-surface"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="font-semibold text-text-dark dark:text-dark-text">
                        {r.match_mode}: “{r.match_text}”
                      </Text>
                      <Text className="mt-1 text-sm text-text-gray dark:text-dark-text-secondary">
                        → {cat?.name ?? r.category_id} · priority {r.priority}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert("Delete rule?", "", [
                          { text: "Cancel", style: "cancel" },
                          {
                            text: "Delete",
                            style: "destructive",
                            onPress: () => deleteRule(r.id),
                          },
                        ])
                      }
                    >
                      <Trash2 size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[85%] rounded-t-3xl bg-white px-6 pb-10 pt-6 dark:bg-dark-surface">
            <Text className="mb-4 text-xl font-bold text-text-dark dark:text-dark-text">
              New rule
            </Text>
            <ScrollView>
              <Input
                label="Match text"
                placeholder="e.g. starbucks"
                value={matchText}
                onChangeText={setMatchText}
                autoCapitalize="none"
              />
              <Text className="mb-2 mt-4 text-sm font-medium text-text-dark dark:text-dark-text">
                Match mode
              </Text>
              <View className="mb-4 flex-row flex-wrap gap-2">
                {MODES.map((m) => (
                  <TouchableOpacity
                    key={m.key}
                    onPress={() => setMode(m.key)}
                    className={`rounded-full px-4 py-2 ${mode === m.key ? "bg-primary dark:bg-dark-primary" : "bg-secondary dark:bg-dark-bg"}`}
                  >
                    <Text
                      className={`text-sm font-medium ${mode === m.key ? "text-white" : "text-text-dark dark:text-dark-text"}`}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
                Category
              </Text>
              <ScrollView horizontal className="mb-4 max-h-24">
                {categories.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    className={`mr-2 rounded-full px-4 py-2 ${categoryId === c.id ? "bg-primary dark:bg-dark-primary" : "bg-secondary dark:bg-dark-bg"}`}
                  >
                    <Text
                      className={`text-sm ${categoryId === c.id ? "text-white" : "text-text-dark dark:text-dark-text"}`}
                    >
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Input
                label="Priority (higher runs first)"
                placeholder="0"
                value={priority}
                onChangeText={setPriority}
                keyboardType="number-pad"
              />
              <View className="mt-6 flex-row gap-3">
                <Button
                  title="Cancel"
                  variant="secondary"
                  className="flex-1"
                  onPress={() => setModal(false)}
                />
                <Button
                  title={busy ? "Saving…" : "Save"}
                  className="flex-1"
                  onPress={saveRule}
                  disabled={busy}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
