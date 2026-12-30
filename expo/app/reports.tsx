import { useState } from "react";
import { Platform, RefreshControl, ScrollView, View } from "react-native";

import { BarList, Btn, Chips, Failed, Line, ListSkeleton, Row, Section, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { exportRecords, type ExportRecordsInput, getDashboard, getReport, type GetReportOutput } from "@/lib/api.gen";
import { Print, Sharing } from "@/lib/native";
import { saveTextFile } from "@/lib/saveFile";
import { dateOnly, errorText, label, money, type RangeKey, rangeDates, RANGES } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

const EXPORTS: { kind: ExportRecordsInput["kind"]; title: string }[] = [
  { kind: "products", title: "Product inventory" },
  { kind: "imei", title: "IMEI records" },
  { kind: "sales", title: "Sales" },
  { kind: "sale_items", title: "Items sold" },
  { kind: "payments", title: "Payments" },
  { kind: "refunds", title: "Refunds" },
  { kind: "customers", title: "Customers" },
  { kind: "suppliers", title: "Suppliers" },
  { kind: "expenses", title: "Expenses" },
  { kind: "stock_movements", title: "Stock movements" },
];

const cell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const table = (rows: (string | number)[][]) => rows.map((r) => r.map(cell).join(",")).join("\n");

function reportCsv(r: GetReportOutput, from: string, to: string): string {
  const s = r.summary;
  return table([
    ["MAKARIOUS GADGETS business report", from, to],
    [],
    ["Profit and loss"],
    ["Gross sales", s.grossSales],
    ["Discounts", -s.discounts],
    ["Refunds", -s.refunds],
    ["Net sales", s.netSales],
    ["Cost of goods sold", -s.cogs],
    ["Gross profit", s.grossProfit],
    ["Expenses", -s.expenses],
    ["Net profit", s.netProfit],
    ["Transactions", s.transactions],
    ["Customer balances outstanding", s.balances],
    [],
    ["Sales by day", "Sales", "Transactions"],
    ...r.byDay.map((x) => [x.label, x.sales, x.count ?? 0]),
    [],
    ["Product", "Quantity sold", "Sales", "Profit"],
    ...r.byProduct.map((x) => [x.label, x.quantity ?? 0, x.sales, x.profit ?? 0]),
    [],
    ["Category", "Sales", "Quantity"],
    ...r.byCategory.map((x) => [x.label, x.sales, x.quantity ?? 0]),
    [],
    ["Employee", "Sales", "Transactions"],
    ...r.byEmployee.map((x) => [x.label, x.sales, x.count ?? 0]),
    [],
    ["Payment method", "Amount", "Payments"],
    ...r.byPayment.map((x) => [label(x.label), x.amount, x.count]),
    [],
    ["Expense category", "Amount"],
    ...r.expensesByCategory.map((x) => [label(x.label), x.amount]),
    [],
    ["Refund date", "Receipt", "Amount", "Method", "Reason"],
    ...r.refunds.map((x) => [x.date, x.receiptNo, x.amount, label(x.method), x.reason]),
    [],
    ["Customer", "Phone", "Balance owed"],
    ...r.customerBalances.map((x) => [x.name, x.phone, x.balance]),
    [],
    ["Month", "Sales", "Expenses", "Profit"],
    ...r.monthly.map((x) => [x.label, x.sales, x.expenses, x.profit]),
  ]);
}

function reportHtml(r: GetReportOutput, from: string, to: string): string {
  const s = r.summary;
  const esc = (v: string | number) => String(v).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] ?? c);
  const tbl = (title: string, head: string[], rows: (string | number)[][]) =>
    rows.length === 0 ? "" : `<h2>${esc(title)}</h2><table><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${rows.map((row) => `<tr>${row.map((v, i) => `<td${i ? ' class="r"' : ""}>${esc(v)}</td>`).join("")}</tr>`).join("")}</table>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:#17141f;font-size:12px;margin:28px}
h1{font-size:20px;margin:0}h2{font-size:14px;margin:18px 0 6px;color:#4b2e9e}
table{width:100%;border-collapse:collapse}th,td{padding:4px 6px;border-bottom:1px solid #e2e0ea;text-align:left}.r{text-align:right}
</style></head><body><h1>MAKARIOUS GADGETS</h1><div>Business report, ${esc(dateOnly(from))} to ${esc(dateOnly(to))}</div>
${tbl("Profit and loss", ["", "GH₵"], [["Gross sales", money(s.grossSales)], ["Discounts", `-${money(s.discounts)}`], ["Refunds", `-${money(s.refunds)}`], ["Net sales", money(s.netSales)], ["Cost of goods sold", `-${money(s.cogs)}`], ["Gross profit", money(s.grossProfit)], ["Expenses", `-${money(s.expenses)}`], ["Net profit", money(s.netProfit)], ["Transactions", s.transactions], ["Customer balances outstanding", money(s.balances)]])}
${tbl("Sales by day", ["Day", "Sales", "Transactions"], r.byDay.map((x) => [x.label, money(x.sales), x.count ?? 0]))}
${tbl("Product sales", ["Product", "Sold", "Sales", "Profit"], r.byProduct.map((x) => [x.label, x.quantity ?? 0, money(x.sales), money(x.profit ?? 0)]))}
${tbl("Sales by category", ["Category", "Sales"], r.byCategory.map((x) => [x.label, money(x.sales)]))}
${tbl("Employee sales", ["Employee", "Sales", "Transactions"], r.byEmployee.map((x) => [x.label, money(x.sales), x.count ?? 0]))}
${tbl("Payments", ["Method", "Amount", "Payments"], r.byPayment.map((x) => [label(x.label), money(x.amount), x.count]))}
${tbl("Expenses", ["Category", "Amount"], r.expensesByCategory.map((x) => [label(x.label), money(x.amount)]))}
${tbl("Refunds", ["Date", "Receipt", "Amount", "Reason"], r.refunds.map((x) => [x.date, x.receiptNo, money(x.amount), x.reason]))}
${tbl("Customer balances", ["Customer", "Phone", "Owed"], r.customerBalances.map((x) => [x.name, x.phone, money(x.balance)]))}
</body></html>`;
}

