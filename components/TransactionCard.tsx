import { CategoryIcon } from "@/components/CategoryIcon";
import { usePreferences } from "@/contexts/PreferencesContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { cn } from "@/lib/utils";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react-native";
import { Text, View } from "react-native";

interface TransactionCardProps {
  icon?: React.ReactNode;
  /** Background for the icon tile (usually category color). */
  iconBg?: string;
  title: string;
  time?: string;
  date?: string;
  category: string;
  /** Manual ledger label (e.g. Cash). */
  walletName?: string;
  amount: number;
  isExpense?: boolean;
  type?: "income" | "expense";
  className?: string;
}

export function TransactionCard({
  icon,
  iconBg = "#64748b",
  title,
  time,
  date,
  category,
  walletName,
  amount,
  isExpense,
  type,
  className,
}: TransactionCardProps) {
  const { preferences } = usePreferences();
  const isExpenseType = type === "expense" || isExpense;

  const formattedAmount = formatCurrency(amount, preferences.currency);

  const when =
    time && date ? `${date} · ${time}` : time ?? date ?? "";

  const primaryTitle =
    title?.trim().length > 0 ? title.trim() : category || "Transaction";

  const TileIcon =
    icon ?? (
      <CategoryIcon iconName={category} size={26} color="#FFFFFF" />
    );

  return (
    <View
      className={cn(
        "mb-3 flex-row items-center rounded-2xl border border-black/[0.06] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-dark-surface",
        className,
      )}
      style={{
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
      }}
    >
      <View
        className="mr-3.5 h-[52px] w-[52px] items-center justify-center rounded-2xl"
        style={{ backgroundColor: iconBg }}
      >
        {TileIcon}
      </View>

      <View className="min-w-0 flex-1 pr-3">
        <Text
          className="text-[17px] font-semibold leading-snug text-text-dark dark:text-dark-text"
          numberOfLines={1}
        >
          {primaryTitle}
        </Text>
        <View className="mt-1.5 flex-row flex-wrap items-center gap-y-1">
          <View className="mr-2 rounded-full bg-secondary px-2.5 py-1 dark:bg-dark-bg">
            <Text
              className="text-[11px] font-semibold uppercase tracking-wide text-text-dark/70 dark:text-dark-text-secondary"
              numberOfLines={1}
            >
              {category}
            </Text>
          </View>
          {walletName ? (
            <View className="mr-2 rounded-full border border-black/10 px-2 py-1 dark:border-white/15">
              <Text
                className="text-[10px] font-medium text-text-gray dark:text-dark-text-secondary"
                numberOfLines={1}
              >
                {walletName}
              </Text>
            </View>
          ) : null}
          {when ? (
            <Text className="text-xs text-text-gray dark:text-dark-text-secondary">
              {when}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="items-end">
        <View
          className={cn(
            "mb-1 flex-row items-center rounded-full px-2 py-0.5",
            isExpenseType ? "bg-red-500/10" : "bg-primary/12 dark:bg-dark-primary/20",
          )}
        >
          {isExpenseType ? (
            <ArrowDownLeft size={11} color="#ef4444" />
          ) : (
            <ArrowUpRight size={11} color="#02C38E" />
          )}
          <Text
            className={cn(
              "ml-0.5 text-[10px] font-bold uppercase",
              isExpenseType
                ? "text-red-500"
                : "text-primary dark:text-dark-primary",
            )}
          >
            {isExpenseType ? "Out" : "In"}
          </Text>
        </View>
        <Text
          className={cn(
            "text-[17px] font-bold tabular-nums tracking-tight",
            isExpenseType
              ? "text-red-500 dark:text-red-400"
              : "text-primary dark:text-dark-primary",
          )}
          numberOfLines={1}
        >
          {isExpenseType ? "−" : "+"}
          {formattedAmount}
        </Text>
      </View>
    </View>
  );
}
