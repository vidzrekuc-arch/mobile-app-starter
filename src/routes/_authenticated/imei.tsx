import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { DataTable, FormDialog, Line, Page, Pager, Panel, type Row, StatusBadge, useAct, useApi, useDebounced } from "@/components/shop/kit";
import { SaleDialog } from "@/components/shop/SaleDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, dateTime, label, money, warranty } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/imei")({
  head: () => ({ meta: [{ title: "IMEI Management — MAKARIOUS GADGETS" }] }),
  component: Imei,
});

const STATUSES = ["in_stock", "reserved", "sold", "returned", "defective", "under_repair"];

function Imei() {
  const act = useAct();
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [changing, setChanging] = useState(false);
  const [sale, setSale] = useState<string | null>(null);
  const list = useApi<Row>(["unitsearch", search, status, page], "/units", { ...(search ? { q: search } : {}), ...(status === "all" ? {} : { status }), offset: page * 60 });
  const one = useApi<Row>(["unit", open], `/units/${open}`, undefined, open !== null);
  const u = one.data?.["unit"] as Row | undefined;

  return (
    <Page title="IMEI Management" detail="Every device by its own IMEI or serial number, from delivery to sale.">
      <div className="mb-3 flex flex-wrap gap-2">
        <Input aria-label="Search IMEI" className="max-w-xs" placeholder="IMEI, serial number or product" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
        <Select value={status} onValueChange={(s) => (setStatus(s), setPage(0))}>
          <SelectTrigger className="w-44" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Every status</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {label(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Panel>
        <DataTable
          query={list}
          rows={list.data?.["units"]}
          onRow={(r) => setOpen(r["id"])}
          empty={search || status !== "all" ? "No device matches." : "No devices yet. Receive phones with their IMEI numbers under Purchases."}
          columns={[
            { header: "Product", cell: (r) => (<><p className="font-medium">{r["productName"]}</p><p className="text-xs text-muted-foreground">{[r["storage"], r["colour"]].filter(Boolean).join(" · ")}</p></>) },
            { header: "IMEI 1", className: "font-mono text-xs", cell: (r) => r["imei1"] ?? "—" },
            { header: "IMEI 2", className: "font-mono text-xs", cell: (r) => r["imei2"] ?? "—" },
            { header: "Serial", className: "font-mono text-xs", cell: (r) => r["serialNumber"] ?? "—" },
            { header: "Cost", right: true, cell: (r) => money(r["purchasePrice"]) },
            { header: "Status", cell: (r) => <StatusBadge status={r["status"]}>{label(r["status"])}</StatusBadge> },
            { header: "Received", cell: (r) => dateTime(r["receivedAt"]) },
          ]}
        />
      </Panel>
      <Pager page={page} setPage={setPage} count={list.data?.["units"]?.length ?? 0} />

      <Dialog open={open !== null} onOpenChange={(o) => (o ? undefined : setOpen(null))}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{u?.["productName"] ?? "Device"}</DialogTitle>
            <DialogDescription>{u ? [u["storage"], u["colour"]].filter(Boolean).join(" · ") || "Device record" : "Loading"}</DialogDescription>
          </DialogHeader>
          {u && one.data ? (
            <>
              <div>
                <Line label="Status" value={label(u["status"])} strong />
                {u["imei1"] ? <Line label="IMEI 1" value={u["imei1"]} /> : null}
                {u["imei2"] ? <Line label="IMEI 2" value={u["imei2"]} /> : null}
                {u["serialNumber"] ? <Line label="Serial number" value={u["serialNumber"]} /> : null}
                <Line label="Purchase price" value={money(u["purchasePrice"])} />
                {u["sellingPrice"] !== null ? <Line label="Selling price" value={money(u["sellingPrice"])} /> : null}
                <Line label="Warranty" value={warranty(u["warrantyDays"])} />
                <Line label="Supplier" value={one.data["supplierName"] ?? "Not recorded"} />
                <Line label="Received" value={dateTime(u["receivedAt"])} />
                {u["soldAt"] ? <Line label="Sold" value={`${dateTime(u["soldAt"])}${one.data["customerName"] ? ` to ${one.data["customerName"]}` : ""}`} /> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {u["status"] !== "sold" ? <Button variant="outline" onClick={() => setChanging(true)}>Change status</Button> : null}
                {u["saleId"] ? <Button variant="outline" onClick={() => setSale(u["saleId"])}>Open receipt {one.data["receiptNo"]}</Button> : null}
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">History</p>
                {(one.data["history"] as Row[]).map((h) => (
                  <div key={h["id"]} className="border-l-2 border-primary/40 py-1.5 pl-3 text-sm">
                    <p>{label(h["event"])}{h["fromStatus"] ? `: ${label(h["fromStatus"])} → ${label(h["toStatus"])}` : ""}</p>
                    <p className="text-xs text-muted-foreground">{dateTime(h["createdAt"])} · {h["userName"]}{h["note"] ? ` · ${h["note"]}` : ""}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{one.error ? "This device could not be opened." : "Loading…"}</p>
          )}
        </DialogContent>
      </Dialog>
      <FormDialog
        open={changing}
        title="Change device status"
        description="The change is written into this device's history."
        initial={{ status: u?.["status"] }}
        fields={[
          { name: "status", label: "New status", type: "select", required: true, options: STATUSES.filter((s) => s !== "sold").map((s) => ({ label: label(s), value: s })) },
          { name: "note", label: "Reason", type: "textarea", required: true },
        ]}
        onClose={() => setChanging(false)}
        onSubmit={async (v) => (await act.mutateAsync({ fn: () => api("PATCH", `/units/${open}`, { status: v["status"], note: v["note"] }), done: "Status changed" }), setChanging(false))}
      />
      <SaleDialog id={sale} onClose={() => setSale(null)} />
    </Page>
  );
}
