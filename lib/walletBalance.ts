import type { Transaction } from "@/lib/TransactionService";

/** Income minus expenses for one wallet (all transactions passed in). */
export function transactionNetAllTimeForWallet(
  transactions: Transaction[],
  walletId: string,
): number {
  return transactions
    .filter((t) => t.walletId === walletId)
    .reduce(
      (sum, t) =>
        sum + (t.category.type === "income" ? t.amount : -t.amount),
      0,
    );
}

/**
 * Running cash-style balance: manual adjustments + categorized transactions,
 * all-time, for the selected wallet filter.
 */
export function runningBalanceForWalletScope(
  transactions: Transaction[],
  adjustmentTotalsByWallet: Record<string, number>,
  walletIdsInScope: string[],
): number {
  let total = 0;
  for (const wid of walletIdsInScope) {
    total += adjustmentTotalsByWallet[wid] ?? 0;
    total += transactionNetAllTimeForWallet(transactions, wid);
  }
  return total;
}
