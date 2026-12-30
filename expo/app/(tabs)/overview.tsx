import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { BarList, Chips, Failed, Line, ListSkeleton, Row, Section, Title, useTabPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { getDashboard, getReport } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { label, money, type RangeKey, rangeDates, RANGES } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

function Figure({ label: name, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <View className="min-w-[150px] flex-1 rounded-card bg-card p-inset">
      <Text className="text-[13px] text-muted-foreground">{name}</Text>
      <Text className="text-[22px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {detail ? <Text className="text-[13px] text-muted-foreground">{detail}</Text> : null}
    </View>
  );
}

export default function OverviewScreen() {
  const { isAdmin } = useShopSession();
  const pad = useTabPadding();
  const [range, setRange] = useState<RangeKey>("30d");
  const dash = useLoad(() => getDashboard(), []);
  const report = useLoad(() => getReport(rangeDates(range)), [range]);
  const d = dash.data;
  const r = report.data;

  if (!isAdmin) {
    return (
      <View className="flex-1 justify-center bg-background p-margin">
        <Text className="text-center text-[17px] text-foreground">Only the shop owner can see the overview.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={pad}
      refreshControl={<RefreshControl refreshing={dash.refreshing || report.refreshing} onRefresh={() => void Promise.all([dash.refresh(), report.refresh()])} />}
    >
      <Title>Overview</Title>
      {dash.loading ? (
        <ListSkeleton rows={4} />
      ) : !d ? (
        <Failed message={dash.error ?? "The overview could not be loaded."} onRetry={() => void dash.reload()} />
      ) : (
        <>
          {/* Today's takings: the one figure the owner opens this for. */}
          <View className="mx-inset mb-item rounded-hero bg-primary p-margin">
            <Text className="text-[15px] font-semibold text-primary-foreground/80">Today's sales</Text>
            <Text className="text-[40px] font-black leading-[48px] text-primary-foreground" style={{ fontVariant: ["tabular-nums"] }} numberOfLines={1} adjustsFontSizeToFit>
              {money(d.todaySales)}
            </Text>
            <Text className="text-[15px] text-primary-foreground/80">
              {d.todayCount} {d.todayCount === 1 ? "sale" : "sales"} today
            </Text>
          </View>
          <View className="mb-group flex-row flex-wrap gap-item px-inset">
            <Figure label="This month" value={money(d.monthSales)} detail={`${d.monthCount} sales`} />
            <Figure label="This year" value={money(d.yearSales)} />
            <Figure label="Customers owe" value={money(d.outstandingBalances)} />
            <Figure label="Stock at cost" value={money(d.stockCostValue)} detail={`${money(d.stockSellValue)} at selling price`} />
          </View>

          {d.pendingRefunds + d.awaitingInspection > 0 ? (
            <Section title="Needs your decision">
              <Row
                icon="arrow.uturn.left"
                title={`${d.pendingRefunds} refund${d.pendingRefunds === 1 ? "" : "s"} to approve`}
                subtitle={d.awaitingInspection ? `${d.awaitingInspection} returned item${d.awaitingInspection === 1 ? "" : "s"} to inspect` : undefined}
                onPress={() => router.push("/returns")}
                chevron
                last
              />
            </Section>
          ) : null}

          <Section title="Stock">
            <View className="px-inset py-stack">
              <Line label="Products on sale" value={String(d.products)} />
              <Line label="Phones and devices in stock" value={String(d.phonesInStock)} />
              <Line label="Accessories in stock" value={String(d.accessoriesInStock)} />
              <Line label="Running low" value={String(d.lowStock)} tone={d.lowStock ? "warning" : "default"} />
              <Line label="Out of stock" value={String(d.outOfStock)} tone={d.outOfStock ? "destructive" : "default"} />
            </View>
            {d.lowStockItems.map((p, i) => (
              <Row
                key={p.id}
                title={p.name}
                right={p.quantity === 0 ? "Out" : `${p.quantity} left`}
                rightDetail={`minimum ${p.minStock}`}
                rightTone={p.quantity === 0 ? "destructive" : "warning"}
                onPress={() => router.push({ pathname: "/product/[id]", params: { id: p.id } })}
                chevron
                last={i === d.lowStockItems.length - 1}
              />
            ))}
          </Section>
        </>
      )}

      <View className="px-margin pb-stack">
        <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
          For the period
        </Text>
      </View>
      <Chips options={RANGES} value={range} onChange={setRange} />
      {report.loading ? (
        <ListSkeleton rows={4} />
      ) : !r ? (
        <Failed message={report.error ?? "The figures could not be loaded."} onRetry={() => void report.reload()} />
      ) : (
        <>
          <Section title="Profit">
            <View className="px-inset py-stack">
              <Line label="Gross sales" value={money(r.summary.grossSales)} />
              <Line label="Discounts" value={`-${money(r.summary.discounts)}`} />
              <Line label="Refunds" value={`-${money(r.summary.refunds)}`} />
              <Line label="Cost of goods sold" value={`-${money(r.summary.cogs)}`} />
              <Line label="Expenses" value={`-${money(r.summary.expenses)}`} />
              <Line label="Net profit" value={money(r.summary.netProfit)} strong tone={r.summary.netProfit < 0 ? "destructive" : "success"} />
              <Line label="Sales made" value={String(r.summary.transactions)} />
            </View>
          </Section>
          <Section title="Sales by day">
            <BarList items={r.byDay.slice(-14).map((x) => ({ label: x.label.slice(5).split("-").reverse().join("/"), value: x.sales, detail: `${x.count ?? 0} sales` }))} format={money} empty="No sales in this period." />
          </Section>
          <Section title="Best-selling products">
            <BarList items={r.byProduct.slice(0, 8).map((x) => ({ label: x.label, value: x.quantity ?? 0, detail: `${money(x.sales)} · profit ${money(x.profit ?? 0)}` }))} format={(n) => `${n} sold`} empty="Nothing sold in this period." />
          </Section>
          <Section title="Sales by category">
            <BarList items={r.byCategory.map((x) => ({ label: x.label, value: x.sales }))} format={money} empty="Nothing sold in this period." />
          </Section>
          <Section title="Sales by employee">
            <BarList items={r.byEmployee.map((x) => ({ label: x.label, value: x.sales, detail: `${x.count ?? 0} sales` }))} format={money} empty="Nothing sold in this period." />
          </Section>
          <Section title="Payment methods">
            <BarList items={r.byPayment.map((x) => ({ label: label(x.label), value: x.amount, detail: `${x.count} payments` }))} format={money} empty="No payments in this period." />
          </Section>
          <Section title="Expenses">
            <BarList items={r.expensesByCategory.map((x) => ({ label: label(x.label), value: x.amount }))} format={money} empty="No expenses in this period." />
          </Section>
          <Section title="Profit by month" action={{ label: "All reports", onPress: () => router.push("/reports") }}>
            <BarList items={r.monthly.filter((m) => m.sales || m.expenses).map((x) => ({ label: x.label, value: x.profit, detail: `sales ${money(x.sales)} · expenses ${money(x.expenses)}` }))} format={money} empty="No months with sales yet." />
          </Section>
          <Section title="Sales by year">
            <BarList items={r.yearly.map((x) => ({ label: x.label, value: x.sales, detail: `${x.count} sales` }))} format={money} empty="No sales yet." />
          </Section>
        </>
      )}
    </ScrollView>
  );
}
