import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useWallet } from "@/contexts/WalletContext";
import { formatCurrency } from "@/lib/formatCurrency";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function AdjustBalanceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ walletId?: string }>();
  const {
    wallets,
    defaultWalletId,
    addBalanceAdjustment,
    adjustmentTotalsByWallet,
  } = useWallet();
  const { preferences } = usePreferences();

  const [walletId, setWalletId] = useState<string | null>(null);
  const [amountStr, setAmountStr] = useState("");
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<"add" | "remove">("add");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fromParam =
      typeof params.walletId === "string" ? params.walletId : null;
    const initial =
      fromParam && wallets.some((w) => w.id === fromParam)
        ? fromParam
        : defaultWalletId ?? wallets[0]?.id ?? null;
    setWalletId(initial);
  }, [params.walletId, defaultWalletId, wallets]);

  const onSubmit = async () => {
    if (!walletId) {
      Alert.alert("Wallet", "Create a wallet first.");
      return;
    }
    const raw = parseFloat(amountStr.replace(/,/g, ""));
    if (!Number.isFinite(raw) || raw <= 0) {
      Alert.alert("Amount", "Enter a positive number.");
      return;
    }
    const signed = mode === "add" ? raw : -raw;
    setBusy(true);
    try {
      await addBalanceAdjustment(walletId, signed, note);
      Alert.alert(
        "Saved",
        mode === "add"
          ? "Funds added to your balance."
          : "Funds removed from your balance.",
      );
      router.back();
    } catch (e: unknown) {
      Alert.alert(
        "Error",
        e instanceof Error ? e.message : "Could not save adjustment.",
      );
    } finally {
      setBusy(false);
    }
  };

  const adjHint =
    walletId != null ? adjustmentTotalsByWallet[walletId] ?? 0 : 0;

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
            Adjust balance
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/notifications")}
            className="h-10 w-10 items-center justify-center rounded-full bg-secondary dark:bg-dark-bg"
          >
            <Bell size={20} color="#1A3B34" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1 px-6 py-6">
        <Text className="mb-4 text-sm leading-6 text-text-gray dark:text-dark-text-secondary">
          Top up cash you hold or fix your running balance without recording a
          full transaction. Expenses still subtract from this balance when you
          add transactions; income adds to it.
        </Text>

        <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
          Wallet
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-6"
        >
          {wallets.map((w) => {
            const active = walletId === w.id;
            return (
              <TouchableOpacity
                key={w.id}
                onPress={() => setWalletId(w.id)}
                className={`mr-2 flex-row items-center rounded-full px-4 py-2 ${
                  active
                    ? "bg-primary dark:bg-dark-primary"
                    : "bg-white dark:bg-dark-surface"
                }`}
              >
                <View
                  className="mr-2 h-3 w-3 rounded-full"
                  style={{ backgroundColor: w.color }}
                />
                <Text
                  className={`text-sm font-semibold ${
                    active ? "text-white" : "text-text-dark dark:text-dark-text"
                  }`}
                >
                  {w.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
          Action
        </Text>
        <View className="mb-6 flex-row rounded-2xl bg-white p-1 dark:bg-dark-surface">
          {(["add", "remove"] as const).map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMode(m)}
              className={`flex-1 rounded-xl py-3 ${
                mode === m ? "bg-primary dark:bg-dark-primary" : ""
              }`}
            >
              <Text
                className={`text-center text-sm font-semibold ${
                  mode === m ? "text-white" : "text-text-dark dark:text-dark-text"
                }`}
              >
                {m === "add" ? "Add money" : "Remove money"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Amount"
          placeholder="0.00"
          value={amountStr}
          onChangeText={setAmountStr}
          keyboardType="decimal-pad"
        />

        <Input
          label="Note (optional)"
          placeholder="e.g. ATM deposit, counted cash"
          value={note}
          onChangeText={setNote}
          autoCapitalize="sentences"
        />

        {walletId ? (
          <Text className="mb-6 text-xs text-text-gray dark:text-dark-text-secondary">
            Manual adjustments recorded for this wallet so far (does not
            include transactions):{" "}
            <Text className="font-semibold text-text-dark dark:text-dark-text">
              {formatCurrency(adjHint, preferences.currency)}
            </Text>
          </Text>
        ) : null}

        <Button
          title={busy ? "Saving…" : mode === "add" ? "Add to balance" : "Remove from balance"}
          onPress={() => void onSubmit()}
          disabled={busy || !walletId}
        />

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
