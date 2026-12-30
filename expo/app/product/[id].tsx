import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, RefreshControl, ScrollView, View } from "react-native";

import { ProductForm } from "@/components/shop/ProductForm";
import { Btn, Chips, Confirm, Failed, Field, Line, ListSkeleton, Pill, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { adjustStock, deleteProduct, getProduct, listMovements, searchUnits } from "@/lib/api.gen";
import { dateTime, errorText, label, money, parseAmount, warranty } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

const KINDS = [
  { label: "Add (count correction)", value: "add" },
  { label: "Remove (count correction)", value: "remove" },
  { label: "Damaged or defective", value: "damaged" },
  { label: "Returned to supplier", value: "supplier_return" },
] as const;

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pad = useScreenPadding();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const data = useLoad(async () => {
    const product = await getProduct({ id });
    const [moves, units] = await Promise.all([listMovements({ productId: id }), product.trackSerial ? searchUnits({ productId: id }) : Promise.resolve({ units: [] })]);
    return { product, moves: moves.movements.slice(0, 12), units: units.units };
  }, [id]);

  if (data.loading) return <View className="flex-1 bg-background pt-item">{<ListSkeleton />}</View>;
  if (!data.data) return <View className="flex-1 justify-center bg-background">{<Failed message={data.error ?? "This product could not be opened."} onRetry={() => void data.reload()} />}</View>;
  const { product: p, moves, units } = data.data;

  const remove = async () => {
    setBusy(true);
    try {
      const r = await deleteProduct({ id });
      setRemoving(false);
      toast.show({ message: r.deleted ? "Product deleted" : "Taken off sale; its history is kept" });
      router.back();
    } catch (e) {
      setRemoving(false);
      toast.show({ message: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={() => void data.refresh()} />}>
      <View className="mb-group px-margin">
        <Text className="text-[28px] font-bold leading-[34px] text-foreground">{p.name}</Text>
        <Text className="mb-stack text-[15px] text-muted-foreground">{[p.brand, p.model, p.storage, p.ram, p.colour, label(p.condition)].filter(Boolean).join(" · ")}</Text>
        <View className="flex-row flex-wrap gap-stack">
          <Pill kind={p.quantity === 0 ? "destructive" : p.quantity <= p.minStock ? "warning" : "success"}>{p.quantity === 0 ? "Out of stock" : `${p.quantity} in stock`}</Pill>
          {p.status === "inactive" ? <Pill>Not on sale</Pill> : null}
          {p.trackSerial ? <Pill kind="primary">Tracked by IMEI</Pill> : null}
        </View>
      </View>

      <View className="mb-group gap-stack px-inset">
        <Btn label="Receive more" icon="tray.and.arrow.down" onPress={() => router.push({ pathname: "/receive", params: { productId: id } })} />
        <View className="flex-row gap-stack">
          <Btn label="Edit" kind="tinted" icon="pencil" onPress={() => setEditing(true)} className="flex-1" />
          {p.trackSerial ? null : <Btn label="Adjust stock" kind="tinted" icon="slider.horizontal.3" onPress={() => setAdjusting(true)} className="flex-1" />}
        </View>
      </View>

      <View className="mb-group px-margin">
        <Line label="Selling price" value={money(p.sellingPrice)} strong />
        <Line label="Cost price" value={money(p.purchasePrice)} />
        {p.wholesalePrice ? <Line label="Wholesale price" value={money(p.wholesalePrice)} /> : null}
        <Line label="Margin per item" value={money(p.sellingPrice - p.purchasePrice)} tone="success" />
        <Line label="Minimum stock" value={String(p.minStock)} />
        <Line label="Warranty" value={warranty(p.warrantyDays)} />
        <Line label="Barcode" value={p.barcode ?? "None"} />
        <Line label="Product code" value={p.sku} />
        <Line label="Added" value={dateTime(p.createdAt)} />
        {p.description ? <Text className="mt-stack text-[15px] text-muted-foreground">{p.description}</Text> : null}
      </View>

      {p.trackSerial ? (
        <Section title="Devices">
          {units.length === 0 ? (
            <Text className="p-inset text-[15px] text-muted-foreground">No devices received yet. Receive stock to record each IMEI.</Text>
          ) : (
            units.map((u, i) => (
              <Row
                key={u.id}
                title={[u.storage, u.colour].filter(Boolean).join(" · ") || "Device"}
                code={u.imei1 ? `IMEI ${u.imei1}` : `S/N ${u.serialNumber ?? ""}`}
                right={label(u.status)}
                rightTone={u.status === "in_stock" ? "success" : u.status === "sold" ? "muted" : "warning"}
                onPress={() => router.push({ pathname: "/unit/[id]", params: { id: u.id } })}
                chevron
                last={i === units.length - 1}
              />
            ))
          )}
        </Section>
      ) : null}

      <Section title="Stock history">
        {moves.length === 0 ? (
          <Text className="p-inset text-[15px] text-muted-foreground">No stock has moved yet.</Text>
        ) : (
          moves.map((m, i) => (
            <Row
              key={m.id}
              title={label(m.type)}
              subtitle={m.reason}
              code={`${dateTime(m.createdAt)}${m.userName ? ` · ${m.userName}` : ""}`}
              right={m.quantity > 0 ? `+${m.quantity}` : String(m.quantity)}
              rightDetail={`${m.balanceAfter} left`}
              rightTone={m.quantity > 0 ? "success" : m.quantity < 0 ? "destructive" : "muted"}
              last={i === moves.length - 1}
            />
          ))
        )}
      </Section>

      <View className="px-inset">
        <Btn label="Delete product" kind="destructive" onPress={() => setRemoving(true)} />
      </View>

      <ProductForm visible={editing} product={p} onClose={() => setEditing(false)} onSaved={() => (setEditing(false), void data.reload(), toast.show({ message: "Product saved" }))} />
      <AdjustSheet visible={adjusting} productId={id} quantity={p.quantity} onClose={() => setAdjusting(false)} onDone={() => (setAdjusting(false), void data.reload(), toast.show({ message: "Stock updated and recorded" }))} />
      <Confirm
        visible={removing}
        title={`Delete ${p.name}?`}
        message="A product that has been received or sold is taken off sale instead, so its records stay complete."
        confirmLabel="Delete"
        destructive
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(false)}
      />
    </ScrollView>
  );
}

function AdjustSheet({ visible, productId, quantity, onClose, onDone }: { visible: boolean; productId: string; quantity: number; onClose: () => void; onDone: () => void }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("add");
  const [count, setCount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = Math.round(parseAmount(count));
  const after = kind === "add" ? quantity + n : quantity - n;
  const submit = async () => {
    setError(null);
    if (n < 1) return setError("Enter how many.");
    if (after < 0) return setError(`There are only ${quantity} in stock.`);
    if (reason.trim().length < 3) return setError("Every stock change needs a reason.");
    setBusy(true);
    try {
      await adjustStock({ productId, change: kind === "add" ? n : -n, type: kind === "add" || kind === "remove" ? "adjustment" : kind, reason: reason.trim() });
      setCount("");
      setReason("");
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} title="Adjust stock" onClose={onClose} onSubmit={() => void submit()} busy={busy} error={error}>
      <Chips options={KINDS} value={kind} onChange={setKind} wrap />
      <Field label="How many" value={count} onChangeText={setCount} keyboardType="number-pad" hint={n > 0 ? `Stock goes from ${quantity} to ${after}.` : `${quantity} in stock now.`} />
      <Field label="Reason" value={reason} onChangeText={setReason} placeholder="Counted the shelf, cracked in transit…" multiline />
      {Platform.OS === "web" ? null : <Text className="text-[13px] text-muted-foreground">The change is saved in the stock history with your name.</Text>}
    </Sheet>
  );
}
