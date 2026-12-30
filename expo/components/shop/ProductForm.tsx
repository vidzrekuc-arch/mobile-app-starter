import { useEffect, useState } from "react";
import { View } from "react-native";

import { Toggle } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { createProduct, type GetProductOutput, listCategories, listSuppliers, updateProduct } from "@/lib/api.gen";
import { errorText, parseAmount } from "@/lib/shop";

import { Scanner } from "./Scanner";
import { Btn, Chips, Field, Sheet } from "./ui";

const CONDITIONS = [
  { label: "New", value: "new" },
  { label: "Used", value: "used" },
  { label: "Refurbished", value: "refurbished" },
] as const;

const blank = {
  name: "",
  brand: "",
  model: "",
  categoryId: "",
  description: "",
  purchasePrice: "",
  sellingPrice: "",
  wholesalePrice: "",
  barcode: "",
  sku: "",
  minStock: "1",
  supplierId: "none",
  warrantyMonths: "",
  storage: "",
  colour: "",
  ram: "",
  condition: "new" as (typeof CONDITIONS)[number]["value"],
  trackSerial: false,
  active: true,
};

interface Props {
  visible: boolean;
  product?: GetProductOutput | null;
  onClose: () => void;
  onSaved: (product: GetProductOutput) => void;
}

