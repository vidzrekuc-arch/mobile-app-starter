import { router } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Scanner } from "@/components/shop/Scanner";
import { UnitPicker } from "@/components/shop/UnitPicker";
import { Chips, Empty, Failed, Icon, ListSkeleton, SearchField, Title, useTabPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listCategories, lookupCode, searchCatalog } from "@/lib/api.gen";
import { type CatalogProduct, type SellableUnit, useCart } from "@/lib/cart";
import { tick } from "@/lib/haptics";
import { useShopSession } from "@/lib/session";
import { errorText, money } from "@/lib/shop";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";
import { cn } from "@/lib/utils";

export function productLine(p: { brand: string; storage: string; colour: string; condition: string }) {
  return [p.brand, p.storage, p.colour, p.condition !== "new" ? (p.condition === "used" ? "Used" : "Refurbished") : ""].filter(Boolean).join(" · ");
}

export default function SellScreen() {
  const { me } = useShopSession();
  const cart = useCart();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const pad = useTabPadding(96);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [scanning, setScanning] = useState(false);
  const [picking, setPicking] = useState<CatalogProduct | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const categories = useLoad(() => listCategories(), []);
  const catalog = useLoad(() => searchCatalog({ q: search || undefined, categoryId: category === "all" ? undefined : category }), [search, category]);

  const addProduct = (product: CatalogProduct, unit: SellableUnit | null = null) => {
    if (product.trackSerial && !unit) return setPicking(product);
    if (cart.add(product, unit)) {
      tick();
      return;
    }
    toast.show({ message: unit ? "That device is already in the cart" : product.quantity === 0 ? `${product.name} is out of stock` : `Only ${product.quantity} in stock` });
  };

  // A scanned or typed code that matches a barcode, SKU, IMEI or serial number goes straight into the cart.
  const applyCode = async (code: string) => {
    setScanning(false);
    try {
      const found = await lookupCode({ code });
      if (!found.product) return toast.show({ message: `Nothing in stock matches ${code}` });
      if (found.unit) {
        if (found.unit.status && found.unit.status !== "in_stock") return toast.show({ message: `That device is not for sale (${found.unit.status.replace("_", " ")})` });
        return addProduct(found.product, found.unit);
      }
      addProduct(found.product);
      setQ("");
    } catch (e) {
      toast.show({ message: errorText(e) });
    }
  };

  const submitSearch = () => {
    const code = q.trim();
    // Handheld scanners type the code and press Enter; long digit runs and codes without spaces are treated as codes.
    if (code.length >= 6 && !/\s/.test(code)) void applyCode(code);
  };

  const inCart = (p: CatalogProduct) => cart.lines.filter((l) => l.product.id === p.id).reduce((t, l) => t + l.quantity, 0);
  const stripBottom = Platform.OS === "web" ? clearance - 8 : Platform.OS === "ios" ? insets.bottom + 62 : 12;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <FlatList
          data={catalog.data?.products ?? []}
          keyExtractor={(p) => p.id}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={pad}
          refreshControl={<RefreshControl refreshing={catalog.refreshing} onRefresh={() => void catalog.refresh()} />}
          ListHeaderComponent={
            <View>
              <Title detail={me?.shop?.shopName ?? undefined}>Sell</Title>
              <SearchField value={q} onChangeText={setQ} placeholder="Search or scan a product" onSubmit={submitSearch} onScan={() => setScanning(true)} />
              <Chips options={[{ label: "All", value: "all" }, ...(categories.data?.categories ?? []).map((k) => ({ label: k.name, value: k.id }))]} value={category} onChange={setCategory} />
              {catalog.loading ? <ListSkeleton /> : catalog.error && !catalog.data ? <Failed message={catalog.error} onRetry={() => void catalog.reload()} /> : null}
            </View>
          }
          ListEmptyComponent={
            catalog.loading || catalog.error ? undefined : (
              <Empty
                title={search ? "No product matches" : "No products yet"}
                detail={search ? "Check the spelling, or scan the barcode." : me?.role === "admin" ? "Add your products and receive stock, then sell them here." : "The owner has not added products yet."}
                action={!search && me?.role === "admin" ? { label: "Add products", onPress: () => router.navigate("/stock") } : undefined}
              />
            )
          }
          renderItem={({ item, index }) => {
            const n = inCart(item);
            const out = item.quantity === 0;
            const last = index === (catalog.data?.products.length ?? 0) - 1;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${money(item.sellingPrice)}, ${out ? "out of stock" : `${item.quantity} in stock`}`}
                disabled={out}
                onPress={() => addProduct(item)}
                className={cn("mx-inset bg-card active:bg-secondary", index === 0 && "rounded-t-card", last && "rounded-b-card")}
              >
                <View className={cn("min-h-[68px] flex-row items-center gap-item px-inset py-item", out && "opacity-45")}>
                  <View className={cn("h-[44px] w-[44px] items-center justify-center rounded-control", n > 0 ? "bg-primary" : "bg-secondary")}>
                    {n > 0 ? (
                      <Text className="text-[17px] font-bold text-primary-foreground">{n}</Text>
                    ) : (
                      <Icon name={item.trackSerial ? "iphone" : "shippingbox"} size={22} color={c.mutedForeground} />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-[17px] leading-[22px] text-foreground" numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text className="text-[15px] text-muted-foreground" numberOfLines={1}>
                      {productLine(item) || item.sku}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-[17px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                      {money(item.sellingPrice)}
                    </Text>
                    <Text className={cn("text-[13px]", out ? "text-destructive" : item.quantity <= item.minStock ? "text-warning" : "text-muted-foreground")}>
                      {out ? "Out of stock" : `${item.quantity} in stock`}
                    </Text>
                  </View>
                </View>
                {last ? null : <View className="ml-[72px] h-hairline bg-border" />}
              </Pressable>
            );
          }}
        />

        {cart.count > 0 ? (
          <View className="absolute left-0 right-0 px-inset" style={{ bottom: stripBottom }} pointerEvents="box-none">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Charge ${money(cart.subtotal)} for ${cart.count} items`}
              onPress={() => router.push("/checkout")}
              className="min-h-[64px] flex-row items-center rounded-hero bg-primary px-margin active:opacity-90"
              style={{ boxShadow: "0 8px 24px rgba(40, 20, 100, 0.28)" }}
            >
              <View className="flex-1">
                <Text className="text-[13px] font-semibold text-primary-foreground/80">
                  {cart.count} {cart.count === 1 ? "item" : "items"}
                </Text>
                <Text className="text-[22px] font-bold text-primary-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {money(cart.subtotal)}
                </Text>
              </View>
              <Text className="text-[17px] font-bold text-primary-foreground">Charge</Text>
              <Icon name="chevron.right" size={18} color={c.primaryForeground} />
            </Pressable>
          </View>
        ) : null}

        <Scanner visible={scanning} title="Scan to sell" onClose={() => setScanning(false)} onCode={(code) => void applyCode(code)} />
        <UnitPicker
          product={picking}
          taken={cart.lines.flatMap((l) => (l.unit ? [l.unit.id] : []))}
          onClose={() => setPicking(null)}
          onPick={(unit) => {
            if (picking) addProduct(picking, unit);
            setPicking(null);
          }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
