import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useState } from "react";

import { Bars, Line, Page, Panel, Pick, type Row, Stat, useApi, useMe } from "@/components/shop/kit";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { label, money, type RangeKey, rangeDates, RANGES } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — MAKARIOUS GADGETS" }] }),
  component: Dashboard,
});

function Dashboard() {
  const me = useMe().data;
  const admin = me?.role === "admin";
  const [range, setRange] = useState<RangeKey>("30d");
  const dates = rangeDates(range);
  const dash = useApi<Row>(["dashboard"], "/dashboard", undefined, admin);
  const report = useApi<Row>(["report", dates.from, dates.to], "/reports", dates, admin);
  if (me && !admin) return <Navigate to="/pos" replace />;
  const d = dash.data;
  const r = report.data;
  const s = r?.["summary"] as Row | undefined;

  return (
    <Page title="Dashboard" detail="Every figure comes from the shop's own records." actions={<Pick options={RANGES} value={range} onChange={setRange} />}>
      {!d ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat tone="primary" label="Today's sales" value={money(d["todaySales"])} detail={`${d["todayCount"]} sales today`} />
            <Stat label="This month" value={money(d["monthSales"])} detail={`${d["monthCount"]} sales`} />
            <Stat label="This year" value={money(d["yearSales"])} />
            <Stat label="Customers owe" value={money(d["outstandingBalances"])} tone={d["outstandingBalances"] > 0 ? "warning" : undefined} />
            <Stat label="Products on sale" value={String(d["products"])} detail={`${d["unitsInStock"]} items in stock`} />
            <Stat label="Phones in stock" value={String(d["phonesInStock"])} detail={`${d["accessoriesInStock"]} accessories`} />
            <Stat label="Running low" value={String(d["lowStock"])} detail={`${d["outOfStock"]} out of stock`} tone={d["lowStock"] + d["outOfStock"] > 0 ? "warning" : undefined} />
            <Stat label="Stock at cost" value={money(d["stockCostValue"])} detail={`${money(d["stockSellValue"])} at selling price`} />
          </div>
          {d["pendingRefunds"] + d["awaitingInspection"] > 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/50 bg-card p-4">
              <p className="text-sm">
                <span className="font-semibold">Needs your decision: </span>
                {d["pendingRefunds"]} refund(s) to approve, {d["awaitingInspection"]} returned item(s) to inspect.
              </p>
              <Button asChild size="sm">
                <Link to="/returns">Open returns</Link>
              </Button>
            </div>
          ) : null}
        </>
      )}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {!r || !s ? (
          <Skeleton className="h-64 w-full lg:col-span-3" />
        ) : (
          <>
            <Panel title="Profit for the period">
              <div className="p-4">
                <Line label="Gross sales" value={money(s["grossSales"])} />
                <Line label="Discounts" value={`-${money(s["discounts"])}`} />
                <Line label="Refunds" value={`-${money(s["refunds"])}`} />
                <Line label="Cost of goods sold" value={`-${money(s["cogs"])}`} />
                <Line label="Expenses" value={`-${money(s["expenses"])}`} />
                <Line label="Net profit" value={money(s["netProfit"])} strong tone={s["netProfit"] < 0 ? "destructive" : "success"} />
                <Line label="Transactions" value={String(s["transactions"])} />
              </div>
            </Panel>
            <Panel title="Daily sales" className="lg:col-span-2">
              <Bars items={(r["byDay"] as Row[]).slice(-14).map((x) => ({ label: x["label"], value: x["sales"], detail: `${x["count"]} sales` }))} format={money} empty="No sales in this period." />
            </Panel>
            <Panel title="Best-selling products">
              <Bars items={(r["byProduct"] as Row[]).slice(0, 8).map((x) => ({ label: x["label"], value: x["quantity"], detail: `${money(x["sales"])} · profit ${money(x["profit"])}` }))} format={(n) => `${n} sold`} empty="Nothing sold in this period." />
            </Panel>
            <Panel title="Sales by category">
              <Bars items={(r["byCategory"] as Row[]).map((x) => ({ label: x["label"], value: x["sales"] }))} format={money} empty="Nothing sold in this period." />
            </Panel>
            <Panel title="Sales by employee">
              <Bars items={(r["byEmployee"] as Row[]).map((x) => ({ label: x["label"], value: x["sales"], detail: `${x["count"]} sales` }))} format={money} empty="Nothing sold in this period." />
            </Panel>
            <Panel title="Payment methods">
              <Bars items={(r["byPayment"] as Row[]).map((x) => ({ label: label(x["label"]), value: x["amount"], detail: `${x["count"]} payments` }))} format={money} empty="No payments in this period." />
            </Panel>
            <Panel title="Expenses">
              <Bars items={(r["expensesByCategory"] as Row[]).map((x) => ({ label: label(x["label"]), value: x["amount"] }))} format={money} empty="No expenses in this period." />
            </Panel>
            <Panel title="Profit trend by month">
              <Bars items={(r["monthly"] as Row[]).filter((m) => m["sales"] || m["expenses"]).map((x) => ({ label: x["label"], value: x["profit"], detail: `sales ${money(x["sales"])} · expenses ${money(x["expenses"])}` }))} format={money} empty="No months with sales yet." />
            </Panel>
            <Panel title="Monthly sales">
              <Bars items={(r["monthly"] as Row[]).filter((m) => m["sales"]).map((x) => ({ label: x["label"], value: x["sales"] }))} format={money} empty="No sales yet." />
            </Panel>
            <Panel title="Yearly sales">
              <Bars items={(r["yearly"] as Row[]).map((x) => ({ label: x["label"], value: x["sales"], detail: `${x["count"]} sales` }))} format={money} empty="No sales yet." />
            </Panel>
            <Panel title="Low stock">
              <Bars items={((d?.["lowStockItems"] ?? []) as Row[]).map((x) => ({ label: x["name"], value: x["quantity"], detail: `minimum ${x["minStock"]}` }))} format={(n) => (n === 0 ? "Out" : `${n} left`)} empty="Nothing is running low." />
            </Panel>
          </>
        )}
      </div>
    </Page>
  );
}
