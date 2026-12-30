import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Platform, RefreshControl, ScrollView, View } from "react-native";

import { Stepper } from "@/components/native";
import { Btn, Chips, Failed, Field, Line, ListSkeleton, Pill, Sheet, statusKind, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addPayment, cancelSale, getSale, type GetSaleOutput, requestReturn } from "@/lib/api.gen";
import { Print, Sharing } from "@/lib/native";
import { receiptHtml, receiptText, whatsappNumber } from "@/lib/receipt";
import { useShopSession } from "@/lib/session";
import { dateTime, errorText, label, money, parseAmount, PAYMENT_METHODS, type PaymentMethod, warranty } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

const mono = { fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }) };
const CONDITIONS = [
  { label: "Needs inspection", value: "needs_inspection" },
  { label: "Looks resalable", value: "resalable" },
  { label: "Defective", value: "defective" },
] as const;

export default function SaleScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const { me, isAdmin } = useShopSession();
  const toast = useToast();
  const pad = useScreenPadding();
  const sale = useLoad(() => getSale({ id }), [id]);
  const [sheet, setSheet] = useState<"pay" | "return" | "cancel" | null>(null);
  const s = sale.data;

  const print = async () => {
    if (!s) return;
    if (!Print) return toast.show({ message: "Printing is being added to this phone. Reopen the app in a few minutes." });
    try {
      await Print.printAsync({ html: receiptHtml(s) });
    } catch {
      toast.show({ message: "The receipt was not printed" });
    }
  };

  const sharePdf = async () => {
    if (!s) return;
    if (Platform.OS === "web") return void print();
    if (!Print || !Sharing) return toast.show({ message: "PDF receipts are being added to this phone. Reopen the app in a few minutes." });
    try {
      const file = await Print.printToFileAsync({ html: receiptHtml(s) });
      await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", dialogTitle: `Receipt ${s.receiptNo}`, UTI: "com.adobe.pdf" });
    } catch {
      toast.show({ message: "The PDF could not be made" });
    }
  };

  const whatsapp = async () => {
    if (!s) return;
    const to = s.customer ? whatsappNumber(s.customer.phone) : "";
    try {
      await Linking.openURL(`https://wa.me/${to}?text=${encodeURIComponent(receiptText(s))}`);
    } catch {
      toast.show({ message: "WhatsApp could not be opened on this phone" });
    }
  };

  if (sale.loading) return <View className="flex-1 bg-background pt-item">{<ListSkeleton />}</View>;
  if (!s) return <View className="flex-1 justify-center bg-background">{<Failed message={sale.error ?? "This receipt could not be opened."} onRetry={() => void sale.reload()} />}</View>;

  const returnable = s.status !== "cancelled" && s.items.some((i) => i.quantity - i.returnedQty - i.pendingReturnQty > 0);

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={sale.refreshing} onRefresh={() => void sale.refresh()} />}>
      {fresh ? (
        <View className="mx-inset mb-item rounded-control bg-success/15 p-item" accessibilityRole="alert">
          <Text className="text-[15px] font-semibold text-success">Sale recorded. Stock has been updated.</Text>
        </View>
      ) : null}

      {/* The slip: what the customer takes away, set like the shop's receipt book. */}
      <View className="mx-inset mb-group rounded-card bg-card p-margin" style={{ boxShadow: "0 2px 12px rgba(23, 20, 31, 0.08)" }}>
        <Text className="text-center text-[22px] font-black tracking-wide text-foreground">{s.shop.shopName}</Text>
        {[s.shop.address, s.shop.phone].filter(Boolean).length > 0 ? <Text className="text-center text-[13px] text-muted-foreground">{[s.shop.address, s.shop.phone].filter(Boolean).join(" · ")}</Text> : null}
        <View className="my-item h-hairline bg-border" />
        <View className="flex-row items-start justify-between gap-item">
          <View className="flex-1">
            <Text className="text-[17px] font-bold text-foreground" style={mono}>
              {s.receiptNo}
            </Text>
            <Text className="text-[13px] text-muted-foreground">{dateTime(s.createdAt)}</Text>
          </View>
          <Pill kind={statusKind(s.status)}>{label(s.status)}</Pill>
        </View>
        <Text className="mt-stack text-[15px] text-foreground">{s.customer ? `${s.customer.fullName} · ${s.customer.phone}` : "Walk-in customer"}</Text>
        <Text className="text-[13px] text-muted-foreground">Served by {s.employeeName || "staff"}</Text>
        {s.cancelReason ? <Text className="mt-stack text-[15px] text-destructive">Cancelled: {s.cancelReason}</Text> : null}
        <View className="my-item h-hairline bg-border" />
        {s.items.map((i) => (
          <View key={i.id} className="mb-item">
            <View className="flex-row items-start justify-between gap-item">
              <Text className="flex-1 text-[15px] font-medium text-foreground">{i.productName}</Text>
              <Text className="text-[15px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                {money(i.lineTotal)}
              </Text>
            </View>
            <Text className="text-[13px] text-muted-foreground">
              {i.quantity} × {money(i.unitPrice)}
              {i.discount > 0 ? ` − ${money(i.discount)}` : ""}
              {i.warrantyDays ? ` · ${warranty(i.warrantyDays)}` : ""}
            </Text>
            {i.imei ? (
              <Text className="text-[13px] text-muted-foreground" style={mono}>
                IMEI/Serial {i.imei}
              </Text>
            ) : null}
            {i.returnedQty > 0 ? <Text className="text-[13px] text-destructive">{i.returnedQty} returned</Text> : null}
            {i.pendingReturnQty > 0 ? <Text className="text-[13px] text-warning">{i.pendingReturnQty} waiting for the owner's decision</Text> : null}
          </View>
        ))}
        <View className="mb-stack h-hairline bg-border" />
        <Line label="Subtotal" value={money(s.subtotal)} />
        {s.discount > 0 ? <Line label="Discount" value={`-${money(s.discount)}`} /> : null}
        {s.tax > 0 ? <Line label={`${s.shop.taxName} ${s.shop.taxRate}%`} value={money(s.tax)} /> : null}
        <Line label="Total" value={money(s.total)} strong />
        {s.payments.map((p) => (
          <Line key={p.id} label={`${label(p.method)}${p.reference ? ` · ${p.reference}` : ""}`} value={money(p.amount)} />
        ))}
        <Line label="Amount paid" value={money(s.amountPaid)} />
        {s.balance > 0 ? <Line label="Balance owed" value={money(s.balance)} tone="warning" strong /> : null}
        {s.refundedTotal > 0 ? <Line label="Refunded" value={money(s.refundedTotal)} tone="destructive" /> : null}
        {isAdmin && s.profit !== null && s.status !== "cancelled" ? <Line label="Profit on this sale (only you see this)" value={money(s.profit)} tone="success" /> : null}
        <View className="my-item h-hairline bg-border" />
        <Text className="text-[13px] text-muted-foreground">{s.shop.returnPolicy}</Text>
        <Text className="mt-stack text-center text-[13px] text-foreground">{s.shop.receiptFooter}</Text>
      </View>

      <View className="gap-stack px-inset">
        <Btn label="Send on WhatsApp" icon="paperplane" onPress={() => void whatsapp()} />
        <View className="flex-row gap-stack">
          <Btn label="Print" kind="tinted" icon="printer" onPress={() => void print()} className="flex-1" />
          <Btn label={Platform.OS === "web" ? "Save as PDF" : "Share PDF"} kind="tinted" icon="square.and.arrow.up" onPress={() => void sharePdf()} className="flex-1" />
        </View>
        {s.balance > 0 && s.status !== "cancelled" ? <Btn label={`Take payment · ${money(s.balance)} owed`} kind="tinted" icon="banknote" onPress={() => setSheet("pay")} /> : null}
        {returnable && me?.canProcessReturns ? <Btn label="Return items" kind="tinted" icon="arrow.uturn.left" onPress={() => setSheet("return")} /> : null}
        {isAdmin && s.status === "completed" ? <Btn label="Cancel this sale" kind="destructive" onPress={() => setSheet("cancel")} /> : null}
        {fresh ? <Btn label="New sale" kind="plain" onPress={() => router.back()} /> : null}
      </View>

      <PaySheet sale={s} visible={sheet === "pay"} onClose={() => setSheet(null)} onDone={(next) => (sale.set(next), setSheet(null), toast.show({ message: "Payment recorded" }))} />
      <ReturnSheet sale={s} visible={sheet === "return"} onClose={() => setSheet(null)} onDone={() => (setSheet(null), void sale.reload(), toast.show({ message: isAdmin ? "Return recorded" : "Sent to the owner to approve" }))} />
      <CancelSheet sale={s} visible={sheet === "cancel"} onClose={() => setSheet(null)} onDone={(next) => (sale.set(next), setSheet(null), toast.show({ message: "Sale cancelled, stock restored" }))} />
    </ScrollView>
  );
}

