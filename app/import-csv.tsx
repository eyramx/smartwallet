import { Button } from "@/components/Button";
import { useCategory } from "@/contexts/CategoryContext";
import { useTransaction } from "@/contexts/TransactionContext";
import { useWallet } from "@/contexts/WalletContext";
import {
  type CsvColumnMapping,
  inferColumnMapping,
  mappingUsesDistinctCoreColumns,
  parseCsvGrid,
  rowsFromCsvMapped,
} from "@/lib/csvImport";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Bell, Upload } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

function resolveCategoryId(
  name: string | null,
  categories: { id: string; name: string; type: string }[],
): string | null {
  if (name?.trim()) {
    const n = name.trim().toLowerCase();
    const hit = categories.find((c) => c.name.toLowerCase() === n);
    if (hit) return hit.id;
  }
  const food = categories.find(
    (c) => c.type === "expense" && c.name.toLowerCase() === "food",
  );
  return food?.id ?? categories.find((c) => c.type === "expense")?.id ?? null;
}

function MappingRow({
  label,
  optional,
  headers,
  selected,
  onSelect,
}: {
  label: string;
  optional?: boolean;
  headers: string[];
  selected: number | null;
  onSelect: (col: number | null) => void;
}) {
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
        {label}
        {optional ? (
          <Text className="font-normal text-text-gray dark:text-dark-text-secondary">
            {" "}
            (optional)
          </Text>
        ) : null}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-row gap-2"
      >
        {optional ? (
          <TouchableOpacity
            onPress={() => onSelect(null)}
            className={`mr-2 rounded-full px-4 py-2 ${
              selected === null
                ? "bg-primary dark:bg-dark-primary"
                : "bg-secondary dark:bg-dark-bg"
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                selected === null ? "text-white" : "text-text-dark dark:text-dark-text"
              }`}
            >
              Ignore
            </Text>
          </TouchableOpacity>
        ) : null}
        {headers.map((h, idx) => {
          const active = selected === idx;
          return (
            <TouchableOpacity
              key={`${idx}-${h}`}
              onPress={() => onSelect(idx)}
              className={`mr-2 max-w-[140px] rounded-full px-4 py-2 ${
                active
                  ? "bg-primary dark:bg-dark-primary"
                  : "bg-secondary dark:bg-dark-bg"
              }`}
            >
              <Text
                numberOfLines={1}
                className={`text-xs font-semibold ${
                  active ? "text-white" : "text-text-dark dark:text-dark-text"
                }`}
              >
                {h?.trim() ? h : `Column ${idx + 1}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function ImportCsvScreen() {
  const router = useRouter();
  const { categories } = useCategory();
  const { addTransactionsBulk } = useTransaction();
  const { defaultWalletId, wallets } = useWallet();
  const [busy, setBusy] = useState(false);
  const [csvGrid, setCsvGrid] = useState<string[][] | null>(null);
  const [mapping, setMapping] = useState<CsvColumnMapping | null>(null);
  const [importWalletId, setImportWalletId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ ok: number; errs: string[] } | null>(
    null,
  );
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    if (defaultWalletId && !importWalletId) {
      setImportWalletId(defaultWalletId);
    }
  }, [defaultWalletId, importWalletId]);

  const rebuildPreview = useCallback(
    (grid: string[][], map: CsvColumnMapping) => {
      const { rows, errors } = rowsFromCsvMapped(grid, map);
      const mapped: typeof rows = [];
      const rowErrors = [...errors];

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const cid = resolveCategoryId(r.categoryName, categories);
        if (!cid) {
          rowErrors.push(
            `Row ${i + 2}: unknown category "${r.categoryName ?? ""}".`,
          );
          continue;
        }
        mapped.push(r);
      }

      setPreview({
        ok: mapped.length,
        errs: rowErrors,
      });
      return mapped;
    },
    [categories],
  );

  const [parsedRows, setParsedRows] = useState<
    ReturnType<typeof rowsFromCsvMapped>["rows"]
  >([]);

  useEffect(() => {
    if (!csvGrid || !mapping || !mappingUsesDistinctCoreColumns(mapping)) {
      setParsedRows([]);
      setPreview(null);
      return;
    }
    const mapped = rebuildPreview(csvGrid, mapping);
    setParsedRows(mapped);
  }, [csvGrid, mapping, rebuildPreview]);

  const headers = useMemo(() => csvGrid?.[0] ?? [], [csvGrid]);

  const pickAndParse = async () => {
    setPreview(null);
    setParsedRows([]);
    setCsvGrid(null);
    setMapping(null);

    const result = await DocumentPicker.getDocumentAsync({
      type: [
        "text/csv",
        "text/comma-separated-values",
        "application/vnd.ms-excel",
      ],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]?.uri) return;

    const uri = result.assets[0].uri;
    setFileName(result.assets[0].name ?? "file.csv");

    const raw = await FileSystem.readAsStringAsync(uri);
    const grid = parseCsvGrid(raw);
    if (grid.length < 2) {
      Alert.alert(
        "Invalid CSV",
        "Need a header row and at least one data row.",
      );
      return;
    }
    setCsvGrid(grid);
    setMapping(inferColumnMapping(grid[0]));
  };

  const runImport = async () => {
    if (parsedRows.length === 0) {
      Alert.alert("Nothing to import", "Fix errors or choose another file.");
      return;
    }
    const wId = importWalletId ?? defaultWalletId;
    if (!wId) {
      Alert.alert("No wallet", "Create a wallet first.");
      return;
    }
    if (!mapping || !mappingUsesDistinctCoreColumns(mapping)) {
      Alert.alert("Mapping", "Pick three different columns for date, description, and amount.");
      return;
    }

    setBusy(true);
    try {
      const payload = parsedRows.map((r) => ({
        amount: r.amount,
        description: r.description,
        date: r.date,
        category_id: resolveCategoryId(r.categoryName, categories)!,
        wallet_id: wId,
      }));

      const { inserted, errors } = await addTransactionsBulk(payload);
      if (errors.length) {
        Alert.alert("Import issue", errors.join("\n"));
      } else {
        Alert.alert(
          "Done",
          `Imported ${inserted} transactions into ${
            wallets.find((w) => w.id === wId)?.name ?? "wallet"
          }.`,
        );
        router.back();
      }
    } catch (e: unknown) {
      Alert.alert("Error", e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };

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
            Import CSV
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
          Choose a CSV file, match your bank’s column names to Date, Description,
          and Amount, then import into the wallet you select. Amounts are stored
          as spending (positive numbers). Category is optional if the column is
          missing; values must match an existing category name.
        </Text>

        <TouchableOpacity
          onPress={pickAndParse}
          className="mb-6 flex-row items-center justify-center rounded-2xl bg-primary py-4 dark:bg-dark-primary"
        >
          <Upload size={22} color="#fff" />
          <Text className="ml-2 text-base font-semibold text-white">
            Choose CSV file
          </Text>
        </TouchableOpacity>

        {fileName ? (
          <Text className="mb-2 text-sm text-text-dark dark:text-dark-text">
            File: {fileName}
          </Text>
        ) : null}

        {wallets.length > 0 ? (
          <View className="mb-6">
            <Text className="mb-2 text-sm font-medium text-text-dark dark:text-dark-text">
              Import into wallet
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {wallets.map((w) => {
                const active = importWalletId === w.id;
                return (
                  <TouchableOpacity
                    key={w.id}
                    onPress={() => setImportWalletId(w.id)}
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
          </View>
        ) : null}

        {csvGrid && mapping ? (
          <View className="mb-6 rounded-2xl bg-white p-4 dark:bg-dark-surface">
            <Text className="mb-3 text-base font-semibold text-text-dark dark:text-dark-text">
              Column mapping
            </Text>
            {!mappingUsesDistinctCoreColumns(mapping) ? (
              <Text className="mb-3 text-xs text-orange-600 dark:text-orange-400">
                Date, Description, and Amount must be three different columns.
              </Text>
            ) : null}
            <MappingRow
              label="Date"
              headers={headers}
              selected={mapping.date}
              onSelect={(idx) => {
                if (idx !== null)
                  setMapping((m) => (m ? { ...m, date: idx } : m));
              }}
            />
            <MappingRow
              label="Description"
              headers={headers}
              selected={mapping.description}
              onSelect={(idx) => {
                if (idx !== null)
                  setMapping((m) => (m ? { ...m, description: idx } : m));
              }}
            />
            <MappingRow
              label="Amount"
              headers={headers}
              selected={mapping.amount}
              onSelect={(idx) => {
                if (idx !== null)
                  setMapping((m) => (m ? { ...m, amount: idx } : m));
              }}
            />
            <MappingRow
              label="Category"
              optional
              headers={headers}
              selected={mapping.category}
              onSelect={(idx) =>
                setMapping((m) => (m ? { ...m, category: idx } : m))
              }
            />
          </View>
        ) : null}

        {preview ? (
          <View className="mb-6 rounded-2xl bg-white p-4 dark:bg-dark-surface">
            <Text className="font-semibold text-text-dark dark:text-dark-text">
              Ready to import: {preview.ok} rows
            </Text>
            {preview.errs.length > 0 ? (
              <ScrollView className="mt-3 max-h-40">
                {preview.errs.map((e, i) => (
                  <Text
                    key={i}
                    className="mb-1 text-xs text-orange-600 dark:text-orange-400"
                  >
                    {e}
                  </Text>
                ))}
              </ScrollView>
            ) : null}
          </View>
        ) : null}

        <Button
          title={busy ? "Importing…" : "Import transactions"}
          onPress={runImport}
          disabled={
            busy ||
            parsedRows.length === 0 ||
            !mapping ||
            !mappingUsesDistinctCoreColumns(mapping)
          }
        />

        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
