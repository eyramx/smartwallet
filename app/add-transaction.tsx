import { Button } from "@/components/Button";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Input } from "@/components/Input";
import { useCategory } from "@/contexts/CategoryContext";
import { useCategoryRules } from "@/contexts/CategoryRuleContext";
import { useTransaction } from "@/contexts/TransactionContext";
import { useWallet } from "@/contexts/WalletContext";
import { useUserData } from "@/lib/auth";
import { resolveCategoryFromRules } from "@/lib/applyCategoryRules";
import {
  CategoryPrediction,
  logCategorizationFeedback,
  predictCategorySmart,
} from "@/lib/categorization";
import { useRouter } from "expo-router";
import { X } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
}

export default function AddTransactionScreen() {
  const router = useRouter();
  const user = useUserData();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { addTransaction: saveTransaction } = useTransaction();
  const { categories, loading: loadingCategories } = useCategory();
  const { rules } = useCategoryRules();
  const { wallets, defaultWalletId } = useWallet();
  const [walletIdForTx, setWalletIdForTx] = useState<string | null>(null);

  const ruleRows = useMemo(
    () =>
      rules
        .filter((r) => r.is_active)
        .map((r) => ({
          match_text: r.match_text,
          match_mode: r.match_mode,
          category_id: r.category_id,
          priority: r.priority,
          is_active: r.is_active,
        })),
    [rules],
  );

  useEffect(() => {
    if (defaultWalletId) setWalletIdForTx(defaultWalletId);
  }, [defaultWalletId]);
  const [submitting, setSubmitting] = useState(false);
  const [prediction, setPrediction] = useState<CategoryPrediction | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [categoryLocked, setCategoryLocked] = useState(false);
  const predictionRequestRef = useRef(0);
  const prevCategoryCountRef = useRef(0);

  useEffect(() => {
    const prevCount = prevCategoryCountRef.current;
    const len = categories.length;
    prevCategoryCountRef.current = len;

    if (categoryLocked || len === 0) return;
    const text = description.trim();
    if (text.length < 3) return;

    const ruleCat =
      text.length >= 2
        ? resolveCategoryFromRules(text, ruleRows, categories)
        : null;
    if (ruleCat) {
      setSelectedCategory(ruleCat);
      setCategoryLocked(true);
      setPrediction(null);
      return;
    }

    // Avoid re-running when categories refetch but length unchanged; run when list first fills (seed/load).
    if (prevCount !== 0) return;

    let cancelled = false;
    const requestId = ++predictionRequestRef.current;

    (async () => {
      setIsPredicting(true);
      const nextPrediction = await predictCategorySmart(text, categories);
      if (cancelled || requestId !== predictionRequestRef.current) return;
      setIsPredicting(false);
      setPrediction(nextPrediction);

      if (nextPrediction.category && nextPrediction.confidence >= 0.45) {
        const matchingCat = categories.find(
          (c: Category) =>
            c.name.toLowerCase() === nextPrediction.category!.toLowerCase(),
        );
        if (matchingCat) {
          setSelectedCategory(matchingCat.id);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [categories, categoryLocked, description, ruleRows]);

  const handleDescriptionChange = async (text: string) => {
    setDescription(text);
    const trimmed = text.trim();
    if (!trimmed) {
      setPrediction(null);
      setCategoryLocked(false);
      setSelectedCategory(null);
      return;
    }

    if (categories.length > 0 && trimmed.length >= 2) {
      const rid = resolveCategoryFromRules(trimmed, ruleRows, categories);
      if (rid) {
        setSelectedCategory(rid);
        setCategoryLocked(true);
        setPrediction(null);
        setIsPredicting(false);
        return;
      }
    }
    setCategoryLocked(false);

    if (trimmed.length < 3 || categories.length === 0) {
      if (trimmed.length < 3) {
        setPrediction(null);
      }
      return;
    }

    const requestId = ++predictionRequestRef.current;
    setIsPredicting(true);
    const nextPrediction = await predictCategorySmart(text, categories);
    if (requestId !== predictionRequestRef.current) {
      return;
    }
    setIsPredicting(false);
    setPrediction(nextPrediction);

    if (nextPrediction.category && nextPrediction.confidence >= 0.45) {
      const matchingCat = categories.find(
        (c: Category) =>
          c.name.toLowerCase() === nextPrediction.category!.toLowerCase(),
      );
      if (matchingCat) {
        setSelectedCategory(matchingCat.id);
      }
    }
  };

  const handleSubmit = async () => {
    if (!amount || !description || !selectedCategory) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (!user) {
      Alert.alert("Error", "User not authenticated");
      return;
    }

    setSubmitting(true);
    try {
      await saveTransaction({
        amount: parseFloat(amount),
        description,
        date: new Date(),
        category_id: selectedCategory,
        wallet_id: walletIdForTx ?? undefined,
      });

      const selected = categories.find((c) => c.id === selectedCategory);
      if (selected && prediction) {
        const predicted = categories.find(
          (c) =>
            prediction.category &&
            c.name.toLowerCase() === prediction.category.toLowerCase(),
        );

        await logCategorizationFeedback({
          description,
          predictedCategoryName: prediction.category,
          predictedCategoryId: predicted?.id ?? null,
          selectedCategoryName: selected.name,
          selectedCategoryId: selected.id,
          source: prediction.source ?? "fallback",
          confidence: prediction.confidence,
          reason: prediction.reason,
          matchedKeywords: prediction.matchedKeywords,
        });
      }

      router.back();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-secondary"
    >
      <View className="flex-1">
        {/* Header */}
        <View className="flex-row items-center justify-between px-6 py-4 bg-primary pt-12">
          <Text className="text-white text-xl font-bold">Add Transaction</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-8 h-8 items-center justify-center bg-white/20 rounded-full"
          >
            {/* @ts-ignore */}
            <X size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 px-6 pt-6">
          <Input
            label="Amount"
            placeholder="0.00"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />

          <Input
            label="Description"
            placeholder="e.g. Lunch, Taxi, etc."
            value={description}
            onChangeText={handleDescriptionChange}
          />

          <Text className="mb-2 mt-2 font-medium text-text-dark">Wallet</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4 max-h-14"
          >
            {wallets.map((w) => (
              <TouchableOpacity
                key={w.id}
                onPress={() => setWalletIdForTx(w.id)}
                className={cn(
                  "mr-2 rounded-full border-2 px-4 py-2",
                  walletIdForTx === w.id
                    ? "border-primary bg-primary/10"
                    : "border-gray-200 bg-white",
                )}
              >
                <Text className="text-sm font-medium text-text-dark">{w.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {isPredicting ? (
            <Text className="text-xs text-text-gray mb-2">
              Predicting category...
            </Text>
          ) : prediction?.category ? (
            <Text className="text-xs text-text-gray mb-2">
              Suggested: {prediction.category} ({Math.round(prediction.confidence * 100)}%
              {" - "}
              {prediction.source === "ai" ? "AI" : "rules"})
            </Text>
          ) : null}

          <Text className="text-text-dark font-medium mb-2 mt-2">Category</Text>
          {loadingCategories ? (
            <ActivityIndicator />
          ) : categories.length === 0 ? (
            <View className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <Text className="text-text-dark text-sm">
                No categories loaded. Pull to refresh the app, or apply the latest{" "}
                <Text className="font-semibold">database/schema.sql</Text> in Supabase (includes
                default categories). You can also add categories from the Categories tab.
              </Text>
            </View>
          ) : (
            <View className="flex-row flex-wrap gap-3 mb-6">
              {categories.map((cat: Category) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => {
                    setCategoryLocked(true);
                    setSelectedCategory(cat.id);
                  }}
                  className={`flex-row items-center px-4 py-2 rounded-full border ${
                    selectedCategory === cat.id
                      ? "bg-primary border-primary"
                      : "bg-white border-gray-200"
                  }`}
                >
                  <View className="mr-2">
                    <CategoryIcon
                      iconName={cat.icon}
                      size={16}
                      color={selectedCategory === cat.id ? "#fff" : cat.color}
                    />
                  </View>
                  <Text
                    className={
                      selectedCategory === cat.id
                        ? "text-white"
                        : "text-text-dark"
                    }
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Button
            title="Save Transaction"
            onPress={handleSubmit}
            loading={submitting}
            disabled={submitting}
            className="mt-4"
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
