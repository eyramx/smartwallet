import AsyncStorage from "@react-native-async-storage/async-storage";
import * as React from "react";

import { useBudget } from "./BudgetContext";
import { useCategory } from "./CategoryContext";
import { useGoal } from "./GoalContext";
import { usePreferences } from "./PreferencesContext";
import { useRecurringTransaction } from "./RecurringTransactionContext";
import { useTransaction } from "./TransactionContext";
import { useUserData } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export interface AIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface AIAssistantContextType {
  messages: AIMessage[];
  isSending: boolean;
  isMiniChatOpen: boolean;
  setMiniChatOpen: (open: boolean) => void;
  sendMessage: (text: string) => Promise<void>;
  clearMessages: () => Promise<void>;
}

const AIAssistantContext = React.createContext<AIAssistantContextType | undefined>(
  undefined,
);

const buildStorageKey = (userId?: string | null) =>
  `aiAssistantMessages:${userId ?? "guest"}`;

type AssistantFnPayload = {
  reply?: string;
  error?: string;
  detail?: string;
};

/** Supabase leaves `data` empty on non-2xx; JSON body is on FunctionsHttpError.context (Response). */
function payloadIndicatesInvalidLlmApiKey(payload: AssistantFnPayload | null): boolean {
  if (!payload) return false;
  const blob = `${payload.detail ?? ""}${payload.error ?? ""}`;
  return (
    blob.includes("API_KEY_INVALID") ||
    blob.includes("API key not valid") ||
    blob.includes('"reason":"API_KEY_INVALID"') ||
    blob.includes("invalid_api_key") ||
    blob.includes("Invalid API Key") ||
    blob.includes("Incorrect API key")
  );
}

/** HTTP 429 / quota — Groq or other LLM providers */
function payloadIndicatesRateLimitOrQuota(payload: AssistantFnPayload | null): boolean {
  if (!payload) return false;
  const blob = `${payload.detail ?? ""}${payload.error ?? ""}`;
  return (
    blob.includes('"code": 429') ||
    blob.includes('"code":429') ||
    blob.includes("RESOURCE_EXHAUSTED") ||
    blob.includes("exceeded your current quota") ||
    blob.includes("rate_limit_exceeded") ||
    (/\b429\b/.test(blob) && blob.toLowerCase().includes("limit"))
  );
}

async function parseFinanceAssistantPayload(
  data: AssistantFnPayload | null | undefined,
  error: unknown,
): Promise<AssistantFnPayload | null> {
  if (data?.reply != null && String(data.reply).trim() !== "") return data;
  if (data?.error) return data;

  const ctx =
    error &&
    typeof error === "object" &&
    error !== null &&
    "context" in error &&
    (error as { context?: unknown }).context instanceof Response
      ? (error as { context: Response }).context
      : null;

  if (!ctx) return data ?? null;

  try {
    return (await ctx.clone().json()) as AssistantFnPayload;
  } catch {
    try {
      const text = await ctx.clone().text();
      return text
        ? { error: "Assistant returned non-JSON error", detail: text.slice(0, 400) }
        : null;
    } catch {
      return data ?? null;
    }
  }
}

