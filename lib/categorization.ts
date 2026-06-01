import { supabase } from "./supabase";

/**
 * Rule-based categorization engine with confidence + rationale.
 */

const KEYWORD_MAP: Record<string, string[]> = {
  Food: [
    "food",
    "restaurant",
    "cafe",
    "coffee",
    "lunch",
    "dinner",
    "breakfast",
    "grocery",
    "groceries",
    "supermarket",
    "pizza",
    "burger",
    "uber eats",
    "bolt food",
  ],
  Transport: [
    "transport",
    "fuel",
    "gas",
    "uber",
    "bolt",
    "taxi",
    "bus",
    "train",
    "metro",
    "parking",
  ],
  Entertainment: [
    "entertainment",
    "movie",
    "cinema",
    "netflix",
    "spotify",
    "game",
    "gaming",
    "steam",
    "concert",
    "bar",
    "club",
  ],
  Utilities: [
    "utility",
    "utilities",
    "water",
    "electricity",
    "electric",
    "gas bill",
    "internet",
    "wifi",
    "phone bill",
    "mobile",
    "recharge",
  ],
  Shopping: [
    "shopping",
    "amazon",
    "aliexpress",
    "mall",
    "clothes",
    "shoes",
    "electronics",
    "gift",
    "gifts",
  ],
  Health: [
    "health",
    "med",
    "medicine",
    "pharmacy",
    "hospital",
    "clinic",
    "dentist",
    "gym",
    "fitness",
  ],
  Salary: ["salary", "payroll", "dividend", "interest", "bonus"],
};

export interface CategoryPrediction {
  category: string | null;
  confidence: number;
  reason: string;
  matchedKeywords: string[];
  usedFallback: boolean;
  source?: "rule" | "ai" | "fallback";
}

export interface CategoryCandidate {
  id: string;
  name: string;
  type?: string;
}

/**
 * Returns a category prediction with confidence and rationale.
 */
export function predictCategoryWithConfidence(
  description: string,
): CategoryPrediction {
  if (!description?.trim()) {
    return {
      category: null,
      confidence: 0,
      reason: "Empty description",
      matchedKeywords: [],
      usedFallback: true,
      source: "fallback",
    };
  }

  const lowerDesc = description.toLowerCase();
  let bestCategory: string | null = null;
  let bestMatches: string[] = [];

  for (const [category, keywords] of Object.entries(KEYWORD_MAP)) {
    const matches = keywords.filter((keyword) =>
      lowerDesc.includes(keyword.toLowerCase()),
    );

    if (matches.length > bestMatches.length) {
      bestCategory = category;
      bestMatches = matches;
    }
  }

  if (!bestCategory) {
    return {
      category: null,
      confidence: 0.1,
      reason: "No keyword match",
      matchedKeywords: [],
      usedFallback: true,
      source: "fallback",
    };
  }

  const confidence = Math.min(0.35 + bestMatches.length * 0.2, 0.95);
  return {
    category: bestCategory,
    confidence,
    reason: `Matched ${bestMatches.length} keyword(s)`,
    matchedKeywords: bestMatches,
    usedFallback: false,
    source: "rule",
  };
}

/**
 * Backwards-compatible helper.
 */
export function predictCategory(description: string): string | null {
  return predictCategoryWithConfidence(description).category;
}

export async function predictCategorySmart(
  description: string,
  categories: CategoryCandidate[],
): Promise<CategoryPrediction> {
  const localPrediction = predictCategoryWithConfidence(description);
  if (localPrediction.confidence >= 0.55 || categories.length === 0) {
    return localPrediction;
  }

  try {
    const { data, error } = await supabase.functions.invoke(
      "categorize-transaction",
      {
        body: {
          description,
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            type: c.type,
          })),
        },
      },
    );

    if (error || !data?.category) {
      return localPrediction;
    }

    const match = categories.find(
      (c) => c.name.toLowerCase() === String(data.category).toLowerCase(),
    );

    if (!match) {
      return localPrediction;
    }

    return {
      category: match.name,
      confidence: Number(data.confidence ?? 0.65),
      reason: String(data.reason ?? "AI suggestion"),
      matchedKeywords: Array.isArray(data.matchedKeywords)
        ? data.matchedKeywords
        : [],
      usedFallback: false,
      source: "ai",
    };
  } catch {
    return localPrediction;
  }
}

export async function logCategorizationFeedback(input: {
  description: string;
  predictedCategoryName: string | null;
  predictedCategoryId: string | null;
  selectedCategoryName: string;
  selectedCategoryId: string;
  source: "rule" | "ai" | "fallback";
  confidence: number;
  reason: string;
  matchedKeywords: string[];
}) {
  try {
    await supabase.from("categorization_feedback").insert({
      description: input.description,
      predicted_category_name: input.predictedCategoryName,
      predicted_category_id: input.predictedCategoryId,
      selected_category_name: input.selectedCategoryName,
      selected_category_id: input.selectedCategoryId,
      prediction_source: input.source,
      confidence: input.confidence,
      reason: input.reason,
      matched_keywords: input.matchedKeywords,
      was_corrected:
        input.predictedCategoryId !== null &&
        input.predictedCategoryId !== input.selectedCategoryId,
    });
  } catch {
    // Best effort logging only.
  }
}
