import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { Btn, Chips, Failed, Field, Line, ListSkeleton, Pill, Row, Section, Sheet, statusKind, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getUnit, setUnitStatus } from "@/lib/api.gen";
import { dateTime, errorText, label, money, warranty } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

const STATUSES = [
  { label: "In stock", value: "in_stock" },
  { label: "Reserved", value: "reserved" },
  { label: "Returned", value: "returned" },
  { label: "Defective", value: "defective" },
  { label: "Under repair", value: "under_repair" },
] as const;

export default function UnitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pad = useScreenPadding();
  const toast = useToast();
  const data = useLoad(() => getUnit({ id }), [id]);
  const [changing, setChanging] = useState(false);
  const [status, setStatus] = useState<(typeof STATUSES)[number]["value"]>("in_stock");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (data.loading) return <View className="flex-1 bg-background pt-item">{<ListSkeleton />}</View>;
  if (!data.data) return <View className="flex-1 justify-center bg-background">{<Failed message={data.error ?? "This device could not be opened."} onRetry={() => void data.reload()} />}</View>;
  const { unit: u, history, supplierName, receiptNo, customerName } = data.data;

  const save = async () => {
    setError(null);
    if (note.trim().length < 3) return setError("Say why the status is changing.");
    setBusy(true);
    try {
      await setUnitStatus({ id, status, note: note.trim() });
      setChanging(false);
      setNote("");
      void data.reload();
      toast.show({ message: `Marked as ${label(status).toLowerCase()}` });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={() => void data.refresh()} />}>
      <View className="mb-group px-margin">
        <Text className="text-[22px] font-bold text-foreground">{u.productName}</Text>
        <Text className="mb-stack text-[15px] text-muted-foreground">{[u.storage, u.colour].filter(Boolean).join(" · ")}</Text>
        <Pill kind={statusKind(u.status)}>{label(u.status)}</Pill>
      </View>
      <View className="mb-group px-margin">
        {u.imei1 ? <Line label="IMEI 1" value={u.imei1} strong /> : null}
        {u.imei2 ? <Line label="IMEI 2" value={u.imei2} /> : null}
        {u.serialNumber ? <Line label="Serial number" value={u.serialNumber} /> : null}
        <Line label="Cost price" value={money(u.purchasePrice)} />
        <Line label="Selling price" value={u.sellingPrice === null ? "Product price" : money(u.sellingPrice)} />
        <Line label="Warranty" value={warranty(u.warrantyDays)} />
        <Line label="Supplier" value={supplierName ?? "Not recorded"} />
        <Line label="Received" value={dateTime(u.receivedAt)} />
        {u.soldAt ? <Line label="Sold" value={dateTime(u.soldAt)} /> : null}
        {customerName ? <Line label="Customer" value={customerName} /> : null}
      </View>
      <View className="mb-group gap-stack px-inset">
        {u.saleId ? <Btn label={`Open receipt ${receiptNo ?? ""}`} kind="tinted" icon="doc.text" onPress={() => router.push({ pathname: "/sale/[id]", params: { id: u.saleId as string } })} /> : null}
        {u.status === "sold" ? null : <Btn label="Change status" kind="tinted" onPress={() => (setStatus(u.status === "in_stock" ? "reserved" : "in_stock"), setChanging(true))} />}
      </View>
      <Section title="History">
        {history.map((h, i) => (
          <Row
            key={h.id}
            title={h.event === "status_changed" ? `${label(h.fromStatus)} to ${label(h.toStatus)}` : label(h.event)}
            subtitle={h.note}
            code={`${dateTime(h.createdAt)}${h.userName ? ` · ${h.userName}` : ""}`}
            last={i === history.length - 1}
          />
        ))}
      </Section>
      <Sheet visible={changing} title="Change status" onClose={() => setChanging(false)} onSubmit={() => void save()} busy={busy} error={error}>
        <Chips options={STATUSES.filter((s) => s.value !== u.status)} value={status} onChange={setStatus} wrap />
        <Field label="Reason" value={note} onChangeText={setNote} placeholder="Held for a customer, screen fault found…" multiline />
        <Text className="text-[13px] text-muted-foreground">Only devices marked In stock can be sold.</Text>
      </Sheet>
    </ScrollView>
  );
}
