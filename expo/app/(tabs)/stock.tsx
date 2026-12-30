import { router } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { ProductForm } from "@/components/shop/ProductForm";
import { Scanner } from "@/components/shop/Scanner";
import { Btn, Chips, Empty, Failed, ListSkeleton, Row, SearchField, Title, useTabPadding } from "@/components/shop/ui";
import { listMovements, listProducts, searchCatalog, searchUnits } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { dateTime, label, money } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";
import { cn } from "@/lib/utils";

type View3 = "products" | "devices" | "history";
const FILTERS = [
  { label: "All", value: "all" },
  { label: "Low stock", value: "low" },
  { label: "Out of stock", value: "out" },
  { label: "Not on sale", value: "inactive" },
] as const;
const STATUSES = [
  { label: "All", value: "all" },
  { label: "In stock", value: "in_stock" },
  { label: "Reserved", value: "reserved" },
  { label: "Sold", value: "sold" },
  { label: "Returned", value: "returned" },
  { label: "Defective", value: "defective" },
  { label: "Under repair", value: "under_repair" },
] as const;
const MOVES = [
  { label: "All", value: "all" },
  { label: "Received", value: "received" },
  { label: "Sold", value: "sold" },
  { label: "Customer returns", value: "customer_return" },
  { label: "Supplier returns", value: "supplier_return" },
  { label: "Damaged", value: "damaged" },
  { label: "Adjustments", value: "adjustment" },
  { label: "Reserved", value: "reserved" },
  { label: "Cancelled sales", value: "cancelled_sale" },
] as const;

interface Item {
  id: string;
  title: string;
  subtitle?: string;
  code?: string;
  right?: string;
  rightDetail?: string;
  tone?: "default" | "success" | "warning" | "destructive" | "muted";
  href?: () => void;
}

export default function StockScreen() {
  const { isAdmin } = useShopSession();
  const pad = useTabPadding();
  const [view, setView] = useState<View3>("products");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [status, setStatus] = useState<(typeof STATUSES)[number]["value"]>("all");
  const [move, setMove] = useState<(typeof MOVES)[number]["value"]>("all");
  const [adding, setAdding] = useState(false);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const list = useLoad<Item[]>(async () => {
    if (!isAdmin) {
      const r = await searchCatalog({ q: search || undefined });
      return r.products.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: [p.brand, p.storage, p.colour].filter(Boolean).join(" · "),
        right: p.quantity === 0 ? "Out" : String(p.quantity),
        rightDetail: money(p.sellingPrice),
        tone: p.quantity === 0 ? "destructive" : p.quantity <= p.minStock ? "warning" : "default",
      }));
    }
    if (view === "products") {
      const r = await listProducts({ q: search || undefined, filter });
      return r.products.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${money(p.sellingPrice)} · cost ${money(p.purchasePrice)}`,
        right: p.quantity === 0 ? "Out" : String(p.quantity),
        rightDetail: p.quantity === 0 ? undefined : p.quantity <= p.minStock ? "low" : "in stock",
        tone: p.quantity === 0 ? "destructive" : p.quantity <= p.minStock ? "warning" : "default",
        href: () => router.push({ pathname: "/product/[id]", params: { id: p.id } }),
      }));
    }
    if (view === "devices") {
      const r = await searchUnits({ q: search || undefined, status: status === "all" ? undefined : status });
      return r.units.map((u) => ({
        id: u.id,
        title: u.productName,
        subtitle: [u.storage, u.colour].filter(Boolean).join(" · "),
        code: u.imei1 ? `IMEI ${u.imei1}` : `S/N ${u.serialNumber ?? ""}`,
        right: label(u.status),
        tone: u.status === "in_stock" ? "success" : u.status === "sold" ? "muted" : "warning",
        href: () => router.push({ pathname: "/unit/[id]", params: { id: u.id } }),
      }));
    }
    const r = await listMovements({ type: move === "all" ? undefined : move });
    return r.movements.map((m) => ({
      id: m.id,
      title: m.productName,
      subtitle: `${label(m.type)} · ${m.reason}`,
      code: `${dateTime(m.createdAt)}${m.userName ? ` · ${m.userName}` : ""}`,
      right: m.quantity > 0 ? `+${m.quantity}` : String(m.quantity),
      rightDetail: `${m.balanceAfter} left`,
      tone: m.quantity > 0 ? "success" : m.quantity < 0 ? "destructive" : "muted",
      href: () => router.push({ pathname: "/product/[id]", params: { id: m.productId } }),
    }));
  }, [isAdmin, view, search, filter, status, move]);

  const items = list.data ?? [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={items}
        keyExtractor={(i) => i.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={pad}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}
        ListHeaderComponent={
          <View>
            <Title>Stock</Title>
            {isAdmin ? (
              <>
                <View className="mb-item flex-row gap-stack px-inset">
                  <Btn label="Receive stock" icon="tray.and.arrow.down" onPress={() => router.push("/receive")} className="flex-1" />
                  <Btn label="New product" kind="tinted" icon="plus" onPress={() => setAdding(true)} className="flex-1" />
                </View>
                <View className="mb-item px-inset">
                  <SegmentedControl
                    options={[
                      { label: "Products", value: "products" },
                      { label: "IMEI", value: "devices" },
                      { label: "History", value: "history" },
                    ]}
                    value={view}
                    onChange={(v) => (setView(v), list.set([]))}
                  />
                </View>
              </>
            ) : null}
            {view === "history" && isAdmin ? null : (
              <SearchField
                value={q}
                onChangeText={setQ}
                placeholder={view === "devices" && isAdmin ? "IMEI, serial, model or name" : "Search products"}
                onScan={() => setScanning(true)}
              />
            )}
            {isAdmin && view === "products" ? <Chips options={FILTERS} value={filter} onChange={setFilter} /> : null}
            {isAdmin && view === "devices" ? <Chips options={STATUSES} value={status} onChange={setStatus} /> : null}
            {isAdmin && view === "history" ? <Chips options={MOVES} value={move} onChange={setMove} /> : null}
            {list.loading ? <ListSkeleton /> : list.error && !list.data ? <Failed message={list.error} onRetry={() => void list.reload()} /> : null}
          </View>
        }
        ListEmptyComponent={
          list.loading || list.error ? undefined : (
            <Empty
              title={view === "history" ? "No stock changes yet" : view === "devices" ? "No devices match" : search || filter !== "all" ? "No products match" : "No products yet"}
              detail={view === "history" ? "Every delivery, sale, return and adjustment is listed here." : view === "devices" ? "Phones appear here when you receive them with their IMEI." : undefined}
              action={isAdmin && view === "products" && !search && filter === "all" ? { label: "Add your first product", onPress: () => setAdding(true) } : undefined}
            />
          )
        }
        renderItem={({ item, index }) => (
          <View className={cn("mx-inset overflow-hidden bg-card", index === 0 && "rounded-t-card", index === items.length - 1 && "rounded-b-card")}>
            <Row title={item.title} subtitle={item.subtitle} code={item.code} right={item.right} rightDetail={item.rightDetail} rightTone={item.tone} onPress={item.href} chevron={Boolean(item.href)} last={index === items.length - 1} />
          </View>
        )}
      />
      <ProductForm visible={adding} onClose={() => setAdding(false)} onSaved={(p) => (setAdding(false), router.push({ pathname: "/product/[id]", params: { id: p.id } }))} />
      <Scanner visible={scanning} title="Scan to find" onClose={() => setScanning(false)} onCode={(code) => (setScanning(false), setQ(code))} />
    </KeyboardAvoidingView>
  );
}
