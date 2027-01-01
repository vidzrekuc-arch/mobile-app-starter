import { MessageCircle, Printer } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api, dateTime, label, money, PAYMENT_METHODS, printHtml, warranty } from "@/lib/shop-api";

import { receiptHtml, receiptText, whatsappNumber } from "../../../expo/lib/receipt";
import { FormDialog, Line, type Row, StatusBadge, useAct, useApi, useMe } from "./kit";

const methods = PAYMENT_METHODS.map((m) => ({ label: m.label, value: m.value as string }));

/** A receipt with everything that can be done to it: print, send, take a payment, return items, cancel. */
export function SaleDialog({ id, onClose, fresh }: { id: string | null; onClose: () => void; fresh?: boolean }) {
  const me = useMe().data;
  const admin = me?.role === "admin";
  const sale = useApi<Row>(["sale", id], `/sales/${id}`, undefined, id !== null);
  const act = useAct();
  const [sheet, setSheet] = useState<"pay" | "cancel" | "return" | null>(null);
  const [qty, setQty] = useState<Record<string, string>>({});
  const s = sale.data;
  const returnable = s && s["status"] !== "cancelled" ? (s["items"] as Row[]).filter((i) => i["quantity"] - i["returnedQty"] - i["pendingReturnQty"] > 0) : [];

  return (
    <Dialog open={id !== null} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{s ? `Receipt ${s["receiptNo"]}` : "Receipt"}</DialogTitle>
          <DialogDescription>{fresh ? "Sale recorded. Stock has been updated." : s ? dateTime(s["createdAt"]) : "Loading the receipt"}</DialogDescription>
        </DialogHeader>
        {!s ? (
          sale.error ? (
            <p className="text-sm text-destructive">This receipt could not be opened.</p>
          ) : (
            <Skeleton className="h-64 w-full" />
          )
        ) : (
          <>
            <div className="rounded-lg border p-4">
              <p className="text-center text-lg font-black tracking-wide">{s["shop"]["shopName"]}</p>
              <p className="text-center text-xs text-muted-foreground">{[s["shop"]["address"], s["shop"]["phone"]].filter(Boolean).join(" · ")}</p>
              <div className="my-3 flex items-start justify-between gap-3 border-t pt-3">
                <div className="min-w-0">
                  <p className="font-mono font-bold">{s["receiptNo"]}</p>
                  <p className="text-xs text-muted-foreground">{dateTime(s["createdAt"])}</p>
                  <p className="mt-1 text-sm">{s["customer"] ? `${s["customer"]["fullName"]} · ${s["customer"]["phone"]}` : "Walk-in customer"}</p>
                  <p className="text-xs text-muted-foreground">Served by {s["employeeName"] || "staff"}</p>
                </div>
                <StatusBadge status={s["status"]}>{label(s["status"])}</StatusBadge>
              </div>
              {s["cancelReason"] ? <p className="mb-2 text-sm text-destructive">Cancelled: {s["cancelReason"]}</p> : null}
              <div className="space-y-2 border-t pt-3">
                {(s["items"] as Row[]).map((i) => (
                  <div key={i["id"]} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="min-w-0 font-medium">{i["productName"]}</span>
                      <span className="font-semibold tabular-nums">{money(i["lineTotal"])}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {i["quantity"]} × {money(i["unitPrice"])}
                      {i["discount"] > 0 ? ` − ${money(i["discount"])}` : ""}
                      {i["warrantyDays"] ? ` · ${warranty(i["warrantyDays"])}` : ""}
                    </p>
                    {i["imei"] ? <p className="font-mono text-xs text-muted-foreground">IMEI/Serial {i["imei"]}</p> : null}
                    {i["returnedQty"] > 0 ? <p className="text-xs text-destructive">{i["returnedQty"]} returned</p> : null}
                    {i["pendingReturnQty"] > 0 ? <p className="text-xs text-warning">{i["pendingReturnQty"]} waiting for the owner's decision</p> : null}
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t pt-2">
                <Line label="Subtotal" value={money(s["subtotal"])} />
                {s["discount"] > 0 ? <Line label="Discount" value={`-${money(s["discount"])}`} /> : null}
                {s["tax"] > 0 ? <Line label={`${s["shop"]["taxName"]} ${s["shop"]["taxRate"]}%`} value={money(s["tax"])} /> : null}
                <Line label="Total" value={money(s["total"])} strong />
                {(s["payments"] as Row[]).map((p) => (
                  <Line key={p["id"]} label={`${label(p["method"])}${p["reference"] ? ` · ${p["reference"]}` : ""}`} value={money(p["amount"])} />
                ))}
                <Line label="Amount paid" value={money(s["amountPaid"])} />
                {s["balance"] > 0 ? <Line label="Balance owed" value={money(s["balance"])} tone="warning" strong /> : null}
                {s["refundedTotal"] > 0 ? <Line label="Refunded" value={money(s["refundedTotal"])} tone="destructive" /> : null}
                {admin && s["profit"] !== null && s["status"] !== "cancelled" ? <Line label="Profit on this sale (only you see this)" value={money(s["profit"])} tone="success" /> : null}
              </div>
              <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">{s["shop"]["returnPolicy"]}</p>
              <p className="mt-2 text-center text-xs">{s["shop"]["receiptFooter"]}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => printHtml(receiptHtml(s as never))}>
                <Printer /> Print or save PDF
              </Button>
              <Button variant="outline" onClick={() => window.open(`https://wa.me/${s["customer"] ? whatsappNumber(s["customer"]["phone"]) : ""}?text=${encodeURIComponent(receiptText(s as never))}`, "_blank", "noopener")}>
                <MessageCircle /> WhatsApp
              </Button>
              {s["balance"] > 0 && s["status"] !== "cancelled" ? (
                <Button variant="outline" onClick={() => setSheet("pay")}>
                  Take payment
                </Button>
              ) : null}
              {returnable.length > 0 && me?.canProcessReturns ? (
                <Button variant="outline" onClick={() => (setQty({}), setSheet("return"))}>
                  Return items
                </Button>
              ) : null}
              {admin && s["status"] === "completed" ? (
                <Button variant="destructive" onClick={() => setSheet("cancel")}>
                  Cancel sale
                </Button>
              ) : null}
            </div>
            <FormDialog
              open={sheet === "pay"}
              title="Take payment"
              description={`${money(s["balance"])} is owed on this receipt.`}
              submitLabel="Record payment"
              initial={{ method: "cash", amount: String(s["balance"]) }}
              fields={[
                { name: "method", label: "Paid by", type: "select", options: methods, required: true, half: true },
                { name: "amount", label: "Amount (GH₵)", type: "money", required: true, half: true },
                { name: "reference", label: "Reference", placeholder: "Transaction ID (not needed for cash)" },
              ]}
              onClose={() => setSheet(null)}
              onSubmit={async (v) => {
                await act.mutateAsync({ fn: () => api("POST", `/sales/${s["id"]}`, { method: v["method"], amount: v["amount"], reference: v["reference"] ?? "" }), done: "Payment recorded" });
                setSheet(null);
              }}
            />
            <FormDialog
              open={sheet === "cancel"}
              title="Cancel this sale"
              description="The receipt stays in the records marked as cancelled and every item goes back into stock. This cannot be undone."
              submitLabel="Cancel sale"
              fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
              onClose={() => setSheet(null)}
              onSubmit={async (v) => {
                await act.mutateAsync({ fn: () => api("DELETE", `/sales/${s["id"]}`, { reason: v["reason"] }), done: "Sale cancelled, stock restored" });
                setSheet(null);
              }}
            />
            <FormDialog
              open={sheet === "return"}
              title="Return items"
              description="Returned items stay out of stock until the owner has inspected them."
              submitLabel="Record return"
              initial={{ refundMethod: "cash", condition: "needs_inspection" }}
              fields={[
                { name: "reason", label: "Reason for the return", type: "textarea", required: true },
                { name: "condition", label: "Condition", type: "select", half: true, options: [{ label: "Needs inspection", value: "needs_inspection" }, { label: "Looks resalable", value: "resalable" }, { label: "Defective", value: "defective" }] },
                { name: "refundMethod", label: "Refund by", type: "select", half: true, options: methods },
              ]}
              extra={
                <div className="space-y-2">
                  <p className="text-sm font-medium">How many of each are coming back</p>
                  {returnable.map((i) => (
                    <div key={i["id"]} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1 text-sm">
                        {i["productName"]}
                        {i["imei"] ? <span className="block font-mono text-xs text-muted-foreground">{i["imei"]}</span> : null}
                      </span>
                      <Input aria-label={`Quantity of ${i["productName"]}`} className="w-20" inputMode="numeric" placeholder="0" value={qty[i["id"]] ?? ""} onChange={(e) => setQty({ ...qty, [i["id"]]: e.target.value })} />
                      <span className="text-xs text-muted-foreground">of {i["quantity"] - i["returnedQty"] - i["pendingReturnQty"]}</span>
                    </div>
                  ))}
                </div>
              }
              onClose={() => setSheet(null)}
              onSubmit={async (v) => {
                const items = returnable.map((i) => ({ saleItemId: i["id"], quantity: Math.round(Number(qty[i["id"]] ?? 0)), condition: v["condition"] })).filter((i) => i.quantity > 0);
                if (items.length === 0) throw new Error("Enter how many of at least one item are being returned.");
                await act.mutateAsync({ fn: () => api("POST", "/refunds", { saleId: s["id"], reason: v["reason"], refundMethod: v["refundMethod"], items }), done: admin ? "Return recorded" : "Sent to the owner to approve" });
                setSheet(null);
              }}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
