import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { Btn, Empty, Failed, Field, Line, ListSkeleton, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listPurchases, type ListPurchasesOutput, paySupplier } from "@/lib/api.gen";
import { dateTime, errorText, money, parseAmount } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

type Purchase = ListPurchasesOutput["purchases"][number];

export default function PurchasesScreen() {
  const { supplierId } = useLocalSearchParams<{ supplierId?: string }>();
  const pad = useScreenPadding();
  const toast = useToast();
  const list = useLoad(() => listPurchases({ supplierId: supplierId || undefined }), [supplierId]);
  const [paying, setPaying] = useState<Purchase | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rows = list.data?.purchases ?? [];

  const pay = async () => {
    if (!paying) return;
    const owed = paying.totalCost - paying.amountPaid;
    const value = amount === "" ? owed : parseAmount(amount);
    if (value <= 0) return setError("Enter the amount paid.");
    setBusy(true);
    setError(null);
    try {
      await paySupplier({ id: paying.id, amount: value });
      setPaying(null);
      setAmount("");
      void list.reload();
      toast.show({ message: "Payment to supplier recorded" });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}>
      <View className="mb-item px-inset">
        <Btn label="Receive stock" icon="tray.and.arrow.down" onPress={() => router.push("/receive")} />
      </View>
      {list.loading ? (
        <ListSkeleton />
      ) : !list.data ? (
        <Failed message={list.error ?? "Purchases could not be loaded."} onRetry={() => void list.reload()} />
      ) : rows.length === 0 ? (
        <Empty title="No purchases yet" detail="Each delivery you receive into stock is listed here with what it cost." />
      ) : (
        rows.map((p) => {
          const owed = p.totalCost - p.amountPaid;
          return (
            <View key={p.id} className="mx-inset mb-item rounded-card bg-card p-inset">
              <View className="flex-row items-start justify-between gap-item">
                <View className="flex-1">
                  <Text className="text-[17px] font-semibold text-foreground">{p.supplierName ?? "Supplier not recorded"}</Text>
                  <Text className="text-[13px] text-muted-foreground">
                    {dateTime(p.receivedAt)}
                    {p.reference ? ` · ${p.reference}` : ""}
                  </Text>
                </View>
                <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {money(p.totalCost)}
                </Text>
              </View>
              <View className="my-stack h-hairline bg-border" />
              {p.items.map((i, k) => (
                <Line key={k} label={`${i.quantity} × ${i.productName}`} value={money(i.quantity * i.unitCost)} />
              ))}
              {owed > 0.004 ? (
                <>
                  <Line label="You still owe" value={money(owed)} tone="warning" strong />
                  <Btn label="Record a payment" kind="tinted" onPress={() => (setError(null), setAmount(""), setPaying(p))} className="mt-stack" />
                </>
              ) : (
                <Line label="Paid in full" value={money(p.amountPaid)} tone="success" />
              )}
            </View>
          );
        })
      )}
      <Sheet visible={paying !== null} title="Pay supplier" onClose={() => setPaying(null)} onSubmit={() => void pay()} submitLabel="Record" busy={busy} error={error}>
        <Field label="Amount paid (GH₵)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={paying ? (paying.totalCost - paying.amountPaid).toFixed(2) : "0.00"} hint="Leave empty to pay everything that is owed." />
      </Sheet>
    </ScrollView>
  );
}
