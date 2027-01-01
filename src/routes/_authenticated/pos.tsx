import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Page, Panel, type Row, useAct, useApi, useDebounced, useMe } from "@/components/shop/kit";
import { SaleDialog } from "@/components/shop/SaleDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, errorText, money, PAYMENT_METHODS } from "@/lib/shop-api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/pos")({
  head: () => ({ meta: [{ title: "Point of Sale — MAKARIOUS GADGETS" }] }),
  component: Pos,
});

interface CartLine {
  key: string;
  product: Row;
  unit: Row | null;
  quantity: number;
  discount: string;
}
interface Pay {
  id: number;
  method: string;
  amount: string;
  reference: string;
}
const num = (s: string) => {
  const n = Number(String(s).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

function Pos() {
  const me = useMe().data;
  const act = useAct();
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const [category, setCategory] = useState("all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<Row | null>(null);
  const [customer, setCustomer] = useState<Row | null>(null);
  const [custQ, setCustQ] = useState("");
  const custSearch = useDebounced(custQ);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [discount, setDiscount] = useState("");
  const [pays, setPays] = useState<Pay[]>([{ id: 1, method: "cash", amount: "", reference: "" }]);
  const [clientRef, setClientRef] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const categories = useApi<Row>(["categories"], "/categories");
  const catalog = useApi<Row>(["catalog", search, category], "/catalog", { ...(search ? { q: search } : {}), ...(category === "all" ? {} : { categoryId: category }) });
  const units = useApi<Row>(["units", picking?.["id"]], `/catalog/${picking?.["id"]}/units`, undefined, picking !== null);
  const found = useApi<Row>(["custfind", custSearch], "/customers", { q: custSearch }, custSearch.length >= 2 && !customer);

  const price = (l: CartLine) => (l.unit?.["sellingPrice"] ?? l.product["sellingPrice"]) as number;
  const subtotal = cart.reduce((t, l) => t + price(l) * l.quantity, 0);
  const lineDiscounts = cart.reduce((t, l) => t + num(l.discount), 0);
  const totalDiscount = Math.min(lineDiscounts + num(discount), subtotal);
  const shop = me?.shop;
  const tax = shop?.taxEnabled ? Math.round((subtotal - totalDiscount) * shop.taxRate) / 100 : 0;
  const total = Math.round((subtotal - totalDiscount + tax) * 100) / 100;
  const amounts = useMemo(() => pays.map((p) => (pays.length === 1 && p.amount === "" ? total : num(p.amount))), [pays, total]);
  const paid = Math.round(amounts.reduce((t, a) => t + a, 0) * 100) / 100;
  const balance = Math.round((total - paid) * 100) / 100;

  const add = (product: Row, unit: Row | null = null) => {
    if (product["trackSerial"] && !unit) return setPicking(product);
    const key = unit ? `u:${unit["id"]}` : `p:${product["id"]}`;
    const existing = cart.find((l) => l.key === key);
    if (unit && existing) return toast.error("That device is already in the cart");
    if (!unit && (existing?.quantity ?? 0) >= product["quantity"]) return toast.error(product["quantity"] === 0 ? `${product["name"]} is out of stock` : `Only ${product["quantity"]} in stock`);
    setCart(existing ? cart.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l)) : [...cart, { key, product, unit, quantity: 1, discount: "" }]);
  };

  // USB and Bluetooth scanners type the code and press Enter.
  const scan = async () => {
    const code = q.trim();
    if (code.length < 6 || /\s/.test(code)) return;
    try {
      const r = await api<Row>("GET", "/catalog/lookup", { code });
      if (!r["product"]) return toast.error(`Nothing in stock matches ${code}`);
      if (r["unit"] && r["unit"]["status"] !== "in_stock") return toast.error(`That device is not for sale (${String(r["unit"]["status"]).replace("_", " ")})`);
      add(r["product"], r["unit"]);
      setQ("");
    } catch (e) {
      toast.error(errorText(e));
    }
  };

  const complete = async () => {
    setError(null);
    if (balance < 0) return setError(`The payments add up to ${money(-balance)} more than the total.`);
    if (balance > 0 && !shop?.allowCreditSales) return setError(`${money(balance)} is still to be paid. Part payments are switched off.`);
    if (balance > 0 && !customer) return setError("Add the customer before leaving a balance.");
    try {
      const { out } = await act.mutateAsync({
        fn: () =>
          api<Row>("POST", "/sales", {
            clientRef,
            customerId: customer?.["id"] ?? null,
            discount: Math.min(num(discount), subtotal - lineDiscounts),
            items: cart.map((l) => ({ productId: l.product["id"], unitId: l.unit?.["id"] ?? null, quantity: l.quantity, discount: num(l.discount) })),
            payments: pays.map((p, i) => ({ method: p.method, amount: amounts[i] ?? 0, reference: p.reference.trim() })).filter((p) => p.amount > 0),
          }),
      });
      setDone((out as Row)["id"]);
      setCart([]);
      setCustomer(null);
      setDiscount("");
      setPays([{ id: 1, method: "cash", amount: "", reference: "" }]);
      setClientRef(crypto.randomUUID());
    } catch (e) {
      setError(errorText(e));
    }
  };

  const products = (catalog.data?.["products"] ?? []) as Row[];
  const taken = cart.flatMap((l) => (l.unit ? [l.unit["id"]] : []));

  return (
    <Page title="Point of Sale" detail="Search, scan a barcode or IMEI, then take payment.">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input autoFocus aria-label="Search or scan" className="min-w-0 flex-1 basis-60" placeholder="Search, or scan a barcode or IMEI and press Enter" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => (e.key === "Enter" ? void scan() : undefined)} />
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-52" aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {((categories.data?.["categories"] ?? []) as Row[]).map((c) => (
                  <SelectItem key={c["id"]} value={c["id"]}>
                    {c["name"]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {catalog.isLoading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Loading products…</p>
          ) : catalog.error ? (
            <p className="p-8 text-center text-sm text-destructive">{errorText(catalog.error)}</p>
          ) : products.length === 0 ? (
            <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">{search ? "No product matches." : "No products yet. Add products and receive stock first."}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => {
                const out = p["quantity"] === 0;
                return (
                  <button key={p["id"]} type="button" disabled={out} onClick={() => add(p)} className={cn("rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary disabled:opacity-50")}>
                    <p className="line-clamp-2 text-sm font-semibold">{p["name"]}</p>
                    <p className="truncate text-xs text-muted-foreground">{[p["brand"], p["storage"], p["colour"]].filter(Boolean).join(" · ") || p["sku"]}</p>
                    <p className="mt-2 font-bold tabular-nums">{money(p["sellingPrice"])}</p>
                    <p className={cn("text-xs", out ? "text-destructive" : p["quantity"] <= p["minStock"] ? "text-warning" : "text-muted-foreground")}>{out ? "Out of stock" : `${p["quantity"]} in stock`}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <Panel title={`Cart (${cart.reduce((t, l) => t + l.quantity, 0)})`} className="h-fit lg:sticky lg:top-4">
          <div className="space-y-3 p-4">
            {cart.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Choose products to start a sale.</p> : null}
            {cart.map((l) => (
              <div key={l.key} className="border-b pb-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{l.product["name"]}</p>
                    {l.unit ? <p className="font-mono text-xs text-muted-foreground">{l.unit["imei1"] ? `IMEI ${l.unit["imei1"]}` : `S/N ${l.unit["serialNumber"]}`}</p> : <p className="text-xs text-muted-foreground">{money(price(l))} each</p>}
                  </div>
                  <span className="font-semibold tabular-nums">{money(price(l) * l.quantity - num(l.discount))}</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  {l.unit ? null : (
                    <>
                      <Button size="icon-sm" variant="outline" aria-label="One less" onClick={() => setCart(cart.map((x) => (x.key === l.key ? { ...x, quantity: Math.max(1, x.quantity - 1) } : x)))}>
                        <Minus />
                      </Button>
                      <span className="w-6 text-center tabular-nums">{l.quantity}</span>
                      <Button size="icon-sm" variant="outline" aria-label="One more" onClick={() => add(l.product)}>
                        <Plus />
                      </Button>
                    </>
                  )}
                  {me?.canGiveDiscounts ? <Input aria-label={`Discount on ${l.product["name"]}`} className="ml-auto h-8 w-24" inputMode="decimal" placeholder="Discount" value={l.discount} onChange={(e) => setCart(cart.map((x) => (x.key === l.key ? { ...x, discount: e.target.value } : x)))} /> : <span className="ml-auto" />}
                  <Button size="icon-sm" variant="ghost" aria-label={`Remove ${l.product["name"]}`} onClick={() => setCart(cart.filter((x) => x.key !== l.key))}>
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))}

            <div className="space-y-1">
              <Label>Customer</Label>
              {customer ? (
                <div className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
                  <span className="min-w-0 truncate">
                    {customer["fullName"]} · {customer["phone"]}
                  </span>
                  <Button size="sm" variant="ghost" onClick={() => setCustomer(null)}>
                    Change
                  </Button>
                </div>
              ) : (
                <>
                  <Input aria-label="Find a customer" placeholder="Walk-in, or find by name or phone" value={custQ} onChange={(e) => setCustQ(e.target.value)} />
                  {((found.data?.["customers"] ?? []) as Row[]).slice(0, 5).map((c) => (
                    <button key={c["id"]} type="button" className="block w-full rounded-md border px-2 py-1.5 text-left text-sm hover:bg-accent" onClick={() => (setCustomer(c), setCustQ(""))}>
                      {c["fullName"]} · {c["phone"]}
                    </button>
                  ))}
                  <div className="flex gap-2">
                    <Input aria-label="New customer name" placeholder="New: name" value={newName} onChange={(e) => setNewName(e.target.value)} />
                    <Input aria-label="New customer phone" placeholder="Phone" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
                    <Button
                      variant="outline"
                      disabled={!newName.trim() || newPhone.replace(/\D/g, "").length < 9}
                      onClick={() =>
                        void act
                          .mutateAsync({ fn: () => api<Row>("POST", "/customers", { fullName: newName.trim(), phone: newPhone.trim() }), done: "Customer added" })
                          .then(({ out }) => (setCustomer(out as Row), setNewName(""), setNewPhone("")))
                          .catch(() => {})
                      }
                    >
                      Add
                    </Button>
                  </div>
                </>
              )}
            </div>

            {me?.canGiveDiscounts ? (
              <div className="space-y-1">
                <Label htmlFor="disc">Discount on the whole sale (GH₵)</Label>
                <Input id="disc" inputMode="decimal" placeholder="0.00" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Payment</Label>
                {pays.length < 4 ? (
                  <Button size="sm" variant="ghost" onClick={() => setPays([...pays, { id: Date.now(), method: "mtn_momo", amount: "", reference: "" }])}>
                    Split payment
                  </Button>
                ) : null}
              </div>
              {pays.map((p) => (
                <div key={p.id} className="flex flex-wrap gap-2">
                  <Select value={p.method} onValueChange={(method) => setPays(pays.map((x) => (x.id === p.id ? { ...x, method } : x)))}>
                    <SelectTrigger className="w-36" aria-label="Payment method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input aria-label="Amount" className="w-24 flex-1" inputMode="decimal" placeholder={pays.length === 1 ? total.toFixed(2) : "Amount"} value={p.amount} onChange={(e) => setPays(pays.map((x) => (x.id === p.id ? { ...x, amount: e.target.value } : x)))} />
                  {p.method === "cash" ? null : <Input aria-label="Reference" className="w-24 flex-1" placeholder="Reference" value={p.reference} onChange={(e) => setPays(pays.map((x) => (x.id === p.id ? { ...x, reference: e.target.value } : x)))} />}
                  {pays.length > 1 ? (
                    <Button size="icon" variant="ghost" aria-label="Remove payment" onClick={() => setPays(pays.filter((x) => x.id !== p.id))}>
                      <Trash2 />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="border-t pt-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{money(subtotal)}</span></div>
              {totalDiscount > 0 ? <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="tabular-nums">-{money(totalDiscount)}</span></div> : null}
              {tax > 0 ? <div className="flex justify-between"><span className="text-muted-foreground">{shop?.taxName} {shop?.taxRate}%</span><span className="tabular-nums">{money(tax)}</span></div> : null}
              <div className="flex justify-between text-lg font-bold"><span>Total</span><span className="tabular-nums">{money(total)}</span></div>
              {balance > 0 ? <div className="flex justify-between font-semibold text-warning"><span>Balance left to pay</span><span className="tabular-nums">{money(balance)}</span></div> : null}
            </div>
            {error ? (
              <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button className="h-12 w-full text-base" disabled={cart.length === 0 || act.isPending} onClick={() => void complete()}>
              {act.isPending ? "Recording…" : `Complete sale · ${money(total)}`}
            </Button>
          </div>
        </Panel>
      </div>

      <Dialog open={picking !== null} onOpenChange={(o) => (o ? undefined : setPicking(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{picking?.["name"]}</DialogTitle>
            <DialogDescription>Choose the exact device being sold.</DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {units.isLoading ? <p className="text-sm text-muted-foreground">Loading devices…</p> : null}
            {((units.data?.["units"] ?? []) as Row[])
              .filter((u) => !taken.includes(u["id"]))
              .map((u) => (
                <button key={u["id"]} type="button" className="flex w-full items-center justify-between gap-3 rounded-md border p-3 text-left hover:border-primary" onClick={() => (picking ? add(picking, u) : undefined, setPicking(null))}>
                  <span className="min-w-0">
                    <span className="block text-sm">{[u["storage"], u["colour"]].filter(Boolean).join(" · ") || "Device"}</span>
                    <span className="block font-mono text-xs text-muted-foreground">{u["imei1"] ? `IMEI ${u["imei1"]}` : `S/N ${u["serialNumber"]}`}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{money(u["sellingPrice"])}</span>
                </button>
              ))}
            {units.data && ((units.data["units"] ?? []) as Row[]).filter((u) => !taken.includes(u["id"])).length === 0 ? <p className="text-sm text-muted-foreground">None left to sell.</p> : null}
          </div>
        </DialogContent>
      </Dialog>
      <SaleDialog id={done} fresh onClose={() => setDone(null)} />
    </Page>
  );
}
