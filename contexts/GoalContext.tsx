import { useUserData } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import React, { createContext, useContext, useMemo } from "react";

export interface FinancialGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: Date | null;
  category: string;
  color: string;
  icon: string;
}

interface GoalContextType {
  goals: FinancialGoal[];
  loading: boolean;
  addGoal: (goal: Omit<FinancialGoal, "id" | "currentAmount">) => Promise<void>;
  contributeToGoal: (id: string, amount: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
}

const GoalContext = createContext<GoalContextType | undefined>(undefined);

export const GoalProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const user = useUserData();
  const [goalsRaw, setGoalsRaw] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchGoals = React.useCallback(async () => {
    if (!user) {
      setGoalsRaw([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("financial_goals")
      .select("id, name, target_amount, current_amount, deadline, category, color, icon")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch goals:", error);
      setLoading(false);
      return;
    }

    setGoalsRaw(data ?? []);
    setLoading(false);
  }, [user]);

  React.useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  React.useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`financial-goals-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "financial_goals",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchGoals();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchGoals]);

  const goals: FinancialGoal[] = useMemo(() => {
    if (!goalsRaw) return [];
    return goalsRaw.map(
      (g: {
        id: string;
        name: string;
        target_amount: string;
        current_amount: string;
        deadline: string;
        category: string;
        color: string;
        icon: string;
      }) => ({
        id: g.id,
        name: g.name,
        targetAmount: parseFloat(g.target_amount),
        currentAmount: parseFloat(g.current_amount),
        deadline: g.deadline ? new Date(g.deadline) : null,
        category: g.category,
        color: g.color,
        icon: g.icon,
      }),
    );
  }, [goalsRaw]);

  const addGoal = async (goal: Omit<FinancialGoal, "id" | "currentAmount">) => {
    if (!user) return;
    const { error } = await supabase.from("financial_goals").insert({
      name: goal.name,
      target_amount: goal.targetAmount,
      deadline: goal.deadline?.toISOString() ?? null,
      category: goal.category,
      color: goal.color,
      icon: goal.icon,
      user_id: user.id,
    });
    if (error) throw error;
  };

  const contributeToGoal = async (id: string, amount: number) => {
    const goal = goals.find((g) => g.id === id);
    if (!goal) return;

    const { error } = await supabase
      .from("financial_goals")
      .update({ current_amount: goal.currentAmount + amount })
      .eq("id", id)
      .eq("user_id", user?.id ?? "");
    if (error) throw error;
  };

  const deleteGoal = async (id: string) => {
    const { error } = await supabase
      .from("financial_goals")
      .delete()
      .eq("id", id)
      .eq("user_id", user?.id ?? "");
    if (error) throw error;
  };

  return (
    <GoalContext.Provider
      value={{
        goals,
        loading,
        addGoal,
        contributeToGoal,
        deleteGoal,
      }}
    >
      {children}
    </GoalContext.Provider>
  );
};

export const useGoal = () => {
  const context = useContext(GoalContext);
  if (!context) {
    throw new Error("useGoal must be used within GoalProvider");
  }
  return context;
};
