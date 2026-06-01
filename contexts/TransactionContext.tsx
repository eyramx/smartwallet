import { useUserId } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Category, Transaction } from "@/lib/TransactionService";
import * as React from "react";
import { useWallet } from "./WalletContext";

interface TransactionContextType {
  transactions: Transaction[];
  loading: boolean;
  error: any;
  getTransactionsByCategory: (categoryId: string) => Transaction[];
  addTransaction: (transaction: {
    amount: number;
    description: string;
    date: Date;
    category_id: string;
    wallet_id?: string;
  }) => Promise<void>;
  addTransactionsBulk: (
    rows: {
      amount: number;
      description: string;
      date: Date;
      category_id: string;
      wallet_id?: string;
    }[],
  ) => Promise<{ inserted: number; errors: string[] }>;
  deleteTransaction: (id: string) => Promise<void>;
  reassignTransactionsWallet: (
    fromWalletId: string,
    toWalletId: string,
  ) => Promise<number>;
  filterTransactions: (filters: TransactionFilters) => Transaction[];
  searchTransactions: (query: string) => Transaction[];
}

export interface TransactionFilters {
  category?: string;
  type?: "income" | "expense";
  startDate?: Date;
  endDate?: Date;
  sortBy?: "date" | "amount";
  sortOrder?: "asc" | "desc";
}

const TransactionContext = React.createContext<
  TransactionContextType | undefined
>(undefined);

export const TransactionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const userId = useUserId();
  const { defaultWalletId } = useWallet();
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);

  const mapCategory = (category: Partial<Category> | null): Category => ({
    id: category?.id ?? "",
    name: category?.name ?? "Uncategorized",
    icon: category?.icon ?? "Circle",
    color: category?.color ?? "#9CA3AF",
    type: (category?.type as "income" | "expense") ?? "expense",
    budget: category?.budget,
    isCustom: category?.isCustom ?? true,
  });

  const fetchTransactions = React.useCallback(async () => {
    if (!userId) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("transactions")
      .select(
        "id, amount, description, date, wallet_id, wallet:wallets(id, name, color), category:categories(id, name, icon, color, type)",
      )
      .eq("user_id", userId)
      .order("date", { ascending: false });

    if (queryError) {
      setError(queryError);
      setLoading(false);
      return;
    }

    const mapped: Transaction[] = (data ?? []).map((row: any) => ({
      id: row.id,
      amount: Number(row.amount),
      description: row.description,
      date: row.date,
      walletId: row.wallet_id as string,
      wallet: row.wallet
        ? {
            id: row.wallet.id,
            name: row.wallet.name,
            color: row.wallet.color ?? "#02C38E",
          }
        : undefined,
      category: mapCategory(row.category),
    }));

    setTransactions(mapped);
    setError(null);
    setLoading(false);
  }, [userId]);

  React.useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  React.useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`transactions-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transactions",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchTransactions();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "categories",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchTransactions();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wallets",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchTransactions();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchTransactions]);

  const addTransaction = React.useCallback(
    async (transaction: {
      amount: number;
      description: string;
      date: Date;
      category_id: string;
      wallet_id?: string;
    }) => {
      if (!userId) return;

      const walletId = transaction.wallet_id ?? defaultWalletId;
      if (!walletId) {
        console.error("No default wallet");
        throw new Error("Create a wallet before adding transactions.");
      }

      const { error: insertError } = await supabase.from("transactions").insert({
        amount: transaction.amount,
        description: transaction.description,
        date: transaction.date.toISOString(),
        category_id: transaction.category_id,
        wallet_id: walletId,
        user_id: userId,
      });

      if (insertError) {
        console.error("Failed to add transaction:", insertError);
        throw insertError;
      }
    },
    [userId, defaultWalletId],
  );

  const addTransactionsBulk = React.useCallback(
    async (
      rows: {
        amount: number;
        description: string;
        date: Date;
        category_id: string;
        wallet_id?: string;
      }[],
    ) => {
      if (!userId || rows.length === 0) {
        return { inserted: 0, errors: [] as string[] };
      }

      const walletId = rows[0].wallet_id ?? defaultWalletId;
      if (!walletId) {
        return { inserted: 0, errors: ["No wallet selected for import."] };
      }

      const payload = rows.map((r) => ({
        amount: r.amount,
        description: r.description,
        date: r.date.toISOString(),
        category_id: r.category_id,
        wallet_id: r.wallet_id ?? walletId,
        user_id: userId,
      }));

      const { error } = await supabase.from("transactions").insert(payload);

      if (error) {
        return { inserted: 0, errors: [error.message ?? "Bulk insert failed"] };
      }

      await fetchTransactions();
      return { inserted: rows.length, errors: [] };
    },
    [userId, defaultWalletId, fetchTransactions],
  );

  const deleteTransaction = async (id: string) => {
    if (!userId) return;
    const { error: deleteError } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (deleteError) {
      console.error("Failed to delete transaction:", deleteError);
      throw deleteError;
    }
    await fetchTransactions();
  };

  const reassignTransactionsWallet = React.useCallback(
    async (fromWalletId: string, toWalletId: string) => {
      if (!userId || fromWalletId === toWalletId) return 0;
      const { data, error: updErr } = await supabase
        .from("transactions")
        .update({ wallet_id: toWalletId })
        .eq("user_id", userId)
        .eq("wallet_id", fromWalletId)
        .select("id");

      if (updErr) throw updErr;
      await fetchTransactions();
      return data?.length ?? 0;
    },
    [userId, fetchTransactions],
  );

  const filterTransactions = (filters: TransactionFilters): Transaction[] => {
    let filtered = [...transactions];

    if (filters.category) {
      filtered = filtered.filter(
        (t: Transaction) => t.category.name === filters.category,
      );
    }

    if (filters.type) {
      filtered = filtered.filter(
        (t: Transaction) => t.category.type === filters.type,
      );
    }

    if (filters.startDate) {
      filtered = filtered.filter(
        (t: Transaction) => new Date(t.date) >= filters.startDate!,
      );
    }

    if (filters.endDate) {
      filtered = filtered.filter(
        (t: Transaction) => new Date(t.date) <= filters.endDate!,
      );
    }

    if (filters.sortBy) {
      filtered.sort((a: Transaction, b: Transaction) => {
        const aValue =
          filters.sortBy === "date" ? new Date(a.date).getTime() : a.amount;
        const bValue =
          filters.sortBy === "date" ? new Date(b.date).getTime() : b.amount;

        return filters.sortOrder === "asc"
          ? aValue > bValue
            ? 1
            : -1
          : aValue < bValue
            ? 1
            : -1;
      });
    }

    return filtered;
  };

  const searchTransactions = (query: string): Transaction[] => {
    const lowerQuery = query.toLowerCase();
    return transactions.filter(
      (t: Transaction) =>
        t.description.toLowerCase().includes(lowerQuery) ||
        t.category.name.toLowerCase().includes(lowerQuery),
    );
  };

  const getTransactionsByCategory = (categoryId: string): Transaction[] => {
    return transactions.filter(
      (t: Transaction) => t.category.id === categoryId,
    );
  };

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        loading,
        error,
        getTransactionsByCategory,
        addTransaction,
        addTransactionsBulk,
        deleteTransaction,
        reassignTransactionsWallet,
        filterTransactions,
        searchTransactions,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
};

export const useTransaction = () => {
  const context = React.useContext(TransactionContext);
  if (!context) {
    throw new Error(
      "useTransaction must be used within TransactionProvider. Please check the component hierarchy.",
    );
  }
  return context;
};