export default function ReportsScreen() {
  const pad = useScreenPadding();
  const toast = useToast();
  const [range, setRange] = useState<RangeKey>("month");
  const dates = rangeDates(range);
  const report = useLoad(() => getReport(rangeDates(range)), [range]);
  const stock = useLoad(() => getDashboard(), []);
  const [busy, setBusy] = useState<string | null>(null);
  const r = report.data;

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      toast.show({ message: errorText(e, "The file could not be made. Try again.") });
    } finally {
      setBusy(null);
    }
  };
  const save = async (name: string, text: string) => {
    // The byte-order mark makes Excel read GH₵ and names correctly.
    if (!(await saveTextFile(name, `\uFEFF${text}`, "text/csv"))) toast.show({ message: "Saving files is being added to this phone. Reopen the app in a few minutes." });
  };
  const pdf = async () => {
    if (!r) return;
    const html = reportHtml(r, dates.from, dates.to);
    if (!Print) return toast.show({ message: "PDF export is being added to this phone. Reopen the app in a few minutes." });
    if (Platform.OS === "web" || !Sharing) return void (await Print.printAsync({ html }));
    const file = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={report.refreshing} onRefresh={() => void report.refresh()} />}>
      <Chips options={RANGES} value={range} onChange={setRange} />
      <View className="mb-item px-margin">
        <Text className="text-[13px] text-muted-foreground">
          {dateOnly(dates.from)} to {dateOnly(dates.to)}
        </Text>
      </View>
      {report.loading ? (
        <ListSkeleton />
      ) : !r ? (
        <Failed message={report.error ?? "The report could not be loaded."} onRetry={() => void report.reload()} />
      ) : (
        <>
          <Section title="Profit and loss">
            <View className="px-inset py-stack">
              <Line label="Gross sales" value={money(r.summary.grossSales)} />
              <Line label="Discounts" value={`-${money(r.summary.discounts)}`} />
              <Line label="Refunds" value={`-${money(r.summary.refunds)}`} />
              <Line label="Net sales" value={money(r.summary.netSales)} strong />
              <Line label="Cost of goods sold" value={`-${money(r.summary.cogs)}`} />
              <Line label="Gross profit" value={money(r.summary.grossProfit)} strong />
              <Line label="Expenses" value={`-${money(r.summary.expenses)}`} />
              <Line label="Net profit" value={money(r.summary.netProfit)} strong tone={r.summary.netProfit < 0 ? "destructive" : "success"} />
              {r.summary.tax > 0 ? <Line label="Tax collected" value={money(r.summary.tax)} /> : null}
              <Line label="Transactions" value={String(r.summary.transactions)} />
            </View>
          </Section>
          <View className="mb-group flex-row gap-stack px-inset">
            <Btn label="PDF" kind="tinted" icon="doc.text" busy={busy === "pdf"} onPress={() => void run("pdf", pdf)} className="flex-1" />
            <Btn label="Excel / CSV" kind="tinted" icon="square.and.arrow.up" busy={busy === "csv"} onPress={() => void run("csv", () => save(`report-${dates.from}-to-${dates.to}.csv`, reportCsv(r, dates.from, dates.to)))} className="flex-1" />
          </View>
          <Section title="Sales by day">
            <BarList items={r.byDay.map((x) => ({ label: dateOnly(x.label), value: x.sales, detail: `${x.count ?? 0} sales` }))} format={money} empty="No sales in this period." />
          </Section>
          <Section title="Product sales">
            <BarList items={r.byProduct.map((x) => ({ label: x.label, value: x.sales, detail: `${x.quantity ?? 0} sold · profit ${money(x.profit ?? 0)}` }))} format={money} empty="Nothing sold in this period." />
          </Section>
          <Section title="Employee sales">
            <BarList items={r.byEmployee.map((x) => ({ label: x.label, value: x.sales, detail: `${x.count ?? 0} sales` }))} format={money} empty="Nothing sold in this period." />
          </Section>
          <Section title="Payments received">
            <BarList items={r.byPayment.map((x) => ({ label: label(x.label), value: x.amount, detail: `${x.count} payments` }))} format={money} empty="No payments in this period." />
          </Section>
          <Section title="Expenses">
            <BarList items={r.expensesByCategory.map((x) => ({ label: label(x.label), value: x.amount }))} format={money} empty="No expenses in this period." />
          </Section>
          <Section title="Refunds">
            {r.refunds.length === 0 ? <Text className="p-inset text-[15px] text-muted-foreground">No refunds in this period.</Text> : r.refunds.map((x, i) => <Row key={`${x.receiptNo}${i}`} title={x.reason} subtitle={`${dateOnly(x.date)} · ${label(x.method)}`} code={x.receiptNo} right={money(x.amount)} last={i === r.refunds.length - 1} />)}
          </Section>
          <Section title="Customer balances">
            {r.customerBalances.length === 0 ? <Text className="p-inset text-[15px] text-muted-foreground">Nobody owes the shop.</Text> : r.customerBalances.map((x, i) => <Row key={x.phone} title={x.name} subtitle={x.phone} right={money(x.balance)} rightTone="warning" last={i === r.customerBalances.length - 1} />)}
          </Section>
        </>
      )}
      {stock.data ? (
        <Section title="Stock valuation (today)">
          <View className="px-inset py-stack">
            <Line label="Items in stock" value={String(stock.data.unitsInStock)} />
            <Line label="Value at cost price" value={money(stock.data.stockCostValue)} strong />
            <Line label="Value at selling price" value={money(stock.data.stockSellValue)} />
            <Line label="Profit if all sold" value={money(stock.data.stockSellValue - stock.data.stockCostValue)} tone="success" />
          </View>
        </Section>
      ) : null}
      <Section title="Export your records (backup)">
        {EXPORTS.map((x, i) => (
          <Row
            key={x.kind}
            icon="square.and.arrow.down"
            title={x.title}
            subtitle={busy === x.kind ? "Preparing…" : "Spreadsheet file (CSV), opens in Excel"}
            disabled={busy !== null}
            onPress={() =>
              void run(x.kind, async () => {
                const file = await exportRecords({ kind: x.kind });
                if (file.rows === 0) return toast.show({ message: `No ${x.title.toLowerCase()} to export yet` });
                await save(file.filename, file.csv);
                if (!file.complete) toast.show({ message: `Only the first ${file.rows} rows were exported` });
              })
            }
            last={i === EXPORTS.length - 1}
          />
        ))}
      </Section>
    </ScrollView>
  );
}
