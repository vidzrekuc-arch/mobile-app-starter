import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { Scanner } from "@/components/shop/Scanner";
import { Btn, Chips, Field, Icon, Line, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getProduct, listProducts, type ListProductsOutput, listSuppliers, receiveStock } from "@/lib/api.gen";
import { errorText, money, parseAmount } from "@/lib/shop";
import { useThemeColors } from "@/lib/theme";

type Product = ListProductsOutput["products"][number];
interface Unit {
  key: number;
  imei1: string;
  imei2: string;
  serialNumber: string;
}
interface Entry {
  product: Product;
  quantity: string;
  unitCost: string;
  units: Unit[];
}

const digits = (s: string) => s.replace(/\D/g, "");

export default function ReceiveScreen() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const pad = useScreenPadding();
  const toast = useToast();
  const c = useThemeColors();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [suppliers, setSuppliers] = useState<{ label: string; value: string }[]>([]);
  const [supplier, setSupplier] = useState("none");
  const [reference, setReference] = useState("");
  const [paid, setPaid] = useState("");
  const [picking, setPicking] = useState(false);
  const [scanFor, setScanFor] = useState<{ entry: number; unit: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addEntry = (product: Product) =>
    setEntries((prev) =>
      prev.some((e) => e.product.id === product.id)
        ? prev
        : [...prev, { product, quantity: "", unitCost: product.purchasePrice ? String(product.purchasePrice) : "", units: product.trackSerial ? [{ key: Date.now(), imei1: "", imei2: "", serialNumber: "" }] : [] }],
    );

  useEffect(() => {
    listSuppliers()
      .then((r) => setSuppliers(r.suppliers.map((s) => ({ label: s.name, value: s.id }))))
      .catch(() => {});
    if (productId) getProduct({ id: productId }).then(addEntry).catch(() => {});
  }, [productId]);

  const patch = (i: number, next: Partial<Entry>) => setEntries((prev) => prev.map((e, j) => (j === i ? { ...e, ...next } : e)));
  const patchUnit = (i: number, k: number, next: Partial<Unit>) => setEntries((prev) => prev.map((e, j) => (j === i ? { ...e, units: e.units.map((u, m) => (m === k ? { ...u, ...next } : u)) } : e)));
  const count = (e: Entry) => (e.product.trackSerial ? e.units.filter((u) => u.imei1 || u.serialNumber).length : Math.round(parseAmount(e.quantity)));
  const total = entries.reduce((t, e) => t + count(e) * parseAmount(e.unitCost), 0);

  const save = async () => {
    setError(null);
    if (entries.length === 0) return setError("Add at least one product.");
    const seen = new Set<string>();
    for (const e of entries) {
      if (count(e) < 1) return setError(e.product.trackSerial ? `Enter the IMEI or serial number of each ${e.product.name}.` : `Enter how many ${e.product.name} arrived.`);
      for (const u of e.units) {
        for (const imei of [digits(u.imei1), digits(u.imei2)]) {
          if (!imei) continue;
          if (imei.length !== 15) return setError(`IMEI ${imei} must be 15 digits.`);
          if (seen.has(imei)) return setError(`IMEI ${imei} is entered twice.`);
          seen.add(imei);
        }
      }
    }
    setBusy(true);
    try {
      await receiveStock({
        supplierId: supplier === "none" ? null : supplier,
        reference: reference.trim(),
        ...(paid === "" ? {} : { amountPaid: parseAmount(paid) }),
        items: entries.map((e) => ({
          productId: e.product.id,
          unitCost: parseAmount(e.unitCost),
          ...(e.product.trackSerial
            ? { units: e.units.filter((u) => u.imei1 || u.serialNumber).map((u) => ({ imei1: digits(u.imei1), imei2: digits(u.imei2), serialNumber: u.serialNumber.trim() })) }
            : { quantity: count(e) }),
        })),
      });
      toast.show({ message: "Stock received and recorded" });
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={pad}>
        {entries.map((e, i) => (
          <View key={e.product.id} className="mx-inset mb-item rounded-card bg-card p-inset">
            <View className="mb-stack flex-row items-start gap-item">
              <Text className="flex-1 text-[17px] font-semibold text-foreground">{e.product.name}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${e.product.name}`} onPress={() => setEntries((prev) => prev.filter((_, j) => j !== i))} className="-mr-stack -mt-stack min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
                <Icon name="xmark.circle" size={22} color={c.mutedForeground} />
              </Pressable>
            </View>
            <View className="flex-row gap-item">
              <View className="flex-1">
                <Field label="Cost each (GH₵)" value={e.unitCost} onChangeText={(unitCost) => patch(i, { unitCost })} keyboardType="decimal-pad" placeholder="0.00" />
              </View>
              {e.product.trackSerial ? null : (
                <View className="flex-1">
                  <Field label="Quantity" value={e.quantity} onChangeText={(quantity) => patch(i, { quantity })} keyboardType="number-pad" placeholder="0" />
                </View>
              )}
            </View>
            {e.units.map((u, k) => (
              <View key={u.key} className="mb-stack rounded-control bg-background p-item">
                <View className="mb-stack flex-row items-center justify-between">
                  <Text className="text-[15px] font-semibold text-muted-foreground">Device {k + 1}</Text>
                  <View className="flex-row">
                    <Pressable accessibilityRole="button" accessibilityLabel={`Scan IMEI for device ${k + 1}`} onPress={() => setScanFor({ entry: i, unit: k })} className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
                      <Icon name="barcode.viewfinder" size={24} color={c.primary} />
                    </Pressable>
                    {e.units.length > 1 ? (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Remove device ${k + 1}`} onPress={() => patch(i, { units: e.units.filter((_, m) => m !== k) })} className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
                        <Icon name="trash" size={20} color={c.destructive} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                <Field label="IMEI 1" value={u.imei1} onChangeText={(imei1) => patchUnit(i, k, { imei1 })} keyboardType="number-pad" maxLength={17} mono placeholder="15 digits" error={u.imei1 && digits(u.imei1).length !== 15 ? `${digits(u.imei1).length} of 15 digits` : null} />
                <Field label="IMEI 2 (if dual SIM)" value={u.imei2} onChangeText={(imei2) => patchUnit(i, k, { imei2 })} keyboardType="number-pad" maxLength={17} mono placeholder="Optional" />
                <Field label="Serial number" value={u.serialNumber} onChangeText={(serialNumber) => patchUnit(i, k, { serialNumber })} autoCapitalize="characters" autoCorrect={false} mono placeholder="Optional for phones" />
              </View>
            ))}
            {e.product.trackSerial ? <Btn label="Add another device" kind="tinted" icon="plus" onPress={() => patch(i, { units: [...e.units, { key: Date.now(), imei1: "", imei2: "", serialNumber: "" }] })} /> : null}
          </View>
        ))}
        <View className="mb-group px-inset">
          <Btn label={entries.length ? "Add another product" : "Choose a product"} kind={entries.length ? "tinted" : "primary"} icon="plus" onPress={() => setPicking(true)} />
        </View>

        <View className="px-inset">
          <Text className="mb-stack px-inline text-[15px] font-medium text-foreground">Supplier</Text>
        </View>
        <Chips options={[{ label: "Not recorded", value: "none" }, ...suppliers]} value={supplier} onChange={setSupplier} />
        <View className="px-inset">
          <Field label="Invoice or waybill number" value={reference} onChangeText={setReference} autoCapitalize="characters" autoCorrect={false} placeholder="Optional" />
          <Field label="Amount paid to the supplier (GH₵)" value={paid} onChangeText={setPaid} keyboardType="decimal-pad" placeholder={total.toFixed(2)} hint="Leave empty if paid in full. Anything less is kept as a balance you owe." />
        </View>
        <View className="mb-item px-margin">
          <Line label="Total cost" value={money(total)} strong />
        </View>
        {error ? (
          <View className="mx-inset mb-item rounded-control bg-destructive/10 p-item" accessibilityRole="alert">
            <Text className="text-[15px] text-destructive">{error}</Text>
          </View>
        ) : null}
        <View className="px-inset">
          <Btn label="Receive into stock" onPress={() => void save()} busy={busy} disabled={entries.length === 0} />
        </View>
      </ScrollView>
      <ProductPicker visible={picking} onClose={() => setPicking(false)} onPick={(p) => (addEntry(p), setPicking(false))} />
      <Scanner
        visible={scanFor !== null}
        title="Scan the IMEI"
        onClose={() => setScanFor(null)}
        onCode={(code) => {
          if (scanFor) patchUnit(scanFor.entry, scanFor.unit, digits(code).length === 15 ? { imei1: digits(code) } : { serialNumber: code });
          setScanFor(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

function ProductPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (p: Product) => void }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Product[]>([]);
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      listProducts({ q: q.trim() || undefined })
        .then((r) => setFound(r.products.slice(0, 30)))
        .catch(() => setFound([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, visible]);
  return (
    <Sheet visible={visible} title="Choose a product" onClose={onClose}>
      <Field label="Search" value={q} onChangeText={setQ} placeholder="Name, brand or code" autoCorrect={false} />
      {found.length === 0 ? (
        <Text className="text-[15px] text-muted-foreground">No product matches. Add it first from the Stock screen.</Text>
      ) : (
        <Section className="-mx-inset">
          {found.map((p, i) => (
            <Row key={p.id} title={p.name} subtitle={p.trackSerial ? "Tracked by IMEI" : `${p.quantity} in stock`} onPress={() => onPick(p)} last={i === found.length - 1} />
          ))}
        </Section>
      )}
    </Sheet>
  );
}
