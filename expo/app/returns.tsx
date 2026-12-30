import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";

import { Btn, Chips, Empty, Failed, Field, Line, ListSkeleton, Pill, statusKind, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { decideRefund, findSaleByReceipt, inspectReturnedItem, listRefunds } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { dateTime, errorText, label, money } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

const FILTERS = [
  { label: "Waiting", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
] as const;

export default function ReturnsScreen() {
  const { isAdmin } = useShopSession();
  const pad = useScreenPadding();
  const toast = useToast();
  const [status, setStatus] = useState<(typeof FILTERS)[number]["value"]>("pending");
  const [receipt, setReceipt] = useState("");
  const [finding, setFinding] = useState(false);
  const [findError, setFindError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const list = useLoad(() => listRefunds({ status }), [status]);
  const rows = list.data?.refunds ?? [];

  const find = async () => {
    setFindError(null);
    if (!receipt.trim()) return setFindError("Enter the receipt number printed on the receipt.");
    setFinding(true);
    try {
      const { sale } = await findSaleByReceipt({ receiptNo: receipt.trim() });
      if (!sale) return setFindError("No receipt has that number.");
      router.push({ pathname: "/sale/[id]", params: { id: sale.id } });
    } catch (e) {
      setFindError(errorText(e));
    } finally {
      setFinding(false);
    }
  };

  const act = async (key: string, fn: () => Promise<unknown>, done: string) => {
    setBusy(key);
    try {
      await fn();
      toast.show({ message: done });
      await list.reload();
    } catch (e) {
      toast.show({ message: errorText(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}>
        <View className="mb-group px-inset">
          <Field label="Start a return" value={receipt} onChangeText={setReceipt} placeholder="Receipt number, e.g. MG-000123" autoCapitalize="characters" autoCorrect={false} mono error={findError} onSubmitEditing={() => void find()} returnKeyType="search" />
          <Btn label="Find the receipt" onPress={() => void find()} busy={finding} />
        </View>
        <Chips options={FILTERS} value={status} onChange={setStatus} />
        {list.loading ? (
          <ListSkeleton rows={3} />
        ) : !list.data ? (
          <Failed message={list.error ?? "Returns could not be loaded."} onRetry={() => void list.reload()} />
        ) : rows.length === 0 ? (
          <Empty title={status === "pending" ? "Nothing waiting" : `No ${label(status).toLowerCase()} returns`} detail={status === "pending" ? "Returns recorded by staff wait here for the owner's decision." : undefined} />
        ) : (
          rows.map((r) => (
            <View key={r.id} className="mx-inset mb-item rounded-card bg-card p-inset">
              <View className="flex-row items-start justify-between gap-item">
                <View className="flex-1">
                  <Text className="text-[17px] font-semibold text-foreground">{r.customerName ?? "Walk-in customer"}</Text>
                  <Text className="text-[13px] text-muted-foreground">
                    {r.receiptNo} · {dateTime(r.createdAt)}
                  </Text>
                </View>
                <Pill kind={statusKind(r.status)}>{label(r.status)}</Pill>
              </View>
              <Text className="mt-stack text-[15px] text-foreground">{r.reason}</Text>
              <Text className="text-[13px] text-muted-foreground">Recorded by {r.requestedBy || "staff"}</Text>
              <View className="my-stack h-hairline bg-border" />
              {r.items.map((i) => (
                <View key={i.id} className="mb-stack">
                  <Line label={`${i.quantity} × ${i.productName}`} value={money(i.amount)} />
                  <Text className="text-[13px] text-muted-foreground">
                    {i.imei ? `IMEI/Serial ${i.imei} · ` : ""}
                    {label(i.condition)}
                    {i.inspected ? (i.restocked ? " · back in stock" : " · kept out of stock") : ""}
                  </Text>
                  {isAdmin && r.status === "approved" && !i.inspected ? (
                    <View className="mt-stack flex-row gap-stack">
                      <Btn label="Back to stock" kind="tinted" busy={busy === `${i.id}y`} onPress={() => void act(`${i.id}y`, () => inspectReturnedItem({ id: i.id, restock: true }), "Returned to stock")} className="flex-1" />
                      <Btn label="Defective" kind="destructive" busy={busy === `${i.id}n`} onPress={() => void act(`${i.id}n`, () => inspectReturnedItem({ id: i.id, restock: false }), "Marked defective, kept out of stock")} className="flex-1" />
                    </View>
                  ) : null}
                </View>
              ))}
              <Line label={`Refund by ${label(r.refundMethod)}`} value={money(r.refundAmount)} strong />
              {r.decisionNote && r.status !== "pending" ? <Text className="text-[13px] text-muted-foreground">{r.decisionNote}</Text> : null}
              <View className="mt-stack gap-stack">
                {isAdmin && r.status === "pending" ? (
                  <View className="flex-row gap-stack">
                    <Btn label="Approve" busy={busy === `${r.id}a`} onPress={() => void act(`${r.id}a`, () => decideRefund({ id: r.id, approve: true }), "Refund approved")} className="flex-1" />
                    <Btn label="Reject" kind="destructive" busy={busy === `${r.id}r`} onPress={() => void act(`${r.id}r`, () => decideRefund({ id: r.id, approve: false }), "Refund rejected")} className="flex-1" />
                  </View>
                ) : null}
                <Btn label="Open receipt" kind="plain" onPress={() => router.push({ pathname: "/sale/[id]", params: { id: r.saleId } })} />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