export function AIAssistantProvider({ children }: { children: React.ReactNode }) {
  const user = useUserData();
  const { transactions } = useTransaction();
  const { budgets } = useBudget();
  const { categories } = useCategory();
  const { goals } = useGoal();
  const { recurringTransactions } = useRecurringTransaction();
  const { preferences } = usePreferences();

  const [messages, setMessages] = React.useState<AIMessage[]>([]);
  const [isSending, setIsSending] = React.useState(false);
  const [isMiniChatOpen, setMiniChatOpen] = React.useState(false);

  const storageKey = React.useMemo(() => buildStorageKey(user?.id), [user?.id]);

  React.useEffect(() => {
    const load = async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (!raw) {
          setMessages([]);
          return;
        }
        const parsed = JSON.parse(raw) as AIMessage[];
        setMessages(Array.isArray(parsed) ? parsed : []);
      } catch {
        setMessages([]);
      }
    };
    load();
  }, [storageKey]);

  React.useEffect(() => {
    AsyncStorage.setItem(storageKey, JSON.stringify(messages)).catch(() => {
      // Best effort only.
    });
  }, [messages, storageKey]);

  const buildContextPayload = React.useCallback(() => {
    const sym = preferences.currencySymbol;
    const nowMs = Date.now();
    const msDay = 86400000;
    const cutoff30 = nowMs - 30 * msDay;
    const cutoff7 = nowMs - 7 * msDay;

    const txTime = (t: (typeof transactions)[0]) => new Date(t.date as string).getTime();

    const txs30 = transactions.filter((t) => txTime(t) >= cutoff30);
    const txs7 = transactions.filter((t) => txTime(t) >= cutoff7);

    const sumIncome = (txs: typeof transactions) =>
      txs.filter((t) => t.category.type === "income").reduce((s, t) => s + t.amount, 0);
    const sumExpense = (txs: typeof transactions) =>
      txs.filter((t) => t.category.type === "expense").reduce((s, t) => s + t.amount, 0);

    const totalIncome = sumIncome(transactions);
    const totalExpense = sumExpense(transactions);

    const topExpenseCategories = (
      txs: typeof transactions,
      limit: number,
    ) =>
      Object.entries(
        txs
          .filter((t) => t.category.type === "expense")
          .reduce(
            (acc, t) => {
              acc[t.category.name] = (acc[t.category.name] || 0) + t.amount;
              return acc;
            },
            {} as Record<string, number>,
          ),
      )
        .sort(([, a], [, b]) => b - a)
        .slice(0, limit)
        .map(([name, amount]) => ({ name, amount }));

    const topIncomeCategories = (
      txs: typeof transactions,
      limit: number,
    ) =>
      Object.entries(
        txs
          .filter((t) => t.category.type === "income")
          .reduce(
            (acc, t) => {
              acc[t.category.name] = (acc[t.category.name] || 0) + t.amount;
              return acc;
            },
            {} as Record<string, number>,
          ),
      )
        .sort(([, a], [, b]) => b - a)
        .slice(0, limit)
        .map(([name, amount]) => ({ name, amount }));

    const budgetsSummary = {
      count: budgets.length,
      items: budgets.map((b) => {
        const limitAmt = b.amount;
        const spent = b.spent;
        const remaining = Math.max(0, limitAmt - spent);
        const pctUsed =
          limitAmt > 0 ? Math.round((spent / limitAmt) * 1000) / 10 : 0;
        return {
          categoryName: b.category?.name ?? "Unknown",
          period: b.period,
          limitAmount: limitAmt,
          spentSoFar: spent,
          remainingBudget: remaining,
          percentUsed: pctUsed,
          alertWhenPercentReached: b.alertThreshold,
        };
      }),
    };

    const goalsSummary = goals.map((g) => {
      const target = g.targetAmount;
      const cur = g.currentAmount;
      const pct =
        target > 0 ? Math.round((cur / target) * 1000) / 10 : 0;
      return {
        name: g.name,
        targetAmount: target,
        currentAmount: cur,
        remainingToSave: Math.max(0, target - cur),
        progressPercent: pct,
        deadline:
          g.deadline != null
            ? new Date(g.deadline).toISOString().slice(0, 10)
            : null,
        categoryTag: g.category ?? null,
      };
    });

    const recurringActive = recurringTransactions
      .filter((r) => r.is_active)
      .map((r) => ({
        description: r.description,
        amount: r.amount,
        type: r.type,
        frequency: r.frequency,
        category: r.category?.name ?? null,
      }));

    const fmtTx = (t: (typeof transactions)[0]) => ({
      description: t.description,
      amount: t.amount,
      type: t.category.type,
      category: t.category.name,
      date:
        typeof t.date === "string"
          ? t.date
          : new Date(t.date as Date).toISOString(),
    });

    const txsByNewest = [...transactions].sort((a, b) => txTime(b) - txTime(a));

    const expenseTx30 = txs30.filter((t) => t.category.type === "expense");
    const incomeTx30 = txs30.filter((t) => t.category.type === "income");
    const avg = (sum: number, n: number) => (n > 0 ? Math.round((sum / n) * 100) / 100 : 0);

    const largestExpenses30 = [...expenseTx30]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10)
      .map(fmtTx);
    const largestIncome30 = [...incomeTx30]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8)
      .map(fmtTx);

    let oldestDate: string | null = null;
    let newestDate: string | null = null;
    if (transactions.length > 0) {
      let minT = txTime(transactions[0]);
      let maxT = minT;
      for (const t of transactions) {
        const x = txTime(t);
        if (x < minT) minT = x;
        if (x > maxT) maxT = x;
      }
      oldestDate = new Date(minT).toISOString().slice(0, 10);
      newestDate = new Date(maxT).toISOString().slice(0, 10);
    }

    return {
      schemaVersion: 2,
      generatedAt: new Date().toISOString(),
      currencyCode: preferences.currency,
      currencySymbol: sym,
      user: {
        displayName: user?.displayName ?? null,
      },
      scopeNote:
        "Numbers are ONLY from what you logged in FinWise (transactions, budgets, goals, recurring rules). This is not a live bank balance.",

      totalsLifetime: {
        income: totalIncome,
        expense: totalExpense,
        netIncomeMinusExpense: totalIncome - totalExpense,
      },
      totalsLast30Days: {
        income: sumIncome(txs30),
        expense: sumExpense(txs30),
        net: sumIncome(txs30) - sumExpense(txs30),
      },
      totalsLast7Days: {
        income: sumIncome(txs7),
        expense: sumExpense(txs7),
        net: sumIncome(txs7) - sumExpense(txs7),
      },

      transactionCount: transactions.length,
      transactionsSummary: {
        totalLoggedCount: transactions.length,
        countInLast7Days: txs7.length,
        countInLast30Days: txs30.length,
        oldestLoggedTransactionDate: oldestDate,
        newestLoggedTransactionDate: newestDate,
        averageExpenseLast30Days: avg(
          expenseTx30.reduce((s, t) => s + t.amount, 0),
          expenseTx30.length,
        ),
        averageIncomeLast30Days: avg(
          incomeTx30.reduce((s, t) => s + t.amount, 0),
          incomeTx30.length,
        ),
        largestExpensesLast30Days: largestExpenses30,
        largestIncomeLast30Days: largestIncome30,
      },

      recentTransactionsGlobalNewestFirst: txsByNewest.slice(0, 40).map(fmtTx),

      transactionsLoggedInLast30DaysNewestFirst: txs30.slice(0, 45).map(fmtTx),

      budgetsSummary,
      goalsSummary,
      recurringActive,

      topExpenseCategoriesLifetime: topExpenseCategories(transactions, 8),
      topExpenseCategoriesLast30Days: topExpenseCategories(txs30, 8),
      topIncomeCategoriesLast30Days: topIncomeCategories(txs30, 6),

      categoriesCatalog: categories.map((c) => ({
        name: c.name,
        type: c.type,
      })),
    };
  }, [
    transactions,
    budgets,
    goals,
    categories,
    recurringTransactions,
    preferences.currencySymbol,
    preferences.currency,
    user?.displayName,
  ]);

  const sendMessage = React.useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || isSending) return;

      const userMessage: AIMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsSending(true);

      try {
        const { data, error } = await supabase.functions.invoke<AssistantFnPayload>(
          "finance-assistant",
          {
            body: {
              message: content,
              context: buildContextPayload(),
              history: messages.slice(-8).map((m) => ({
                role: m.role,
                content: m.content,
              })),
            },
          },
        );

        const payload = await parseFinanceAssistantPayload(data ?? null, error);

        const reply = payload?.reply != null ? String(payload.reply).trim() : "";

        let assistantText: string;
        if (reply) {
          assistantText = reply;
        } else if (
          payload?.error === "GROQ_API_KEY is not configured" ||
          payload?.error?.includes("GROQ_API_KEY")
        ) {
          assistantText =
            "The assistant isn’t configured on the server yet. In Supabase → Edge Functions → Secrets, set GROQ_API_KEY and redeploy finance-assistant (see supabase/functions/README.md).";
        } else if (payloadIndicatesInvalidLlmApiKey(payload)) {
          assistantText =
            "The AI provider rejected the API key. Set GROQ_API_KEY in Supabase Edge Function secrets to a valid key from https://console.groq.com/keys (do not use your Supabase anon key).";
        } else if (payloadIndicatesRateLimitOrQuota(payload)) {
          assistantText =
            "The AI provider rate limit or quota was reached. Wait a few minutes, send fewer requests, or check limits on your Groq dashboard: https://console.groq.com/docs/rate-limits";
        } else if (payload?.error) {
          assistantText =
            `Assistant error: ${payload.error}. ${__DEV__ && payload.detail ? `(detail: ${String(payload.detail).slice(0, 280)})` : ""}`.trim();
        } else if (error?.message?.includes("Failed to fetch")) {
          assistantText =
            "Could not reach Supabase (network). Check your connection and that EXPO_PUBLIC_SUPABASE_URL is correct.";
          if (__DEV__) {
            console.warn("[AIAssistant] invoke:", error.message, payload);
          }
        } else if (
          error?.message?.includes("Edge Function") ||
          error?.message?.includes("non-2xx")
        ) {
          assistantText =
            "The assistant returned an error from the server. In Supabase: Edge Functions → finance-assistant → Logs.";
          if (__DEV__) {
            console.warn("[AIAssistant] invoke error:", error.message, payload);
          }
        } else {
          assistantText =
            "I could not answer that right now. Please try again." +
            (__DEV__ && error?.message ? ` (${error.message})` : "");
          if (__DEV__ && (error || payload)) {
            console.warn("[AIAssistant] invoke:", { error, payload });
          }
        }

        const assistantMessage: AIMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: assistantText,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch {
        const assistantMessage: AIMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: "I hit a temporary issue. Please try again.",
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } finally {
        setIsSending(false);
      }
    },
    [buildContextPayload, isSending, messages],
  );

  const clearMessages = React.useCallback(async () => {
    setMessages([]);
    try {
      await AsyncStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }, [storageKey]);

  return (
    <AIAssistantContext.Provider
      value={{
        messages,
        isSending,
        isMiniChatOpen,
        setMiniChatOpen,
        sendMessage,
        clearMessages,
      }}
    >
      {children}
    </AIAssistantContext.Provider>
  );
}

export function useAIAssistant() {
  const ctx = React.useContext(AIAssistantContext);
  if (!ctx) {
    throw new Error("useAIAssistant must be used within AIAssistantProvider");
  }
  return ctx;
}
