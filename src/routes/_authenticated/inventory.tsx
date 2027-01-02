import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { DataTable, Page, Pager, Panel, Pick, type Row, StatusBadge, useApi, useDebounced, useMe } from "@/components/shop/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dateTime, label, money } from "@/lib/shop-api";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({ meta: [{ title: "Inventory — MAKARIOUS GADGETS" }] }),
  component: Inventory,
});

const VIEWS = [
  { label: "Stock levels", value: "levels" },
  { label: "Stock history", value: "history" },
] as const;

function Inventory() {
  const admin = useMe().data?.role === "admin";
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("levels");
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const [page, setPage] = useState(0);
  const levels = useApi<Row>(["catalog", search, "all", page], "/catalog", { ...(search ? { q: search } : {}), offset: page * 60 });
  const moves = useApi<Row>(["movements", page], "/stock", { offset: page * 60 }, admin && view === "history");

  return (
    <Page
      title="Inventory"
      detail="What is on the shelf right now."
      actions={
        admin ? (
          <>
            <Button asChild variant="outline">
              <Link to="/products">Adjust stock</Link>
            </Button>
            <Button asChild>
              <Link to="/purchases">Receive stock</Link>
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {admin ? <Pick options={VIEWS} value={view} onChange={(v) => (setView(v), setPage(0))} /> : null}
        {view === "levels" ? <Input aria-label="Search stock" className="max-w-xs" placeholder="Search products" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} /> : null}
      </div>
      <Panel>
        {view === "levels" ? (
          <DataTable
            query={levels}
            rows={levels.data?.["products"]}
            empty={search ? "No product matches." : "No products yet."}
            columns={[
              { header: "Product", cell: (p) => (<><p className="font-medium">{p["name"]}</p><p className="text-xs text-muted-foreground">{[p["brand"], p["storage"], p["colour"]].filter(Boolean).join(" · ") || p["sku"]}</p></>) },
              { header: "Price", right: true, cell: (p) => money(p["sellingPrice"]) },
              { header: "In stock", right: true, cell: (p) => p["quantity"] },
              { header: "Minimum", right: true, cell: (p) => p["minStock"] },
              { header: "Level", cell: (p) => (p["quantity"] === 0 ? <StatusBadge status="out">Out of stock</StatusBadge> : p["quantity"] <= p["minStock"] ? <StatusBadge status="low">Low stock</StatusBadge> : <StatusBadge status="active">OK</StatusBadge>) },
            ]}
          />
        ) : (
          <DataTable
            query={moves}
            rows={moves.data?.["movements"]}
            empty="No stock has moved yet."
            columns={[
              { header: "When", cell: (m) => dateTime(m["createdAt"]) },
              { header: "Product", cell: (m) => m["productName"] },
              { header: "What", cell: (m) => label(m["type"]) },
              { header: "Change", right: true, cell: (m) => (m["quantity"] > 0 ? `+${m["quantity"]}` : m["quantity"]) },
              { header: "Balance", right: true, cell: (m) => m["balanceAfter"] },
              { header: "Reason", cell: (m) => m["reason"] },
              { header: "By", cell: (m) => m["userName"] },
            ]}
          />
        )}
      </Panel>
      <Pager page={page} setPage={setPage} count={(view === "levels" ? levels.data?.["products"]?.length : moves.data?.["movements"]?.length) ?? 0} />
    </Page>
  );
}
