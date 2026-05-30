import { CategoryIcon } from "@/components/CategoryIcon";
import { TransactionCard } from "@/components/TransactionCard";
import { useTransaction } from "@/contexts/TransactionContext";
import { Trash2 } from "lucide-react-native";
import { Alert, StyleSheet, TouchableOpacity } from "react-native";
import { Swipeable } from "react-native-gesture-handler";

interface Transaction {
  id: string;
  amount: number;
  description: string;
  date: string;
  category: {
    name: string;
    icon: string;
    color: string;
    type: string;
  };
}

interface TransactionItemProps {
  transaction: Transaction;
  onDelete?: () => void;
}

export const TransactionItem = ({
  transaction,
  onDelete,
}: TransactionItemProps) => {
  const { deleteTransaction } = useTransaction();

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete Transaction",
      "Are you sure you want to delete this transaction?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteTransaction(id);
              if (onDelete) onDelete();
            } catch (error: unknown) {
              const msg =
                error instanceof Error ? error.message : "Failed to delete";
              Alert.alert("Error", msg);
            }
          },
        },
      ],
    );
  };

  const renderRightActions = () => (
    <TouchableOpacity
      onPress={() => handleDelete(transaction.id)}
      style={styles.deleteButton}
    >
      <Trash2 size={22} color="#fff" />
    </TouchableOpacity>
  );

  const d = new Date(transaction.date);

  return (
    <Swipeable renderRightActions={renderRightActions}>
      <TransactionCard
        className="mb-2"
        icon={
          <CategoryIcon
            iconName={transaction.category.icon}
            size={26}
            color="#FFFFFF"
          />
        }
        iconBg={transaction.category?.color ?? "#64748b"}
        title={transaction.description}
        category={transaction.category?.name ?? "Uncategorized"}
        walletName={(transaction as { wallet?: { name?: string } }).wallet?.name}
        amount={transaction.amount}
        type={
          transaction.category?.type === "income" ? "income" : "expense"
        }
        date={d.toLocaleDateString()}
        time={d.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}
      />
    </Swipeable>
  );
};

const styles = StyleSheet.create({
  deleteButton: {
    flex: 1,
    backgroundColor: "#ef4444",
    justifyContent: "center",
    alignItems: "center",
    width: 76,
    marginBottom: 8,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
});
