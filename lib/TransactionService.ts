export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: "income" | "expense";
  budget?: number;
  isCustom: boolean;
}

export interface WalletSummary {
  id: string;
  name: string;
  color: string;
}

export interface Transaction {
  id: string;
  amount: number;
  description: string;
  date: string;
  category: Category;
  walletId: string;
  wallet?: WalletSummary;
}
