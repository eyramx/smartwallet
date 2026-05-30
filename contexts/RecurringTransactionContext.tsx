import { useUserData } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import * as React from "react";

export interface RecurringTransaction {
  id: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  start_date: string;
  end_date?: string | null;
  is_active: boolean;
  last_processed?: string | null;
  category_id?: string;
  category?: {
    id: string;
    name: string;
    icon: string;
    color: string;
    type: "income" | "expense";
  };
}

interface RecurringTransactionContextType {
  recurringTransactions: RecurringTransaction[];
  loading: boolean;
  addRecurringTransaction: (
    transaction: Omit<
      RecurringTransaction,
      "id" | "last_processed" | "category"
    > & { category_id: string },
  ) => Promise<void>;
  updateRecurringTransaction: (
    id: string,
    updates: Partial<RecurringTransaction>,
  ) => Promise<void>;
  deleteRecurringTransaction: (id: string) => Promise<void>;
  toggleRecurringTransaction: (id: string) => Promise<void>;
}

const RecurringTransactionContext = React.createContext<
  RecurringTransactionContextType | undefined
>(undefined);

export const RecurringTransactionProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const user = useUserData();
  const [recurringTransactions, setRecurringTransactions] = React.useState<
    RecurringTransaction[]
  >([]);
  const [loading, setLoading] = React.useState(true);

  const fetchRecurringTransactions = React.useCallback(async () => {
    if (!user) {
      setRecurringTransactions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("recurring_transactions")
      .select(
        "id, description, amount, type, frequency, start_date, end_date, is_active, last_processed, category_id, category:categories(id, name, icon, color, type)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch recurring transactions:", error);
      setLoading(false);
      return;
    }

    const mapped: RecurringTransaction[] = (data ?? []).map((row: any) => ({
      id: row.id,
      description: row.description,
      amount: Number(row.amount),
      type: row.type,
      frequency: row.frequency,
      start_date: row.start_date,
      end_date: row.end_date,
      is_active: row.is_active,
      last_processed: row.last_processed,
      category_id: row.category_id,
      category: row.category ?? undefined,
    }));

    setRecurringTransactions(mapped);
    setLoading(false);
  }, [user]);

  React.useEffect(() => {
    fetchRecurringTransactions();
  }, [fetchRecurringTransactions]);

  React.useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`recurring-transactions-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "recurring_transactions",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchRecurringTransactions();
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
          fetchRecurringTransactions();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchRecurringTransactions]);

  const addRecurringTransaction = async (
    transaction: Omit<
      RecurringTransaction,
      "id" | "last_processed" | "category"
    > & { category_id: string },
  ) => {
    if (!user) return;
    const { error } = await supabase.from("recurring_transactions").insert({
      description: transaction.description,
      amount: transaction.amount,
      category_id: transaction.category_id,
      type: transaction.type,
      frequency: transaction.frequency,
      start_date: transaction.start_date,
      end_date: transaction.end_date ?? null,
      is_active: transaction.is_active ?? true,
      user_id: user.id,
    });
    if (error) throw error;
  };

  const updateRecurringTransaction = async (
    id: string,
    updates: Partial<RecurringTransaction>,
  ) => {
    const { category, ...updatePayload } = updates;
    const { error } = await supabase
      .from("recurring_transactions")
      .update(updatePayload)
      .eq("id", id)
      .eq("user_id", user?.id ?? "");
    if (error) throw error;
  };

  const deleteRecurringTransaction = async (id: string) => {
    const { error } = await supabase
      .from("recurring_transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", user?.id ?? "");
    if (error) throw error;
  };

  const toggleRecurringTransaction = async (id: string) => {
    const transaction = recurringTransactions.find(
      (t: RecurringTransaction) => t.id === id,
    );
    if (transaction) {
      await updateRecurringTransaction(id, {
        is_active: !transaction.is_active,
      });
    }
  };

  return (
    <RecurringTransactionContext.Provider
      value={{
        recurringTransactions,
        loading,
        addRecurringTransaction,
        updateRecurringTransaction,
        deleteRecurringTransaction,
        toggleRecurringTransaction,
      }}
    >
      {children}
    </RecurringTransactionContext.Provider>
  );
};

export const useRecurringTransaction = () => {
  const context = React.useContext(RecurringTransactionContext);
  if (!context) {
    throw new Error(
      "useRecurringTransaction must be used within RecurringTransactionProvider",
    );
  }
  return context;
};
