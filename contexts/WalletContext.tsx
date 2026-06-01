import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUserData } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import * as React from "react";

export interface Wallet {
  id: string;
  name: string;
  color: string;
}

export interface BalanceAdjustmentRow {
  wallet_id: string;
  amount: number;
  created_at: string;
}

const STORAGE_KEY = "selectedWalletFilter";

interface WalletContextType {
  wallets: Wallet[];
  loading: boolean;
  /** Sum of manual balance adjustments per wallet (can be negative). */
  adjustmentTotalsByWallet: Record<string, number>;
  /** Individual adjustments (for period summaries). */
  adjustments: BalanceAdjustmentRow[];
  /** Active ledger filter: one wallet or all (summaries). */
  selectedWalletId: string | "all";
  setSelectedWalletId: (id: string | "all") => void;
  /** Wallet used for new transactions / import when filter is "all". */
  defaultWalletId: string | null;
  refreshWallets: () => Promise<void>;
  refreshAdjustmentTotals: () => Promise<void>;
  addWallet: (name: string, color?: string) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  /** Positive adds funds; negative removes without recording an expense transaction. */
  addBalanceAdjustment: (
    walletId: string,
    amount: number,
    note?: string,
  ) => Promise<void>;
}

const WalletContext = React.createContext<WalletContextType | undefined>(
  undefined,
);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const user = useUserData();
  const [wallets, setWallets] = React.useState<Wallet[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [adjustmentTotalsByWallet, setAdjustmentTotalsByWallet] = React.useState<
    Record<string, number>
  >({});
  const [adjustments, setAdjustments] = React.useState<BalanceAdjustmentRow[]>(
    [],
  );
  const [selectedWalletId, setSelectedWalletIdState] = React.useState<
    string | "all"
  >("all");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!cancelled && raw === "all") setSelectedWalletIdState("all");
        else if (!cancelled && raw && raw !== "all") setSelectedWalletIdState(raw);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistSelection = React.useCallback((id: string | "all") => {
    AsyncStorage.setItem(STORAGE_KEY, id).catch(() => {});
  }, []);

  const setSelectedWalletId = React.useCallback(
    (id: string | "all") => {
      setSelectedWalletIdState(id);
      persistSelection(id);
    },
    [persistSelection],
  );

  const fetchWallets = React.useCallback(async () => {
    if (!user) {
      setWallets([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("wallets")
      .select("id, name, color")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Failed to fetch wallets:", error);
      setWallets([]);
      setLoading(false);
      return;
    }

    let list: Wallet[] = (data ?? []).map((row: any) => ({
      id: row.id,
      name: row.name,
      color: row.color ?? "#02C38E",
    }));

    if (list.length === 0) {
      const { data: inserted, error: insErr } = await supabase
        .from("wallets")
        .insert({
          user_id: user.id,
          name: "Main",
          color: "#02C38E",
        })
        .select("id, name, color")
        .single();

      if (!insErr && inserted) {
        list = [
          {
            id: inserted.id,
            name: inserted.name,
            color: inserted.color ?? "#02C38E",
          },
        ];
      }
    }

    setWallets(list);
    setLoading(false);
  }, [user]);

  React.useEffect(() => {
    fetchWallets();
  }, [fetchWallets]);

  React.useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`wallets-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wallets",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchWallets();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchWallets]);

  const defaultWalletId = React.useMemo(() => {
    if (wallets.length === 0) return null;
    if (selectedWalletId !== "all" && wallets.some((w) => w.id === selectedWalletId)) {
      return selectedWalletId;
    }
    return wallets[0].id;
  }, [wallets, selectedWalletId]);

  React.useEffect(() => {
    if (loading || wallets.length === 0) return;
    if (selectedWalletId !== "all" && !wallets.some((w) => w.id === selectedWalletId)) {
      setSelectedWalletIdState(wallets[0].id);
      persistSelection(wallets[0].id);
    }
  }, [loading, wallets, selectedWalletId, persistSelection]);

  const addWallet = React.useCallback(
    async (name: string, color = "#02C38E") => {
      if (!user?.id || !name.trim()) return;
      const { error } = await supabase.from("wallets").insert({
        user_id: user.id,
        name: name.trim(),
        color,
      });
      if (error) throw error;
      await fetchWallets();
    },
    [user?.id, fetchWallets],
  );

  const deleteWallet = React.useCallback(
    async (id: string) => {
      if (!user?.id) return;
      const { count } = await supabase
        .from("transactions")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("wallet_id", id);

      const other = wallets.filter((w) => w.id !== id);
      if ((count ?? 0) > 0 && other.length === 0) {
        throw new Error(
          "Cannot delete your only wallet while it still has transactions. Add another wallet and move transactions first.",
        );
      }
      if ((count ?? 0) > 0) {
        throw new Error(
          "Move or delete transactions that use this wallet before deleting it.",
        );
      }
      const { error } = await supabase
        .from("wallets")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;

      const remaining = wallets.filter((w) => w.id !== id);
      if (selectedWalletId === id) {
        const nextId = remaining[0]?.id ?? "all";
        setSelectedWalletId(nextId);
      }
      await fetchWallets();
    },
    [user?.id, wallets, selectedWalletId, fetchWallets, setSelectedWalletId],
  );

  const fetchAdjustmentTotals = React.useCallback(async () => {
    if (!user?.id) {
      setAdjustmentTotalsByWallet({});
      setAdjustments([]);
      return;
    }
    const { data, error } = await supabase
      .from("wallet_balance_adjustments")
      .select("wallet_id, amount, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("wallet_balance_adjustments:", error);
      setAdjustmentTotalsByWallet({});
      setAdjustments([]);
      return;
    }

    const rows: BalanceAdjustmentRow[] = (data ?? []).map((row: any) => ({
      wallet_id: row.wallet_id as string,
      amount: Number(row.amount),
      created_at: row.created_at as string,
    }));

    const sums: Record<string, number> = {};
    for (const row of rows) {
      sums[row.wallet_id] = (sums[row.wallet_id] ?? 0) + row.amount;
    }
    setAdjustmentTotalsByWallet(sums);
    setAdjustments(rows);
  }, [user?.id]);

  React.useEffect(() => {
    void fetchAdjustmentTotals();
  }, [fetchAdjustmentTotals]);

  React.useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`wallet-balance-adj-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wallet_balance_adjustments",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void fetchAdjustmentTotals();
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, fetchAdjustmentTotals]);

  const addBalanceAdjustment = React.useCallback(
    async (walletId: string, amount: number, note = "") => {
      if (!user?.id) return;
      if (!Number.isFinite(amount) || amount === 0) {
        throw new Error("Enter a non-zero amount.");
      }
      const { error } = await supabase.from("wallet_balance_adjustments").insert({
        user_id: user.id,
        wallet_id: walletId,
        amount,
        note: note.trim(),
      });
      if (error) throw error;
      await fetchAdjustmentTotals();
    },
    [user?.id, fetchAdjustmentTotals],
  );

  return (
    <WalletContext.Provider
      value={{
        wallets,
        loading,
        adjustmentTotalsByWallet,
        adjustments,
        selectedWalletId,
        setSelectedWalletId,
        defaultWalletId,
        refreshWallets: fetchWallets,
        refreshAdjustmentTotals: fetchAdjustmentTotals,
        addWallet,
        deleteWallet,
        addBalanceAdjustment,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export function useWallet() {
  const ctx = React.useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
}

export function transactionMatchesWalletFilter(
  walletId: string,
  filter: string | "all",
): boolean {
  if (filter === "all") return true;
  return walletId === filter;
}
