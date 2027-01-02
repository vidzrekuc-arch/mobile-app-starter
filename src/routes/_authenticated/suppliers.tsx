import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { DataTable, type FieldSpec, FormDialog, Page, Panel, type Row, useAct, useApi } from "@/components/shop/kit";
import { Button } from "@/components/ui/button";
import { api, money } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/suppliers")({
  head: () => ({ meta: [{ title: "Suppliers — MAKARIOUS GADGETS" }] }),
  component: Suppliers,
});

const FIELDS: FieldSpec[] = [
  { name: "name", label: "Supplier name", required: true },
  { name: "contactPerson", label: "Contact person", half: true },
  { name: "phone", label: "Phone number", type: "tel", half: true },
  { name: "email", label: "Email", type: "email" },
  { name: "address", label: "Address", type: "textarea" },
];

function Suppliers() {
  const act = useAct();
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [removing, setRemoving] = useState<Row | null>(null);
  const list = useApi<Row>(["suppliers"], "/suppliers");
  return (
    <Page title="Suppliers" detail="Who you buy from and what you still owe them." actions={<Button onClick={() => setEditing("new")}>Add supplier</Button>}>
      <Panel>
        <DataTable
          query={list}
          rows={list.data?.["suppliers"]}
          empty="No suppliers yet."
          columns={[
            { header: "Supplier", cell: (r) => (<><p className="font-medium">{r["name"]}</p><p className="text-xs text-muted-foreground">{[r["contactPerson"], r["email"], r["address"]].filter(Boolean).join(" · ")}</p></>) },
            { header: "Phone", cell: (r) => r["phone"] || "—" },
            { header: "Products", right: true, cell: (r) => r["products"] },
            { header: "Bought", right: true, cell: (r) => money(r["purchasesTotal"]) },
            { header: "You owe", right: true, cell: (r) => (r["balance"] > 0 ? <span className="font-semibold text-warning">{money(r["balance"])}</span> : "—") },
            { header: "", right: true, cell: (r) => (<div className="flex justify-end gap-1"><Button size="sm" variant="outline" onClick={() => setEditing(r)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => setRemoving(r)}>Delete</Button></div>) },
          ]}
        />
      </Panel>
      <FormDialog
        open={editing !== null}
        title={editing === "new" ? "Add supplier" : "Edit supplier"}
        fields={FIELDS}
        initial={editing && editing !== "new" ? editing : {}}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => (await act.mutateAsync({ fn: () => (editing === "new" ? api("POST", "/suppliers", v) : api("PATCH", `/suppliers/${(editing as Row)["id"]}`, v)), done: "Supplier saved" }), setEditing(null))}
      />
      <FormDialog open={removing !== null} title={`Delete ${removing?.["name"] ?? ""}?`} description="Past deliveries stay in the records without the supplier's name." submitLabel="Delete" fields={[]} onClose={() => setRemoving(null)} onSubmit={async () => (await act.mutateAsync({ fn: () => api("DELETE", `/suppliers/${removing?.["id"]}`), done: "Supplier deleted" }), setRemoving(null))} />
    </Page>
  );
}
