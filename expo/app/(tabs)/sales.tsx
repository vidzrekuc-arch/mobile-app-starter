import { router } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";

import { Chips, Empty, Failed, ListSkeleton, Row, SearchField, Title, useTabPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { listEmployees, listSales, type ListSalesInput } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { dateTime, label, money, PAYMENT_METHODS, rangeDates } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";
import { cn } from "@/lib/utils";

const WHEN = [
  { label: "Today", value: "today" },
  { label: "7 days", value: "7d" },
  { label: "30 days", value: "30d" },
  { label: "All time", value: "all" },
] as const;
const STATUS = [
  { label: "Any status", value: "any" },
  { label: "Completed", value: "completed" },
  { label: "Owing", value: "owing" },
  { label: "Part refunded", value: "partially_refunded" },
  { label: "Refunded", value: "refunded" },
  { label: "Cancelled", value: "cancelled" },
] as const;

export default function SalesScreen() {
  const { isAdmin } = useShopSession();
  const pad = useTabPadding();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [when, setWhen] = useState<(typeof WHEN)[number]["value"]>("today");
  const [status, setStatus] = useState<(typeof STATUS)[number]["value"]>("any");
  const [method, setMethod] = useState("any");
  const [employee, setEmployee] = useState("any");
  const [staff, setStaff] = useState<{ label: string; value: string }[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    if (isAdmin) listEmployees().then((r) => setStaff(r.employees.map((e) => ({ label: e.fullName || e.email || "Staff", value: e.id })))).catch(() => {});
  }, [isAdmin]);

  const sales = useLoad(() => {
    const input: ListSalesInput = { q: search || undefined };
    // A search looks through every date, so an old receipt is always found.
    if (when !== "all" && !search) Object.assign(input, rangeDates(when));
    if (status === "owing") input.owing = true;
    else if (status !== "any") input.status = status;
    if (method !== "any") input.method = method as ListSalesInput["method"];
    if (employee !== "any") input.employeeId = employee;
    return listSales(input);
  }, [search, when, status, method, employee]);

  const rows = sales.data?.sales ?? [];
  const total = rows.filter((s) => s.status !== "cancelled").reduce((t, s) => t + s.total, 0);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={rows}
        keyExtractor={(s) => s.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={pad}
        refreshControl={<RefreshControl refreshing={sales.refreshing} onRefresh={() => void sales.refresh()} />}
        ListHeaderComponent={
          <View>
            <Title detail={isAdmin ? undefined : "Your sales"}>Sales</Title>
            <SearchField value={q} onChangeText={setQ} placeholder="Receipt number, customer or phone" />
            <Chips options={WHEN} value={when} onChange={setWhen} />
            <Chips options={STATUS} value={status} onChange={setStatus} />
            <Chips options={[{ label: "Any payment", value: "any" }, ...PAYMENT_METHODS]} value={method} onChange={setMethod} />
            {isAdmin && staff.length > 1 ? <Chips options={[{ label: "Everyone", value: "any" }, ...staff]} value={employee} onChange={setEmployee} /> : null}
            {sales.loading ? (
              <ListSkeleton />
            ) : sales.error && !sales.data ? (
              <Failed message={sales.error} onRetry={() => void sales.reload()} />
            ) : rows.length > 0 ? (
              <View className="mb-item flex-row items-baseline justify-between px-margin">
                <Text className="text-[15px] text-muted-foreground">
                  {rows.length}
                  {rows.length === 50 ? "+" : ""} {rows.length === 1 ? "sale" : "sales"}
                </Text>
                <Text className="text-[22px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {money(total)}
                </Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={sales.loading || sales.error ? undefined : <Empty title="No sales match" detail={when === "today" && !search ? "Sales made today appear here." : "Try a wider date range or a different filter."} action={{ label: "Make a sale", onPress: () => router.navigate("/") }} />}
        renderItem={({ item, index }) => (
          <View className={cn("mx-inset overflow-hidden bg-card", index === 0 && "rounded-t-card", index === rows.length - 1 && "rounded-b-card")}>
            <Row
              title={item.customerName ?? "Walk-in customer"}
              subtitle={`${dateTime(item.createdAt)}${isAdmin ? ` · ${item.employeeName}` : ""}`}
              code={item.receiptNo}
              right={money(item.total)}
              rightDetail={item.status !== "completed" ? label(item.status) : item.balance > 0 ? `${money(item.balance)} owing` : undefined}
              rightTone={item.status === "cancelled" ? "muted" : "default"}
              onPress={() => router.push({ pathname: "/sale/[id]", params: { id: item.id } })}
              chevron
              last={index === rows.length - 1}
            />
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}