interface SheetProps {
  sale: GetSaleOutput;
  visible: boolean;
  onClose: () => void;
}

function PaySheet({ sale, visible, onClose, onDone }: SheetProps & { onDone: (s: GetSaleOutput) => void }) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    const value = amount === "" ? sale.balance : parseAmount(amount);
    if (value <= 0) return setError("Enter the amount received.");
    setBusy(true);
    setError(null);
    try {
      onDone(await addPayment({ id: sale.id, method, amount: value, reference: reference.trim() }));
      setAmount("");
      setReference("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} title="Take payment" onClose={onClose} onSubmit={() => void submit()} submitLabel="Record" busy={busy} error={error}>
      <Text className="mb-item text-[15px] text-muted-foreground">{money(sale.balance)} is owed on this receipt.</Text>
      <Chips options={PAYMENT_METHODS} value={method} onChange={setMethod} wrap />
      <Field label="Amount received (GH₵)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={sale.balance.toFixed(2)} />
      {method === "cash" ? null : <Field label="Reference" value={reference} onChangeText={setReference} placeholder="Transaction ID" autoCapitalize="characters" autoCorrect={false} />}
    </Sheet>
  );
}

function ReturnSheet({ sale, visible, onClose, onDone }: SheetProps & { onDone: () => void }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [condition, setCondition] = useState<Record<string, (typeof CONDITIONS)[number]["value"]>>({});
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = sale.items.map((i) => ({ ...i, left: i.quantity - i.returnedQty - i.pendingReturnQty })).filter((i) => i.left > 0);

  const submit = async () => {
    const chosen = items.filter((i) => (qty[i.id] ?? 0) > 0);
    if (chosen.length === 0) return setError("Choose what the customer is returning.");
    if (reason.trim().length < 3) return setError("Give the reason for the return.");
    setBusy(true);
    setError(null);
    try {
      await requestReturn({
        saleId: sale.id,
        reason: reason.trim(),
        refundMethod: method,
        items: chosen.map((i) => ({ saleItemId: i.id, quantity: qty[i.id] ?? 1, condition: condition[i.id] ?? "needs_inspection" })),
      });
      setQty({});
      setReason("");
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} title="Return items" onClose={onClose} onSubmit={() => void submit()} submitLabel="Record" busy={busy} error={error}>
      <Text className="mb-item text-[15px] text-muted-foreground">Returned items stay out of stock until the owner has inspected them.</Text>
      {items.map((i) => (
        <View key={i.id} className="mb-item rounded-card bg-card p-inset">
          <Text className="text-[17px] text-foreground">{i.productName}</Text>
          {i.imei ? (
            <Text className="mb-stack text-[13px] text-muted-foreground" style={mono}>
              IMEI/Serial {i.imei}
            </Text>
          ) : null}
          <Stepper label="Returning" value={qty[i.id] ?? 0} min={0} max={i.left} onChange={(v) => setQty((q) => ({ ...q, [i.id]: v }))} format={(v) => `${v} of ${i.left}`} />
          {(qty[i.id] ?? 0) > 0 ? (
            <View className="mt-item">
              <Chips options={CONDITIONS} value={condition[i.id] ?? "needs_inspection"} onChange={(v) => setCondition((k) => ({ ...k, [i.id]: v }))} wrap />
            </View>
          ) : null}
        </View>
      ))}
      <Field label="Reason for the return" value={reason} onChangeText={setReason} placeholder="Faulty screen, wrong model…" multiline />
      <Text className="mb-stack px-inline text-[15px] font-medium text-foreground">Refund by</Text>
      <Chips options={PAYMENT_METHODS} value={method} onChange={setMethod} wrap />
    </Sheet>
  );
}

function CancelSheet({ sale, visible, onClose, onDone }: SheetProps & { onDone: (s: GetSaleOutput) => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (reason.trim().length < 3) return setError("Give a reason for cancelling.");
    setBusy(true);
    setError(null);
    try {
      onDone(await cancelSale({ id: sale.id, reason: reason.trim() }));
      setReason("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} title="Cancel sale" onClose={onClose} onSubmit={() => void submit()} submitLabel="Cancel sale" busy={busy} error={error}>
      <Text className="mb-item text-[15px] text-muted-foreground">
        Receipt {sale.receiptNo} stays in the records marked as cancelled, and every item goes back into stock. This cannot be undone.
      </Text>
      <Field label="Reason" value={reason} onChangeText={setReason} placeholder="Entered by mistake, customer changed their mind…" multiline />
    </Sheet>
  );
}
