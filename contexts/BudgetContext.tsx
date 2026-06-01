import { startOfBudgetPeriod } from "@/lib/budgetPeriod";
import { useUserData } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import React, { createContext, useContext, useMemo } from "react";
import { useTransaction } from "./TransactionContext";
import { transactionMatchesWalletFilter, useWallet } from "./WalletContext";

export interface Budget {
  id: string;
  category_id: string;
  category?: {
    name: string;
    icon: string;
    color: string;
  };
  amount: number;
  spent: number;
  period: "monthly" | "weekly";
  alertThreshold: number;
}

interface BudgetContextType {
  budgets: Budget[];
  loading: boolean;
  addBudget: (budget: Omit<Budget, "id" | "spent">) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  getBudgetByCategory: (categoryId: string) => Budget | undefined;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

export const BudgetProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const user = useUserData();
  const { transactions } = useTransaction();
  const { selectedWalletId } = useWallet();
  const [budgetsRaw, setBudgetsRaw] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchBudgets = React.useCallback(async () => {
    if (!user) {
      setBudgetsRaw([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("budgets")
      .select("id, category_id, amount, period, alert_threshold, category:categories(name, icon, color)")
      .eq("user_id", user.id);

    if (error) {
      console.error("Failed to fetch budgets:", error);
      setLoading(false);
      return;
    }

    setBudgetsRaw(data ?? []);
    setLoading(false);
  }, [user]);

  React.useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  React.useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`budgets-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "budgets",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchBudgets();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "categories",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchBudgets();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchBudgets]);

  const periodStart = (period: "weekly" | "monthly") =>
    startOfBudgetPeriod(period);

  // Calculate "spent" for each budget dynamically from transactions
  const budgets: Budget[] = useMemo(() => {
    if (!budgetsRaw) return [];

    return budgetsRaw.map(
      (b: {
        id: string;
        category_id: string;
        amount: string;
        period: string;
        alert_threshold: string;
        category: any;
      }) => {
        const amount = parseFloat(b.amount);
        const period = b.period as "monthly" | "weekly";
        const start = periodStart(period);

        const spent = transactions
          .filter((t) =>
            transactionMatchesWalletFilter(t.walletId, selectedWalletId),
          )
          .filter(
            (t) =>
              t.category.id === b.category_id && t.category.type === "expense",
          )
          .filter((t) => new Date(t.date) >= start)
          .reduce((sum, t) => sum + t.amount, 0);

        return {
          id: b.id,
          category_id: b.category_id,
          category: b.category,
          amount,
          period,
          alertThreshold: parseFloat(b.alert_threshold),
          spent,
        };
      },
    );
  }, [budgetsRaw, transactions, selectedWalletId]);

  const addBudget = async (budget: Omit<Budget, "id" | "spent">) => {
    if (!user) return;
    const { error } = await supabase.from("budgets").insert({
      category_id: budget.category_id,
      amount: budget.amount,
      period: budget.period,
      alert_threshold: budget.alertThreshold,
      user_id: user.id,
    });
    if (error) throw error;
  };

  const deleteBudget = async (id: string) => {
    const { error } = await supabase
      .from("budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", user?.id ?? "");
    if (error) throw error;
  };

  const getBudgetByCategory = (categoryId: string) => {
    return budgets.find((b) => b.category_id === categoryId);
  };

  return (
    <BudgetContext.Provider
      value={{
        budgets,
        loading,
        addBudget,
        deleteBudget,
        getBudgetByCategory,
      }}
    >
      {children}
    </BudgetContext.Provider>
  );
};

export const useBudget = () => {
  const context = useContext(BudgetContext);
  if (!context) {
    throw new Error("useBudget must be used within BudgetProvider");
  }
  return context;
};
