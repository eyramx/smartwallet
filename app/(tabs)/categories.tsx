import { BalanceCard } from "@/components/BalanceCard";
import { CategoryCard } from "@/components/CategoryCard";
import { useCategory } from "@/contexts/CategoryContext";
import { useTransaction } from "@/contexts/TransactionContext";
import { useWallet } from "@/contexts/WalletContext";
import { runningBalanceForWalletScope } from "@/lib/walletBalance";
import { useRouter } from "expo-router";
import {
    Bell,
    Bus,
    Coins,
    Gift,
    Key,
    Pill,
    Plus,
    ShoppingBag,
    Ticket,
    UtensilsCrossed,
} from "lucide-react-native";
import { CategoryIcon } from "@/components/CategoryIcon";
import * as React from "react";
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

export default function CategoriesScreen() {
  const router = useRouter();
  const { transactions, loading: loadingTransactions } = useTransaction();
  const { wallets, adjustmentTotalsByWallet } = useWallet();
  const { addCategory, categories } = useCategory();
  const [showModal, setShowModal] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState("");
  const [isCreating, setIsCreating] = React.useState(false);

  const summary = React.useMemo(() => {
    const income = transactions
      .filter((tx) => tx.category.type === "income")
      .reduce((sum, tx) => sum + tx.amount, 0);
    const expense = transactions
      .filter((tx) => tx.category.type === "expense")
      .reduce((sum, tx) => sum + tx.amount, 0);
    const expensePct = income > 0 ? (expense / income) * 100 : 0;
    const availableBalance = runningBalanceForWalletScope(
      transactions,
      adjustmentTotalsByWallet,
      wallets.map((w) => w.id),
    );
    return {
      income,
      expense,
      expensePercentage: expensePct,
      availableBalance,
    };
  }, [transactions, adjustmentTotalsByWallet, wallets]);

  if (loadingTransactions) {
    return (
      <View className="flex-1 items-center justify-center bg-secondary dark:bg-dark-bg">
        <ActivityIndicator size="large" color="#02C38E" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-secondary dark:bg-dark-bg">
      <StatusBar barStyle="light-content" />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
      >
        {/* Header (scrolls away) */}
        <View className="bg-primary dark:bg-dark-primary pt-12 pb-4 px-6">
          <View className="flex-row items-center justify-between mb-6">
            <TouchableOpacity onPress={() => router.back()}>
              <View className="w-10 h-10" />
            </TouchableOpacity>
            <Text className="text-text-dark dark:text-white text-xl font-bold">
              Categories
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/notifications")}
              className="w-10 h-10 bg-white dark:bg-dark-surface rounded-full items-center justify-center"
            >
              <Bell size={20} color="#1A3B34" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Balance Card (sticky) */}
        <View className="px-6 py-3 bg-transparent">
          <BalanceCard
            availableBalance={summary.availableBalance}
            periodIncome={summary.income}
            periodExpense={summary.expense}
            expensePercentage={summary.expensePercentage}
            balanceSubtitle="All wallets combined · Manual top-ups + income − expenses (all time)"
            periodIncomeLabel="All-time income"
            periodExpenseLabel="All-time expense"
            periodCaption="Totals include categorized transactions only (not manual Adjust balance)."
            onCurrencyPress={() => router.push("/profile/settings")}
            onAddFundsPress={() => router.push("/adjust-balance")}
          />
        </View>

        {/* Categories Grid */}
        <View className="px-6 pt-6">
          {categories && categories.length > 0 ? (
            (() => {
              const expenseCats = categories.filter((c) => c.type === "expense");
              const items: Array<any> = [...expenseCats, { __more: true }];
              const rows: Array<any[]> = [];
              for (let i = 0; i < items.length; i += 3) {
                rows.push(items.slice(i, i + 3));
              }
              return rows.map((row, idx) => (
                <View key={idx} className="flex-row justify-between">
                  {row.map((item, i) => {
                    if (item && item.__more) {
                      return (
                        <CategoryCard
                          key={`more-${i}`}
                          icon={<Plus size={40} color="#ffffff" />}
                          label="More"
                          onPress={() => setShowModal(true)}
                        />
                      );
                    }
                    return (
                      <CategoryCard
                        key={item.id}
                        icon={
                          <CategoryIcon
                            iconName={item.icon}
                            color={item.color ?? "#ffffff"}
                            size={40}
                          />
                        }
                        label={item.name}
                        onPress={() =>
                          router.push(`/category/${encodeURIComponent(item.name.toLowerCase())}`)
                        }
                      />
                    );
                  })}
                </View>
              ));
            })()
          ) : (
            // Fallback to static layout when categories aren't loaded
            <>
              <View className="flex-row justify-between">
                <CategoryCard
                  icon={<UtensilsCrossed size={40} color="#ffffff" />}
                  label="Food"
                  onPress={() => router.push("/category/food")}
                />
                <CategoryCard
                  icon={<Bus size={40} color="#ffffff" />}
                  label="Transport"
                  onPress={() => router.push("/category/transport")}
                />
                <CategoryCard
                  icon={<Pill size={40} color="#ffffff" />}
                  label="Medicine"
                  onPress={() => router.push("/category/medicine")}
                />
              </View>

              <View className="flex-row justify-between">
                <CategoryCard
                  icon={<ShoppingBag size={40} color="#ffffff" />}
                  label="Groceries"
                  onPress={() => router.push("/category/groceries")}
                />
                <CategoryCard
                  icon={<Key size={40} color="#ffffff" />}
                  label="Rent"
                  onPress={() => router.push("/category/rent")}
                />
                <CategoryCard
                  icon={<Gift size={40} color="#ffffff" />}
                  label="Gifts"
                  onPress={() => router.push("/category/gifts")}
                />
              </View>

              <View className="flex-row justify-between">
                <CategoryCard
                  icon={<Coins size={40} color="#ffffff" />}
                  label="Savings"
                  onPress={() => router.push("/category/savings")}
                />
                <CategoryCard
                  icon={<Ticket size={40} color="#ffffff" />}
                  label="Entertainment"
                  onPress={() => router.push("/category/entertainment")}
                />
                <CategoryCard
                  icon={<Plus size={40} color="#ffffff" />}
                  label="More"
                  onPress={() => setShowModal(true)}
                />
              </View>

              <View className="h-24" />
            </>
          )}
        </View>
      </ScrollView>

      {/* New Category Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-8">
          <View className="bg-white dark:bg-dark-surface rounded-3xl p-8 w-full max-w-sm">
            <Text className="text-text-dark dark:text-dark-text text-xl font-bold text-center mb-6">
              New Category
            </Text>

            {/* Input Field */}
            <TextInput
              className="bg-secondary dark:bg-dark-bg rounded-2xl px-4 py-4 text-base text-text-dark dark:text-dark-text mb-6"
              placeholder="Category name"
              placeholderTextColor="#A8C5BC"
              value={newCategoryName}
              onChangeText={setNewCategoryName}
            />

            {/* Save Button */}
            <TouchableOpacity
              className="bg-primary dark:bg-dark-primary rounded-full py-4 mb-3 flex-row items-center justify-center"
              onPress={async () => {
                if (!newCategoryName.trim()) {
                  Alert.alert("Error", "Please enter a category name");
                  return;
                }

                if (newCategoryName.length < 2) {
                  Alert.alert(
                    "Error",
                    "Category name must be at least 2 characters",
                  );
                  return;
                }

                setIsCreating(true);
                try {
                  await addCategory({
                    name: newCategoryName.trim(),
                    icon: "Tag",
                    color: "#00D9A3",
                    type: "expense",
                    isCustom: true,
                  });
                  Alert.alert(
                    "Success",
                    `Category "${newCategoryName}" created!`,
                  );
                  setShowModal(false);
                  setNewCategoryName("");
                } catch (error: any) {
                  console.error("Category creation error:", error);
                  const message =
                    error?.message ??
                    error?.error ??
                    "Failed to create category. Please try again.";
                  Alert.alert("Error", message);
                } finally {
                  setIsCreating(false);
                }
              }}
              disabled={isCreating}
            >
              {isCreating ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text className="text-white text-center font-semibold text-base">
                  Save
                </Text>
              )}
            </TouchableOpacity>

            {/* Cancel Button */}
            <TouchableOpacity
              className="bg-secondary dark:bg-dark-bg rounded-full py-4"
              onPress={() => {
                setShowModal(false);
                setNewCategoryName("");
              }}
            >
              <Text className="text-text-dark dark:text-dark-text text-center font-semibold text-base">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
