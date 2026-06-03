import { Category } from "@/lib/TransactionService";
import { useUserData } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import * as React from "react";

interface CategoryContextType {
  categories: Category[];
  loading: boolean;
  getCategoryById: (id: string) => Category | undefined;
  addCategory: (category: Omit<Category, "id">) => Promise<void>;
  updateCategory: (id: string, category: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
}

const CategoryContext = React.createContext<CategoryContextType | undefined>(
  undefined,
);

export const CategoryProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const user = useUserData();
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);
  const attemptedEnsureRef = React.useRef(false);

  React.useEffect(() => {
    attemptedEnsureRef.current = false;
  }, [user?.id]);

  const mapCategoryRows = React.useCallback((rows: unknown[] | null): Category[] => {
    return (rows ?? []).map((row: any) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      type: row.type,
      budget: row.budget ?? undefined,
      isCustom: row.isCustom ?? row.is_custom ?? true,
    }));
  }, []);

  const fetchCategories = React.useCallback(async () => {
    if (!user) {
      setCategories([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch categories:", error);
      setCategories([]);
      setLoading(false);
      return;
    }

    let mapped = mapCategoryRows(data ?? []);

    if (mapped.length === 0 && !attemptedEnsureRef.current) {
      attemptedEnsureRef.current = true;
      const { error: rpcError } = await supabase.rpc("ensure_default_categories");
      if (rpcError) {
        console.warn("ensure_default_categories failed:", rpcError.message);
      } else {
        const { data: data2, error: err2 } = await supabase
          .from("categories")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        if (!err2) {
          mapped = mapCategoryRows(data2 ?? []);
        }
      }
    }

    setCategories(mapped);
    setLoading(false);
  }, [user, mapCategoryRows]);

  React.useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  React.useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`categories-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "categories",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchCategories();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchCategories]);

  const getCategoryById = (id: string) => {
    return categories.find((c: Category) => c.id === id);
  };

  const addCategory = async (category: Omit<Category, "id">) => {
    if (!user) return;
    const payload: any = {
      user_id: user.id,
      name: category.name,
      icon: category.icon,
      color: category.color,
      type: category.type,
    };
    if (category.budget !== undefined) payload.budget = category.budget;
    // Database column is `is_custom` (snake_case)
    if ((category as any).isCustom !== undefined) payload.is_custom = (category as any).isCustom;
    console.debug("addCategory payload:", payload);

    // Insert and return the created row when possible so we can update local state immediately
    const { data: insertedRow, error } = await supabase
      .from("categories")
      .insert(payload)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("addCategory insert error:", error);
      throw error;
    }

    console.debug("addCategory insertedRow:", insertedRow);

    if (insertedRow) {
      try {
        const mapped = mapCategoryRows([insertedRow]);
        setCategories((prev) => [mapped[0], ...prev]);
        return;
      } catch (e) {
        console.warn("Failed to map/insert new category locally:", e);
      }
    }

    // Fallback: refresh from server
    try {
      await fetchCategories();
    } catch (e) {
      console.warn("Failed to refresh categories after insert:", e);
    }
  };

  const updateCategory = async (id: string, category: Partial<Category>) => {
    const { error } = await supabase
      .from("categories")
      .update(category)
      .eq("id", id)
      .eq("user_id", user?.id ?? "");
    if (error) throw error;
  };

  const deleteCategory = async (id: string) => {
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", user?.id ?? "");
    if (error) throw error;
  };

  return (
    <CategoryContext.Provider
      value={{
        categories,
        loading,
        getCategoryById,
        addCategory,
        updateCategory,
        deleteCategory,
      }}
    >
      {children}
    </CategoryContext.Provider>
  );
};

export const useCategory = () => {
  const context = React.useContext(CategoryContext);
  if (!context) {
    throw new Error("useCategory must be used within CategoryProvider");
  }
  return context;
};
export type { Category };
