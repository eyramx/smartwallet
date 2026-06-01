import { useUserData } from "@/lib/auth";
import type { RuleMatchMode } from "@/lib/applyCategoryRules";
import { supabase } from "@/lib/supabase";
import * as React from "react";

export interface CategoryRule {
  id: string;
  match_text: string;
  match_mode: RuleMatchMode;
  category_id: string;
  priority: number;
  is_active: boolean;
}

interface CategoryRuleContextType {
  rules: CategoryRule[];
  loading: boolean;
  refreshRules: () => Promise<void>;
  addRule: (input: {
    match_text: string;
    match_mode: RuleMatchMode;
    category_id: string;
    priority?: number;
  }) => Promise<void>;
  updateRule: (
    id: string,
    patch: Partial<
      Pick<
        CategoryRule,
        "match_text" | "match_mode" | "category_id" | "priority" | "is_active"
      >
    >,
  ) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
}

const CategoryRuleContext = React.createContext<
  CategoryRuleContextType | undefined
>(undefined);

export function CategoryRuleProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = useUserData();
  const [rules, setRules] = React.useState<CategoryRule[]>([]);
  const [loading, setLoading] = React.useState(true);

  const refreshRules = React.useCallback(async () => {
    if (!user) {
      setRules([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("category_rules")
      .select("id, match_text, match_mode, category_id, priority, is_active")
      .eq("user_id", user.id)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("category_rules fetch:", error);
      setRules([]);
    } else {
      setRules((data ?? []) as CategoryRule[]);
    }
    setLoading(false);
  }, [user]);

  React.useEffect(() => {
    refreshRules();
  }, [refreshRules]);

  React.useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`category-rules-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "category_rules",
          filter: `user_id=eq.${user.id}`,
        },
        () => refreshRules(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, refreshRules]);

  const addRule = React.useCallback(
    async (input: {
      match_text: string;
      match_mode: RuleMatchMode;
      category_id: string;
      priority?: number;
    }) => {
      if (!user) return;
      const { error } = await supabase.from("category_rules").insert({
        user_id: user.id,
        match_text: input.match_text.trim(),
        match_mode: input.match_mode,
        category_id: input.category_id,
        priority: input.priority ?? 0,
        is_active: true,
      });
      if (error) throw error;
      await refreshRules();
    },
    [user, refreshRules],
  );

  const updateRule = React.useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          CategoryRule,
          "match_text" | "match_mode" | "category_id" | "priority" | "is_active"
        >
      >,
    ) => {
      if (!user) return;
      const { error } = await supabase
        .from("category_rules")
        .update(patch)
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
      await refreshRules();
    },
    [user, refreshRules],
  );

  const deleteRule = React.useCallback(
    async (id: string) => {
      if (!user) return;
      const { error } = await supabase
        .from("category_rules")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
      await refreshRules();
    },
    [user, refreshRules],
  );

  return (
    <CategoryRuleContext.Provider
      value={{
        rules,
        loading,
        refreshRules,
        addRule,
        updateRule,
        deleteRule,
      }}
    >
      {children}
    </CategoryRuleContext.Provider>
  );
}

export function useCategoryRules() {
  const ctx = React.useContext(CategoryRuleContext);
  if (!ctx) {
    throw new Error("useCategoryRules requires CategoryRuleProvider");
  }
  return ctx;
}
