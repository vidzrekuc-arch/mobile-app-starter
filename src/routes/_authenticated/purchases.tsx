import { createFileRoute } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { DataTable, FormDialog, Page, Panel, type Row, useAct, useApi } from "@/components/shop/kit";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api, dateTime, errorText, money } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/purchases")({
  head: () => ({ meta: [{ title: "Purchases — MAKARIOUS GADGETS" }] }),
  component: Purchases,
});

interface Draft {
  key: number;
  productId: string;
  quantity: string;
  unitCost: string;
  codes: string;
}
const blank = (): Draft => ({ key: Date.now() + Math.random(), productId: "", quantity: "1", unitCost: "", codes: "" });

function Purchases() {
  const act = useAct();
  const [open, setOpen] = useState(false);
  const [paying, setPaying] = useState<Row | null>(null);
  const [supplier, setSupplier] = useState("none");
  const [reference, setReference] = useState("");
  const [paid, setPaid] = useState("");
  const [lines, setLines] = useState<Draft[]>([blank()]);
  const [error, setError] = useState<string | null>(null);
  const list = useApi<Row>(["purchases"], "/stock/receipts", {});
  const suppliers = (useApi<Row>(["suppliers"], "/suppliers").data?.["suppliers"] ?? []) as Row[];
  const products = (useApi<Row>(["products", "", "all", "pick"], "/products", { filter: "all" }).data?.["products"] ?? []) as Row[];
  const set = (key: number, patch: Partial<Draft>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const total = lines.reduce((t, l) => {
    const p = products.find((x) => x["id"] === l.productId);
    const n = p?.["trackSerial"] ? l.codes.split(/\n/).filter((c) => c.trim()).length : Number(l.quantity) || 0;
    return t + n * (Number(l.unitCost) || 0);
  }, 0);

  const save = async () => {
    setError(null);
    const items: Row[] = [];
    for (const l of lines) {
      const p = products.find((x) => x["id"] === l.productId);
      if (!p) return setError("Choose a product on every line.");
      const unitCost = Number(l.unitCost);
      if (!Number.isFinite(unitCost) || unitCost < 0 || l.unitCost === "") return setError(`Enter the cost of each ${p["name"]}.`);
      if (p["trackSerial"]) {
        const codes = l.codes.split(/\n/).map((c) => c.trim()).filter(Boolean);
        if (codes.length === 0) return setError(`Enter the IMEI or serial number of each ${p["name"]}, one per line.`);
        items.push({
          productId: p["id"],
          unitCost,
          units: codes.map((c) => {
            const [a = "", b = ""] = c.split(/[,\s]+/);
            return /^\d{15}$/.test(a) ? { imei1: a, ...(/^\d{15}$/.test(b) ? { imei2: b } : {}) } : { serialNumber: a };
          }),
        });
      } else {
        const quantity = Math.round(Number(l.quantity));
        if (!(quantity > 0)) return setError(`Enter how many ${p["name"]} arrived.`);
        items.push({ productId: p["id"], unitCost, quantity });
      }
    }
    try {
      await act.mutateAsync({ fn: () => api("POST", "/stock/receipts", { supplierId: supplier === "none" ? null : supplier, reference: reference.trim(), amountPaid: paid === "" ? total : Number(paid) || 0, items }), done: "Stock received" });
      setOpen(false);
      setLines([blank()]);
      setReference("");
      setPaid("");
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page title="Purchases" detail="Deliveries from suppliers. Receiving a delivery is what adds stock." actions={<Button onClick={() => (setError(null), setOpen(true))}>Receive stock</Button>}>
      <Panel>
        <DataTable
          query={list}
          rows={list.data?.["purchases"]}
          empty="No deliveries recorded yet."
          columns={[
            { header: "Received", cell: (r) => dateTime(r["receivedAt"]) },
            { header: "Supplier", cell: (r) => (<><p className="font-medium">{r["supplierName"] ?? "No supplier"}</p>{r["reference"] ? <p className="text-xs text-muted-foreground">Ref {r["reference"]}</p> : null}</>) },
            { header: "Items", cell: (r) => (r["items"] as Row[]).map((i) => `${i["quantity"]} × ${i["productName"]}`).join(", ") },
            { header: "Cost", right: true, cell: (r) => money(r["totalCost"]) },
            { header: "Paid", right: true, cell: (r) => money(r["amountPaid"]) },
            { header: "Owed", right: true, cell: (r) => (r["totalCost"] - r["amountPaid"] > 0 ? <span className="font-semibold text-warning">{money(r["totalCost"] - r["amountPaid"])}</span> : "—") },
            { header: "", right: true, cell: (r) => (r["totalCost"] - r["amountPaid"] > 0 ? <Button size="sm" variant="outline" onClick={() => setPaying(r)}>Pay</Button> : null) },
          ]}
        />
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Receive stock</DialogTitle>
            <DialogDescription>Phones and other tracked devices are received one IMEI or serial number per line.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Supplier</Label>
              <Select value={supplier} onValueChange={setSupplier}>
                <SelectTrigger className="w-full" aria-label="Supplier"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No supplier</SelectItem>
                  {suppliers.map((s) => (<SelectItem key={s["id"]} value={s["id"]}>{s["name"]}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ref">Invoice or reference</Label>
              <Input id="ref" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          </div>
          {lines.map((l) => {
            const p = products.find((x) => x["id"] === l.productId);
            return (
              <div key={l.key} className="space-y-2 rounded-lg border p-3">
                <div className="flex flex-wrap gap-2">
                  <Select value={l.productId} onValueChange={(productId) => set(l.key, { productId, unitCost: l.unitCost || String(products.find((x) => x["id"] === productId)?.["purchasePrice"] ?? "") })}>
                    <SelectTrigger className="min-w-0 flex-1 basis-56" aria-label="Product"><SelectValue placeholder="Choose product" /></SelectTrigger>
                    <SelectContent>
                      {products.map((x) => (<SelectItem key={x["id"]} value={x["id"]}>{x["name"]}</SelectItem>))}
                    </SelectContent>
                  </Select>
                  {p?.["trackSerial"] ? null : <Input aria-label="Quantity" className="w-24" inputMode="numeric" placeholder="Qty" value={l.quantity} onChange={(e) => set(l.key, { quantity: e.target.value })} />}
                  <Input aria-label="Cost each" className="w-32" inputMode="decimal" placeholder="Cost each" value={l.unitCost} onChange={(e) => set(l.key, { unitCost: e.target.value })} />
                  {lines.length > 1 ? <Button size="icon" variant="ghost" aria-label="Remove line" onClick={() => setLines(lines.filter((x) => x.key !== l.key))}><Trash2 /></Button> : null}
                </div>
                {p?.["trackSerial"] ? <Textarea aria-label="IMEI or serial numbers" rows={4} className="font-mono text-sm" placeholder={"One device per line. Scan or type:\n356938035643809\n356938035643817, 356938035643825 (second IMEI)"} value={l.codes} onChange={(e) => set(l.key, { codes: e.target.value })} /> : null}
              </div>
            );
          })}
          <Button variant="outline" className="w-fit" onClick={() => setLines([...lines, blank()])}>Add another product</Button>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <Label htmlFor="paid">Paid to the supplier now (GH₵)</Label>
              <Input id="paid" className="w-44" inputMode="decimal" placeholder={total.toFixed(2)} value={paid} onChange={(e) => setPaid(e.target.value)} />
            </div>
            <p className="text-lg font-bold tabular-nums">Total {money(total)}</p>
          </div>
          {error ? <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={act.isPending} onClick={() => void save()}>{act.isPending ? "Saving…" : "Receive stock"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <FormDialog
        open={paying !== null}
        title="Pay supplier"
        description={`${money((paying?.["totalCost"] ?? 0) - (paying?.["amountPaid"] ?? 0))} is owed on this delivery.`}
        submitLabel="Record payment"
        initial={{ amount: String((paying?.["totalCost"] ?? 0) - (paying?.["amountPaid"] ?? 0)) }}
        fields={[{ name: "amount", label: "Amount (GH₵)", type: "money", required: true }]}
        onClose={() => setPaying(null)}
        onSubmit={async (v) => (await act.mutateAsync({ fn: () => api("PATCH", `/stock/receipts/${paying?.["id"]}`, { amount: v["amount"] }), done: "Payment recorded" }), setPaying(null))}
      />
    </Page>
  );
}
