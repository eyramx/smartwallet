import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import type { Wallet } from "@/contexts/WalletContext";
import { useWallet } from "@/contexts/WalletContext";
import { useTransaction } from "@/contexts/TransactionContext";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell, Trash2, Wallet as WalletIcon } from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const COLOR_OPTIONS = [
  "#02C38E",
  "#3B82F6",
  "#F97316",
  "#A855F7",
  "#EF4444",
  "#06B6D4",
];

export default function WalletsScreen() {
  const router = useRouter();
  const { wallets, addWallet, deleteWallet } = useWallet();
  const { transactions, reassignTransactionsWallet } = useTransaction();
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [busy, setBusy] = useState(false);
  const [moveModalWallet, setMoveModalWallet] = useState<Wallet | null>(null);
  const [moveBusy, setMoveBusy] = useState(false);

  const countsByWallet = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of transactions) {
      const id = t.walletId;
      m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [transactions]);

  const onAdd = async () => {
    if (!name.trim()) {
      Alert.alert("Name required");
      return;
    }
    setBusy(true);
    try {
      await addWallet(name.trim(), color);
      setName("");
    } catch (e: unknown) {
      Alert.alert(
        "Error",
        e instanceof Error ? e.message : "Could not add wallet",
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteEmpty = (w: Wallet) => {
    Alert.alert("Delete wallet", `Remove "${w.name}" permanently?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteWallet(w.id);
          } catch (e: unknown) {
            Alert.alert(
              "Error",
              e instanceof Error ? e.message : "Could not delete",
            );
          }
        },
      },
    ]);
  };

  const onTrashPress = (w: Wallet) => {
    const count = countsByWallet.get(w.id) ?? 0;
    const others = wallets.filter((o) => o.id !== w.id);
    if (count === 0) {
      confirmDeleteEmpty(w);
      return;
    }
    if (others.length === 0) {
      Alert.alert(
        "Cannot delete",
        "This wallet has transactions. Create another wallet first, then move transactions here before deleting.",
      );
      return;
    }
    setMoveModalWallet(w);
  };

  const runMoveThenDelete = async (targetWalletId: string) => {
    if (!moveModalWallet) return;
    setMoveBusy(true);
    try {
      await reassignTransactionsWallet(moveModalWallet.id, targetWalletId);
      await deleteWallet(moveModalWallet.id);
      setMoveModalWallet(null);
    } catch (e: unknown) {
      Alert.alert(
        "Error",
        e instanceof Error ? e.message : "Could not move or delete wallet",
      );
    } finally {
      setMoveBusy(false);
    }
  };

  const targetWallets = moveModalWallet
    ? wallets.filter((w) => w.id !== moveModalWallet.id)
    : [];

  return (
    <View className="flex-1 bg-secondary dark:bg-dark-bg">
      <StatusBar style="dark" />

      <View className="bg-white px-6 pb-4 pt-14 dark:bg-dark-surface">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.back()}
            className="mr-4 rounded-full bg-secondary p-2 dark:bg-dark-bg"
          >
            <ArrowLeft size={24} color="#1A3B34" />
          </TouchableOpacity>
          <Text className="flex-1 text-xl font-bold text-text-dark dark:text-dark-text">
            Wallets
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/notifications")}
            className="h-10 w-10 items-center justify-center rounded-full bg-secondary dark:bg-dark-bg"
          >
            <Bell size={20} color="#1A3B34" />
          </TouchableOpacity>
        </View>
        <Text className="mt-2 text-sm text-text-gray dark:text-dark-text-secondary">
          Manual ledgers only—no bank connection. Each transaction belongs to one
          wallet. To delete a wallet that still has transactions, move them to
          another wallet first.
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/adjust-balance")}
          className="mt-4 flex-row items-center justify-center rounded-2xl border border-primary bg-white py-3 dark:border-dark-primary dark:bg-dark-surface"
        >
          <WalletIcon size={18} color="#02C38E" />
          <Text className="ml-2 text-sm font-semibold text-primary dark:text-dark-primary">
            Adjust wallet balance
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-6 py-6">
        <Text className="mb-2 text-base font-semibold text-text-dark dark:text-dark-text">
          New wallet
        </Text>
        <Input
          label="Name"
          placeholder="e.g. Cash, Joint, Travel"
          value={name}
          onChangeText={setName}
        />
        <Text className="mb-2 mt-4 text-sm font-medium text-text-dark dark:text-dark-text">
          Color
        </Text>
        <View className="mb-4 flex-row flex-wrap gap-2">
          {COLOR_OPTIONS.map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setColor(c)}
              className={`h-10 w-10 rounded-full border-2 ${color === c ? "border-text-dark dark:border-white" : "border-transparent"}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </View>
        <Button
          title={busy ? "Adding…" : "Add wallet"}
          onPress={onAdd}
          disabled={busy}
        />

        <Text className="mb-3 mt-8 text-base font-semibold text-text-dark dark:text-dark-text">
          Your wallets
        </Text>
        <View className="gap-3 pb-24">
          {wallets.map((w) => {
            const count = countsByWallet.get(w.id) ?? 0;
            return (
              <View
                key={w.id}
                className="flex-row items-center justify-between rounded-2xl bg-white p-4 dark:bg-dark-surface"
              >
                <View className="flex-1 flex-row items-center gap-3">
                  <View
                    className="h-10 w-10 rounded-xl"
                    style={{ backgroundColor: w.color }}
                  />
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-text-dark dark:text-dark-text">
                      {w.name}
                    </Text>
                    {count > 0 ? (
                      <Text className="text-xs text-text-gray dark:text-dark-text-secondary">
                        {count} transaction{count === 1 ? "" : "s"}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => onTrashPress(w)}
                  accessibilityLabel={`Delete wallet ${w.name}`}
                >
                  <Trash2 size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Modal
        visible={moveModalWallet !== null}
        transparent
        animationType="fade"
        onRequestClose={() => !moveBusy && setMoveModalWallet(null)}
      >
        <View className="flex-1 justify-end bg-black/50 px-4 pb-10 pt-12">
          <View className="max-h-[70%] rounded-3xl bg-white p-6 dark:bg-dark-surface">
            <Text className="text-lg font-bold text-text-dark dark:text-dark-text">
              Move transactions
            </Text>
            <Text className="mt-2 text-sm text-text-gray dark:text-dark-text-secondary">
              “{moveModalWallet?.name}” has{" "}
              {moveModalWallet
                ? countsByWallet.get(moveModalWallet.id) ?? 0
                : 0}{" "}
              transactions. Pick another wallet to move them into, then this
              wallet will be deleted.
            </Text>

            {moveBusy ? (
              <View className="items-center py-10">
                <ActivityIndicator size="large" color="#02C38E" />
              </View>
            ) : (
              <ScrollView className="mt-5 max-h-80">
                {targetWallets.map((tw) => (
                  <TouchableOpacity
                    key={tw.id}
                    onPress={() => void runMoveThenDelete(tw.id)}
                    className="mb-2 flex-row items-center rounded-2xl bg-secondary px-4 py-4 dark:bg-dark-bg"
                  >
                    <View
                      className="mr-3 h-10 w-10 rounded-xl"
                      style={{ backgroundColor: tw.color }}
                    />
                    <Text className="flex-1 text-base font-semibold text-text-dark dark:text-dark-text">
                      {tw.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              disabled={moveBusy}
              onPress={() => setMoveModalWallet(null)}
              className="mt-4 rounded-full bg-secondary py-3 dark:bg-dark-bg"
            >
              <Text className="text-center font-semibold text-text-dark dark:text-dark-text">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
