import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { DataTable, type FieldSpec, Pager, FormDialog, Page, Panel, Pick, type Row, StatusBadge, useAct, useApi, useDebounced } from "@/components/shop/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, money } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/products")({
  head: () => ({ meta: [{ title: "Products — MAKARIOUS GADGETS" }] }),
  component: Products,
});

const FILTERS = [
  { label: "All", value: "all" },
  { label: "Low stock", value: "low" },
  { label: "Out of stock", value: "out" },
  { label: "Not on sale", value: "inactive" },
] as const;

function Products() {
  const act = useAct();
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [adjusting, setAdjusting] = useState<Row | null>(null);
  const [removing, setRemoving] = useState<Row | null>(null);
  const [addCat, setAddCat] = useState(false);
  const [page, setPage] = useState(0);
  const list = useApi<Row>(["products", search, filter, page], "/products", { filter, ...(search ? { q: search } : {}), offset: page * 60 });
  const cats = ((useApi<Row>(["categories"], "/categories").data?.["categories"] ?? []) as Row[]).map((c) => ({ label: c["name"] as string, value: c["id"] as string }));
  const sups = ((useApi<Row>(["suppliers"], "/suppliers").data?.["suppliers"] ?? []) as Row[]).map((c) => ({ label: c["name"] as string, value: c["id"] as string }));

  const fields: FieldSpec[] = [
    { name: "name", label: "Product name", required: true },
    { name: "categoryId", label: "Category", type: "select", options: cats, required: true, half: true },
    { name: "supplierId", label: "Supplier", type: "select", options: [{ label: "No supplier", value: "none" }, ...sups], half: true },
    { name: "brand", label: "Brand", half: true },
    { name: "model", label: "Model", half: true },
    { name: "storage", label: "Storage", placeholder: "128GB", half: true },
    { name: "ram", label: "RAM", placeholder: "8GB", half: true },
    { name: "colour", label: "Colour", half: true },
    { name: "condition", label: "Condition", type: "select", half: true, options: [{ label: "New", value: "new" }, { label: "Used", value: "used" }, { label: "Refurbished", value: "refurbished" }] },
    { name: "purchasePrice", label: "Purchase price (GH₵)", type: "money", half: true },
    { name: "sellingPrice", label: "Selling price (GH₵)", type: "money", required: true, half: true },
    { name: "wholesalePrice", label: "Wholesale price (GH₵)", type: "money", half: true },
    { name: "minStock", label: "Minimum stock level", type: "number", half: true, hint: "You are warned at or below this." },
    { name: "barcode", label: "Barcode", half: true },
    { name: "sku", label: "SKU", half: true, hint: "Leave empty to have one made." },
    { name: "warrantyDays", label: "Warranty (days)", type: "number", half: true },
    { name: "status", label: "Status", type: "select", half: true, options: [{ label: "On sale", value: "active" }, { label: "Not on sale", value: "inactive" }] },
    { name: "trackSerial", label: "Track each unit by IMEI or serial number", type: "switch", hint: "For phones, tablets, watches and laptops. Each device is received and sold by its own number." },
    { name: "description", label: "Description", type: "textarea" },
  ];

  return (
    <Page
      title="Products"
      detail="What the shop sells, its prices and its stock levels."
      actions={
        <>
          <Button variant="outline" onClick={() => setAddCat(true)}>
            Add category
          </Button>
          <Button onClick={() => setEditing("new")}>Add product</Button>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input aria-label="Search products" className="max-w-xs" placeholder="Name, brand, barcode or SKU" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
        <Pick options={FILTERS} value={filter} onChange={(f) => (setFilter(f), setPage(0))} />
      </div>
      <Panel>
        <DataTable
          query={list}
          rows={list.data?.["products"]}
          empty={search || filter !== "all" ? "No product matches." : "No products yet. Add your first product."}
          columns={[
            { header: "Product", cell: (p) => (<><p className="font-medium">{p["name"]}</p><p className="text-xs text-muted-foreground">{[p["brand"], p["storage"], p["colour"], p["sku"]].filter(Boolean).join(" · ")}</p></>) },
            { header: "Cost", right: true, cell: (p) => money(p["purchasePrice"]) },
            { header: "Price", right: true, cell: (p) => money(p["sellingPrice"]) },
            { header: "Stock", right: true, cell: (p) => `${p["quantity"]} / min ${p["minStock"]}` },
            { header: "Status", cell: (p) => (p["status"] !== "active" ? <StatusBadge status="inactive">Not on sale</StatusBadge> : p["quantity"] === 0 ? <StatusBadge status="out">Out of stock</StatusBadge> : p["quantity"] <= p["minStock"] ? <StatusBadge status="low">Low stock</StatusBadge> : <StatusBadge status="active">In stock</StatusBadge>) },
            {
              header: "",
              right: true,
              cell: (p) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="outline" onClick={() => setEditing(p)}>Edit</Button>
                  {p["trackSerial"] ? null : <Button size="sm" variant="outline" onClick={() => setAdjusting(p)}>Adjust</Button>}
                  <Button size="sm" variant="ghost" onClick={() => setRemoving(p)}>Delete</Button>
                </div>
              ),
            },
          ]}
        />
      </Panel>
      <Pager page={page} setPage={setPage} count={list.data?.["products"]?.length ?? 0} />

      <FormDialog
        open={editing !== null}
        title={editing === "new" ? "Add product" : "Edit product"}
        description="Stock is added by receiving it, not here."
        fields={fields}
        initial={editing && editing !== "new" ? { ...editing, supplierId: editing["supplierId"] ?? "none", purchasePrice: String(editing["purchasePrice"]), sellingPrice: String(editing["sellingPrice"]), wholesalePrice: editing["wholesalePrice"] === null ? "" : String(editing["wholesalePrice"]), minStock: String(editing["minStock"]), warrantyDays: String(editing["warrantyDays"]), barcode: editing["barcode"] ?? "" } : { condition: "new", status: "active", supplierId: "none", minStock: "2", warrantyDays: "0", trackSerial: false }}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          const body = { ...v, supplierId: v["supplierId"] === "none" || !v["supplierId"] ? null : v["supplierId"], barcode: v["barcode"] ? v["barcode"] : null, wholesalePrice: v["wholesalePrice"] ?? null };
          if (!body["sku"]) delete body["sku"];
          await act.mutateAsync({ fn: () => (editing === "new" ? api("POST", "/products", body) : api("PATCH", `/products/${(editing as Row)["id"]}`, body)), done: "Product saved" });
          setEditing(null);
        }}
      />
      <FormDialog
        open={adjusting !== null}
        title={`Adjust stock: ${adjusting?.["name"] ?? ""}`}
        description={`${adjusting?.["quantity"] ?? 0} in stock now. Every change is recorded with your name and reason.`}
        submitLabel="Record change"
        initial={{ type: "adjustment" }}
        fields={[
          { name: "type", label: "What happened", type: "select", required: true, options: [{ label: "Count correction", value: "adjustment" }, { label: "Damaged or defective", value: "damaged" }, { label: "Returned to supplier", value: "supplier_return" }] },
          { name: "change", label: "Change in quantity", required: true, placeholder: "-2 to take out, 3 to add", hint: "Damaged and supplier returns always take stock out." },
          { name: "reason", label: "Reason", type: "textarea", required: true },
        ]}
        onClose={() => setAdjusting(null)}
        onSubmit={async (v) => {
          let change = Math.round(Number(v["change"]));
          if (!Number.isFinite(change) || change === 0) throw new Error("Enter how many to add or take out.");
          if (v["type"] !== "adjustment") change = -Math.abs(change);
          await act.mutateAsync({ fn: () => api("POST", "/stock", { productId: adjusting?.["id"], change, type: v["type"], reason: v["reason"] }), done: "Stock updated" });
          setAdjusting(null);
        }}
      />
      <FormDialog
        open={removing !== null}
        title={`Delete ${removing?.["name"] ?? ""}?`}
        description="A product that has been sold or received is kept in the records and only taken off sale."
        submitLabel="Delete"
        fields={[]}
        onClose={() => setRemoving(null)}
        onSubmit={async () => {
          const { out } = await act.mutateAsync({ fn: () => api<Row>("DELETE", `/products/${removing?.["id"]}`) });
          toast.success((out as Row)["deleted"] ? "Product deleted" : "Product taken off sale (it has records)");
          setRemoving(null);
        }}
      />
      <FormDialog open={addCat} title="Add category" fields={[{ name: "name", label: "Category name", required: true }]} onClose={() => setAddCat(false)} onSubmit={async (v) => (await act.mutateAsync({ fn: () => api("POST", "/categories", { name: v["name"] }), done: "Category added" }), setAddCat(false))} />
    </Page>
  );
}
