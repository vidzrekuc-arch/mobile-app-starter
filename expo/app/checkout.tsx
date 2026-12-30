import * as Crypto from "expo-crypto";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";

import { Stepper } from "@/components/native";
import { Btn, Chips, Empty, Field, Icon, Line, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { createCustomer, createSale, listCustomers, type ListCustomersOutput } from "@/lib/api.gen";
import { linePrice, lineTotal, useCart } from "@/lib/cart";
import { success } from "@/lib/haptics";
import { useShopSession } from "@/lib/session";
import { errorText, isAccessError, money, parseAmount, PAYMENT_METHODS, type PaymentMethod } from "@/lib/shop";
import { useThemeColors } from "@/lib/theme";

type Customer = { id: string; fullName: string; phone: string };
interface Pay {
  id: number;
  method: PaymentMethod;
  amount: string;
  reference: string;
}

export default function Checkout() {
  const cart = useCart();
  const { me, refresh } = useShopSession();
  const c = useThemeColors();
  const pad = useScreenPadding();
  // One reference per checkout: a second tap or a retry returns the same sale instead of recording another.
  const [clientRef] = useState(() => Crypto.randomUUID());
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [pickingCustomer, setPickingCustomer] = useState(false);
  const [discountText, setDiscountText] = useState("");
  const [pays, setPays] = useState<Pay[]>([{ id: 1, method: "cash", amount: "", reference: "" }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shop = me?.shop;
  const canDiscount = me?.canGiveDiscounts ?? false;
  const subtotal = cart.subtotal;
  const lineDiscounts = cart.lines.reduce((t, l) => t + l.discount, 0);
  const discount = Math.min(parseAmount(discountText) + lineDiscounts, subtotal);
  const tax = shop?.taxEnabled ? Math.round((subtotal - discount) * shop.taxRate) / 100 : 0;
  const total = Math.round((subtotal - discount + tax) * 100) / 100;

  // With one payment and nothing typed, the customer pays the whole amount that way.
  const amounts = useMemo(() => pays.map((p, i) => (pays.length === 1 && p.amount === "" && i === 0 ? total : parseAmount(p.amount))), [pays, total]);
  const paid = Math.round(amounts.reduce((t, a) => t + a, 0) * 100) / 100;
  const balance = Math.round((total - paid) * 100) / 100;

  useEffect(() => {
    if (cart.lines.length === 0 && !busy) setError(null);
  }, [cart.lines.length, busy]);

  const complete = async () => {
    setError(null);
    if (balance < 0) return setError(`The payments add up to ${money(-balance)} more than the total.`);
    if (balance > 0 && !shop?.allowCreditSales) return setError(`${money(balance)} is still to be paid. Part payments are switched off.`);
    if (balance > 0 && !customer) return setError("Add the customer before leaving a balance.");
    setBusy(true);
    try {
      const sale = await createSale({
        clientRef,
        customerId: customer?.id ?? null,
        discount: Math.min(parseAmount(discountText), subtotal - lineDiscounts),
        items: cart.lines.map((l) => ({ productId: l.product.id, unitId: l.unit?.id ?? null, quantity: l.quantity, discount: l.discount })),
        payments: pays.map((p, i) => ({ method: p.method, amount: amounts[i] ?? 0, reference: p.reference.trim() })).filter((p) => p.amount > 0),
      });
      success();
      cart.clear();
      router.replace({ pathname: "/sale/[id]", params: { id: sale.id, fresh: "1" } });
    } catch (e) {
      setError(errorText(e, "The sale was not recorded. Check your connection and try again; it will not be charged twice."));
      if (isAccessError(e)) void refresh();
    } finally {
      setBusy(false);
    }
  };

  if (cart.lines.length === 0) {
    return (
      <View className="flex-1 justify-center bg-background">
        <Empty title="The cart is empty" detail="Add products on the Sell screen first." action={{ label: "Back to Sell", onPress: () => router.back() }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={pad}>
        <Section title="Cart">
          {cart.lines.map((l, i) => (
            <View key={l.key}>
              <View className="gap-stack px-inset py-item">
                <View className="flex-row items-start gap-item">
                  <View className="flex-1">
                    <Text className="text-[17px] leading-[22px] text-foreground">{l.product.name}</Text>
                    {l.unit ? (
                      <Text className="text-[13px] text-muted-foreground" style={{ fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }) }}>
                        {l.unit.imei1 ? `IMEI ${l.unit.imei1}` : `S/N ${l.unit.serialNumber ?? ""}`}
                      </Text>
                    ) : (
                      <Text className="text-[15px] text-muted-foreground">{money(linePrice(l))} each</Text>
                    )}
                  </View>
                  <Text className="text-[17px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                    {money(lineTotal(l))}
                  </Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${l.product.name}`} onPress={() => cart.remove(l.key)} className="-mr-stack -mt-stack min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
                    <Icon name="xmark.circle" size={22} color={c.mutedForeground} />
                  </Pressable>
                </View>
                {l.unit ? null : <Stepper label="Quantity" value={l.quantity} min={1} max={l.product.quantity} onChange={(v) => cart.setQuantity(l.key, v)} />}
                {canDiscount ? (
                  <View className="flex-row items-center gap-item">
                    <Text className="flex-1 text-[15px] text-muted-foreground">Discount on this item</Text>
                    <TextInput
                      accessibilityLabel={`Discount on ${l.product.name}`}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor={c.mutedForeground}
                      defaultValue={l.discount ? String(l.discount) : ""}
                      onChangeText={(t) => cart.setDiscount(l.key, Math.min(parseAmount(t), linePrice(l) * l.quantity))}
                      className="min-h-[44px] w-[120px] rounded-control bg-input px-item text-right text-[17px] text-foreground"
                    />
                  </View>
                ) : null}
              </View>
              {i === cart.lines.length - 1 ? null : <View className="ml-inset h-hairline bg-border" />}
            </View>
          ))}
        </Section>

        <Section title="Customer">
          <Row
            icon="person"
            title={customer ? customer.fullName : "Walk-in customer"}
            subtitle={customer ? customer.phone : "Add a name and number for the receipt and warranty"}
            onPress={() => setPickingCustomer(true)}
            chevron
            last
          />
        </Section>

        {canDiscount ? (
          <View className="mb-group px-inset">
            <Field label="Discount on the whole sale (GH₵)" value={discountText} onChangeText={setDiscountText} keyboardType="decimal-pad" placeholder="0.00" />
          </View>
        ) : null}

        <Section title="Payment" action={pays.length < 4 ? { label: "Split payment", onPress: () => setPays((p) => [...p.map((x, i) => (i === 0 && x.amount === "" && p.length === 1 ? { ...x, amount: "" } : x)), { id: Date.now(), method: "mtn_momo", amount: "", reference: "" }]) } : undefined}>
          {pays.map((p, i) => (
            <View key={p.id} className="px-inset pt-item">
              <View className="-mx-inset">
                <Chips options={PAYMENT_METHODS} value={p.method} onChange={(method) => setPays((all) => all.map((x) => (x.id === p.id ? { ...x, method } : x)))} />
              </View>
              <View className="flex-row gap-item">
                <View className="flex-1">
                  <Field
                    label="Amount (GH₵)"
                    value={p.amount}
                    onChangeText={(amount) => setPays((all) => all.map((x) => (x.id === p.id ? { ...x, amount } : x)))}
                    keyboardType="decimal-pad"
                    placeholder={pays.length === 1 ? total.toFixed(2) : "0.00"}
                  />
                </View>
                {p.method === "cash" ? null : (
                  <View className="flex-1">
                    <Field label="Reference" value={p.reference} onChangeText={(reference) => setPays((all) => all.map((x) => (x.id === p.id ? { ...x, reference } : x)))} placeholder="Transaction ID" autoCapitalize="characters" autoCorrect={false} />
                  </View>
                )}
              </View>
              {pays.length > 1 ? <Btn label="Remove this payment" kind="plain" onPress={() => setPays((all) => all.filter((x) => x.id !== p.id))} className="mb-stack" /> : null}
              {i === pays.length - 1 ? null : <View className="h-hairline bg-border" />}
            </View>
          ))}
        </Section>

        <View className="mb-item px-margin">
          <Line label="Subtotal" value={money(subtotal)} />
          {discount > 0 ? <Line label="Discount" value={`-${money(discount)}`} /> : null}
          {tax > 0 ? <Line label={`${shop?.taxName ?? "Tax"} ${shop?.taxRate ?? 0}%`} value={money(tax)} /> : null}
          <Line label="Total" value={money(total)} strong />
          <Line label="Paid now" value={money(paid)} />
          {balance > 0 ? <Line label="Balance left to pay" value={money(balance)} tone="warning" strong /> : null}
          {balance < 0 ? <Line label="Over the total by" value={money(-balance)} tone="destructive" strong /> : null}
        </View>

        {error ? (
          <View className="mx-inset mb-item rounded-control bg-destructive/10 p-item" accessibilityRole="alert">
            <Text className="text-[15px] text-destructive">{error}</Text>
          </View>
        ) : null}
        <View className="px-inset">
          <Btn label={`Complete sale · ${money(total)}`} onPress={() => void complete()} busy={busy} />
        </View>
      </ScrollView>
      <CustomerPicker visible={pickingCustomer} onClose={() => setPickingCustomer(false)} onPick={(next) => (setCustomer(next), setPickingCustomer(false))} current={customer} />
    </KeyboardAvoidingView>
  );
}

function CustomerPicker({ visible, onClose, onPick, current }: { visible: boolean; onClose: () => void; onPick: (c: Customer | null) => void; current: Customer | null }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<ListCustomersOutput["customers"]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      listCustomers({ q: q.trim() || undefined })
        .then((r) => setFound(r.customers.slice(0, 8)))
        .catch(() => setFound([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, visible]);

  const add = async () => {
    setError(null);
    if (!name.trim()) return setError("Enter the customer's name.");
    if (phone.replace(/\D/g, "").length < 9) return setError("Enter the customer's phone number.");
    setBusy(true);
    try {
      onPick(await createCustomer({ fullName: name.trim(), phone: phone.trim() }));
      setName("");
      setPhone("");
    } catch (e) {
      setError(errorText(e) === "Already exists" ? "A customer with that phone number is already saved. Search for them above." : errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} title="Customer" onClose={onClose} error={error}>
      <Field label="Find a customer" value={q} onChangeText={setQ} placeholder="Name or phone number" autoCorrect={false} />
      {found.length > 0 ? (
        <View className="mb-margin overflow-hidden rounded-card bg-card">
          {found.map((f, i) => (
            <Row key={f.id} title={f.fullName} subtitle={f.phone} right={f.balance > 0 ? money(f.balance) : undefined} rightDetail={f.balance > 0 ? "owing" : undefined} rightTone="warning" onPress={() => onPick({ id: f.id, fullName: f.fullName, phone: f.phone })} last={i === found.length - 1} />
          ))}
        </View>
      ) : null}
      <Text className="mb-stack px-inline text-[15px] font-semibold text-muted-foreground">New customer</Text>
      <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" textContentType="name" />
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="024 000 0000" />
      <Btn label="Add customer" onPress={() => void add()} busy={busy} />
      {current ? <Btn label="Sell without a customer" kind="plain" onPress={() => onPick(null)} className="mt-stack" /> : null}
    </Sheet>
  );
}