export function ProductForm({ visible, product, onClose, onSaved }: Props) {
  const [f, setF] = useState(blank);
  const [categories, setCategories] = useState<{ label: string; value: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ label: string; value: string }[]>([]);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof blank>(key: K, value: (typeof blank)[K]) => setF((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    if (!visible) return;
    setError(null);
    setF(
      product
        ? {
            name: product.name,
            brand: product.brand,
            model: product.model,
            categoryId: product.categoryId,
            description: product.description,
            purchasePrice: product.purchasePrice ? String(product.purchasePrice) : "",
            sellingPrice: String(product.sellingPrice),
            wholesalePrice: product.wholesalePrice ? String(product.wholesalePrice) : "",
            barcode: product.barcode ?? "",
            sku: product.sku,
            minStock: String(product.minStock),
            supplierId: product.supplierId ?? "none",
            warrantyMonths: product.warrantyDays ? String(Math.round(product.warrantyDays / 30)) : "",
            storage: product.storage,
            colour: product.colour,
            ram: product.ram,
            condition: (CONDITIONS.find((c) => c.value === product.condition)?.value ?? "new"),
            trackSerial: product.trackSerial,
            active: product.status === "active",
          }
        : blank,
    );
    listCategories()
      .then((r) => {
        setCategories(r.categories.map((c) => ({ label: c.name, value: c.id })));
        if (!product) setF((prev) => (prev.categoryId ? prev : { ...prev, categoryId: r.categories[0]?.id ?? "" }));
      })
      .catch(() => {});
    listSuppliers()
      .then((r) => setSuppliers(r.suppliers.map((s) => ({ label: s.name, value: s.id }))))
      .catch(() => {});
  }, [visible, product]);

  const save = async () => {
    setError(null);
    if (!f.name.trim()) return setError("Enter the product name.");
    if (!f.categoryId) return setError("Choose a category.");
    if (parseAmount(f.sellingPrice) <= 0) return setError("Enter the selling price.");
    const input = {
      name: f.name.trim(),
      brand: f.brand.trim(),
      model: f.model.trim(),
      categoryId: f.categoryId,
      description: f.description.trim(),
      purchasePrice: parseAmount(f.purchasePrice),
      sellingPrice: parseAmount(f.sellingPrice),
      wholesalePrice: f.wholesalePrice ? parseAmount(f.wholesalePrice) : null,
      barcode: f.barcode.trim() || null,
      minStock: Math.round(parseAmount(f.minStock)),
      supplierId: f.supplierId === "none" ? null : f.supplierId,
      status: f.active ? ("active" as const) : ("inactive" as const),
      warrantyDays: Math.round(parseAmount(f.warrantyMonths) * 30),
      storage: f.storage.trim(),
      colour: f.colour.trim(),
      ram: f.ram.trim(),
      condition: f.condition,
      trackSerial: f.trackSerial,
    };
    setBusy(true);
    try {
      const saved = product
        ? await updateProduct({ id: product.id, ...input, ...(f.sku.trim() ? { sku: f.sku.trim() } : {}), ...(input.barcode ? {} : { barcode: product.barcode }) })
        : await createProduct({ ...input, ...(f.sku.trim() ? { sku: f.sku.trim() } : {}) });
      onSaved(saved);
    } catch (e) {
      const said = errorText(e);
      setError(said === "Already exists" ? "Another product already uses that barcode or product code." : said);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} title={product ? "Edit product" : "New product"} onClose={onClose} onSubmit={() => void save()} busy={busy} error={error}>
      <Field label="Product name" value={f.name} onChangeText={(v) => set("name", v)} placeholder="Samsung Galaxy A15" autoCapitalize="words" />
      <View className="flex-row gap-item">
        <View className="flex-1">
          <Field label="Brand" value={f.brand} onChangeText={(v) => set("brand", v)} autoCapitalize="words" />
        </View>
        <View className="flex-1">
          <Field label="Model" value={f.model} onChangeText={(v) => set("model", v)} autoCapitalize="characters" />
        </View>
      </View>
      <Text className="mb-stack px-inline text-[15px] font-medium text-foreground">Category</Text>
      <Chips options={categories} value={f.categoryId} onChange={(v) => set("categoryId", v)} wrap />
      <View className="mb-item rounded-card bg-card px-inset py-stack">
        <Toggle
          label="Track each one by IMEI or serial"
          detail={product && product.quantity > 0 ? "Clear the stock before changing this." : "For phones, tablets and computers: every device is recorded and sold on its own."}
          value={f.trackSerial}
          onChange={(v) => set("trackSerial", v)}
          disabled={Boolean(product && product.quantity > 0)}
        />
      </View>
      <View className="flex-row gap-item">
        <View className="flex-1">
          <Field label="Selling price (GH₵)" value={f.sellingPrice} onChangeText={(v) => set("sellingPrice", v)} keyboardType="decimal-pad" placeholder="0.00" />
        </View>
        <View className="flex-1">
          <Field label="Cost price (GH₵)" value={f.purchasePrice} onChangeText={(v) => set("purchasePrice", v)} keyboardType="decimal-pad" placeholder="0.00" />
        </View>
      </View>
      <View className="flex-row gap-item">
        <View className="flex-1">
          <Field label="Wholesale price" value={f.wholesalePrice} onChangeText={(v) => set("wholesalePrice", v)} keyboardType="decimal-pad" placeholder="Optional" />
        </View>
        <View className="flex-1">
          <Field label="Minimum stock" value={f.minStock} onChangeText={(v) => set("minStock", v)} keyboardType="number-pad" hint="Alerts you at this level." />
        </View>
      </View>
      <Field label="Barcode" value={f.barcode} onChangeText={(v) => set("barcode", v)} mono autoCapitalize="none" autoCorrect={false} placeholder="Leave empty to generate one" />
      <Btn label="Scan the barcode" kind="tinted" icon="barcode.viewfinder" onPress={() => setScanning(true)} className="mb-item" />
      <Field label="Product code (SKU)" value={f.sku} onChangeText={(v) => set("sku", v)} mono autoCapitalize="characters" autoCorrect={false} placeholder="Leave empty to generate one" />
      <View className="flex-row gap-item">
        <View className="flex-1">
          <Field label="Storage" value={f.storage} onChangeText={(v) => set("storage", v)} placeholder="128GB" autoCapitalize="characters" />
        </View>
        <View className="flex-1">
          <Field label="RAM" value={f.ram} onChangeText={(v) => set("ram", v)} placeholder="8GB" autoCapitalize="characters" />
        </View>
      </View>
      <View className="flex-row gap-item">
        <View className="flex-1">
          <Field label="Colour" value={f.colour} onChangeText={(v) => set("colour", v)} autoCapitalize="words" />
        </View>
        <View className="flex-1">
          <Field label="Warranty (months)" value={f.warrantyMonths} onChangeText={(v) => set("warrantyMonths", v)} keyboardType="number-pad" placeholder="0" />
        </View>
      </View>
      <Text className="mb-stack px-inline text-[15px] font-medium text-foreground">Condition</Text>
      <Chips options={CONDITIONS} value={f.condition} onChange={(v) => set("condition", v)} wrap />
      <Text className="mb-stack px-inline text-[15px] font-medium text-foreground">Supplier</Text>
      <Chips options={[{ label: "None", value: "none" }, ...suppliers]} value={f.supplierId} onChange={(v) => set("supplierId", v)} wrap />
      <Field label="Description" value={f.description} onChangeText={(v) => set("description", v)} multiline />
      <View className="rounded-card bg-card px-inset py-stack">
        <Toggle label="On sale" detail="Switch off to hide it from the Sell screen." value={f.active} onChange={(v) => set("active", v)} />
      </View>
      <Scanner visible={scanning} title="Scan the barcode" onClose={() => setScanning(false)} onCode={(code) => (set("barcode", code), setScanning(false))} />
    </Sheet>
  );
}
