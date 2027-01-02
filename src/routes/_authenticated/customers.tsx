import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { DataTable, type FieldSpec, FormDialog, Line, Page, Pager, Panel, type Row, StatusBadge, useAct, useApi, useDebounced, useMe } from "@/components/shop/kit";
import { SaleDialog } from "@/components/shop/SaleDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, dateOnly, dateTime, label, money, warranty } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/customers")({
  head: () => ({ meta: [{ title: "Customers — MAKARIOUS GADGETS" }] }),
  component: Customers,
});

const FIELDS: FieldSpec[] = [
  { name: "fullName", label: "Full name", required: true },
  { name: "phone", label: "Phone number", type: "tel", required: true, half: true },
  { name: "email", label: "Email", type: "email", half: true },
  { name: "address", label: "Address", type: "textarea" },
];

function Customers() {
  const admin = useMe().data?.role === "admin";
  const act = useAct();
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [sale, setSale] = useState<string | null>(null);
  const list = useApi<Row>(["customers", search, page], "/customers", { ...(search ? { q: search } : {}), offset: page * 60 });
  const one = useApi<Row>(["customer", open], `/customers/${open}`, undefined, open !== null);
  const c = one.data;

  return (
    <Page title="Customers" detail="Who bought what, and who still owes." actions={<Button onClick={() => setEditing("new")}>Add customer</Button>}>
      <Input aria-label="Search customers" className="mb-3 max-w-xs" placeholder="Name or phone number" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
      <Panel>
        <DataTable
          query={list}
          rows={list.data?.["customers"]}
          onRow={(r) => setOpen(r["id"])}
          empty={search ? "No customer matches." : "No customers yet. They are added when you sell to them."}
          columns={[
            { header: "Name", cell: (r) => <span className="font-medium">{r["fullName"]}</span> },
            { header: "Phone", cell: (r) => r["phone"] },
            { header: "Purchases", right: true, cell: (r) => r["purchases"] },
            ...(admin ? [{ header: "Total spent", right: true, cell: (r: Row) => money(r["totalSpent"]) }] : []),
            { header: "Balance", right: true, cell: (r) => (r["balance"] > 0 ? <span className="font-semibold text-warning">{money(r["balance"])}</span> : "—") },
          ]}
        />
      </Panel>
      <Pager page={page} setPage={setPage} count={list.data?.["customers"]?.length ?? 0} />

      <Dialog open={open !== null} onOpenChange={(o) => (o ? undefined : setOpen(null))}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{c?.["fullName"] ?? "Customer"}</DialogTitle>
            <DialogDescription>{c ? `Customer since ${dateOnly(c["createdAt"])}` : "Loading"}</DialogDescription>
          </DialogHeader>
          {c ? (
            <>
              <div>
                <Line label="Phone" value={c["phone"]} />
                {c["email"] ? <Line label="Email" value={c["email"]} /> : null}
                {c["address"] ? <Line label="Address" value={c["address"]} /> : null}
                <Line label="Balance owed" value={money((c["sales"] as Row[]).filter((s) => s["status"] !== "cancelled").reduce((t, s) => t + s["balance"], 0))} strong />
              </div>
              <Button variant="outline" className="w-fit" onClick={() => setEditing(c)}>Edit details</Button>
              <p className="text-sm font-semibold">Receipts</p>
              {(c["sales"] as Row[]).length === 0 ? <p className="text-sm text-muted-foreground">No purchases yet.</p> : null}
              {(c["sales"] as Row[]).map((s) => (
                <button key={s["id"]} type="button" className="flex items-center justify-between gap-3 rounded-md border p-3 text-left text-sm hover:border-primary" onClick={() => setSale(s["id"])}>
                  <span><span className="font-mono font-medium">{s["receiptNo"]}</span><span className="block text-xs text-muted-foreground">{dateTime(s["createdAt"])}</span></span>
                  <span className="flex items-center gap-2"><StatusBadge status={s["status"]}>{label(s["status"])}</StatusBadge><span className="font-semibold tabular-nums">{money(s["total"])}</span></span>
                </button>
              ))}
              <p className="text-sm font-semibold">Items and warranty</p>
              {(c["purchases"] as Row[]).map((p) => (
                <div key={p["id"]} className="text-sm">
                  <p>{p["quantity"]} × {p["productName"]}</p>
                  <p className="text-xs text-muted-foreground">{p["imei"] ? `IMEI ${p["imei"]} · ` : ""}{dateOnly(p["soldAt"])} · {warranty(p["warrantyDays"])}{p["warrantyDays"] ? ` until ${dateOnly(new Date(new Date(p["soldAt"]).getTime() + p["warrantyDays"] * 86_400_000).toISOString())}` : ""}</p>
                </div>
              ))}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{one.error ? "This customer could not be opened." : "Loading…"}</p>
          )}
        </DialogContent>
      </Dialog>
      <FormDialog
        open={editing !== null}
        title={editing === "new" ? "Add customer" : "Edit customer"}
        fields={FIELDS}
        initial={editing && editing !== "new" ? editing : {}}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => (await act.mutateAsync({ fn: () => (editing === "new" ? api("POST", "/customers", v) : api("PATCH", `/customers/${(editing as Row)["id"]}`, v)), done: "Customer saved" }), setEditing(null))}
      />
      <SaleDialog id={sale} onClose={() => setSale(null)} />
    </Page>
  );
}
