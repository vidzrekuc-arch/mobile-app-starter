import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { DataTable, Page, Panel, type Row, StatusBadge, useApi, useDebounced, useMe } from "@/components/shop/kit";
import { SaleDialog } from "@/components/shop/SaleDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dateTime, label, money, PAYMENT_METHODS } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/sales")({
  head: () => ({ meta: [{ title: "Sales History — MAKARIOUS GADGETS" }] }),
  component: Sales,
});

function Sales() {
  const admin = useMe().data?.role === "admin";
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");
  const [employee, setEmployee] = useState("all");
  const [owing, setOwing] = useState(false);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const staff = useApi<Row>(["employees"], "/employees", undefined, admin);
  const input = { ...(search ? { q: search } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}), ...(status === "all" ? {} : { status }), ...(method === "all" ? {} : { method }), ...(employee === "all" ? {} : { employeeId: employee }), ...(owing ? { owing: true } : {}), offset: page * 50 };
  const list = useApi<Row>(["sales", input], "/sales", input);
  const rows = list.data?.["sales"] as Row[] | undefined;
  const reset = <T,>(set: (v: T) => void) => (v: T) => (set(v), setPage(0));

  return (
    <Page title="Sales History" detail={admin ? "Every receipt, searchable." : "The sales you recorded."}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input aria-label="Search sales" className="w-64" placeholder="Receipt, customer, phone or IMEI" value={q} onChange={(e) => reset(setQ)(e.target.value)} />
        <Input aria-label="From date" type="date" className="w-40" value={from} onChange={(e) => reset(setFrom)(e.target.value)} />
        <Input aria-label="To date" type="date" className="w-40" value={to} onChange={(e) => reset(setTo)(e.target.value)} />
        <Select value={status} onValueChange={reset(setStatus)}>
          <SelectTrigger className="w-40" aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Every status</SelectItem>
            {["completed", "partially_refunded", "refunded", "cancelled"].map((s) => (<SelectItem key={s} value={s}>{label(s)}</SelectItem>))}
          </SelectContent>
        </Select>
        <Select value={method} onValueChange={reset(setMethod)}>
          <SelectTrigger className="w-40" aria-label="Payment method"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Every payment</SelectItem>
            {PAYMENT_METHODS.map((m) => (<SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>))}
          </SelectContent>
        </Select>
        {admin ? (
          <Select value={employee} onValueChange={reset(setEmployee)}>
            <SelectTrigger className="w-40" aria-label="Employee"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everyone</SelectItem>
              {((staff.data?.["employees"] ?? []) as Row[]).map((e) => (<SelectItem key={e["id"]} value={e["id"]}>{e["fullName"] || e["email"]}</SelectItem>))}
            </SelectContent>
          </Select>
        ) : null}
        <Button variant={owing ? "default" : "outline"} aria-pressed={owing} onClick={() => reset(setOwing)(!owing)}>Owing</Button>
      </div>
      <Panel>
        <DataTable
          query={list}
          rows={rows}
          onRow={(r) => setOpen(r["id"])}
          empty="No sales match."
          columns={[
            { header: "Receipt", className: "font-mono", cell: (r) => r["receiptNo"] },
            { header: "Date", cell: (r) => dateTime(r["createdAt"]) },
            { header: "Customer", cell: (r) => r["customerName"] ?? "Walk-in" },
            { header: "Served by", cell: (r) => r["employeeName"] },
            { header: "Total", right: true, cell: (r) => money(r["total"]) },
            { header: "Paid", right: true, cell: (r) => money(r["amountPaid"]) },
            { header: "Balance", right: true, cell: (r) => (r["balance"] > 0 ? <span className="font-semibold text-warning">{money(r["balance"])}</span> : "—") },
            { header: "Status", cell: (r) => <StatusBadge status={r["status"]}>{label(r["status"])}</StatusBadge> },
          ]}
        />
      </Panel>
      <div className="mt-3 flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</Button>
        <span className="text-sm text-muted-foreground">Page {page + 1}</span>
        <Button variant="outline" size="sm" disabled={(rows?.length ?? 0) < 50} onClick={() => setPage(page + 1)}>Older</Button>
      </div>
      <SaleDialog id={open} onClose={() => setOpen(null)} />
    </Page>
  );
}
