import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeftRight, BarChart3, Bell, Boxes, LayoutDashboard, LogOut, Menu, Package, Receipt, Settings, ShoppingCart, Smartphone, Truck, Undo2, UserCog, Users, Wallet,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { useMe } from "@/components/shop/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { api, errorText } from "@/lib/shop-api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Shell,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, admin: true },
  { to: "/pos", label: "Point of Sale", icon: ShoppingCart },
  { to: "/products", label: "Products", icon: Package, admin: true },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/imei", label: "IMEI Management", icon: Smartphone, admin: true },
  { to: "/sales", label: "Sales History", icon: Receipt },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/suppliers", label: "Suppliers", icon: Truck, admin: true },
  { to: "/purchases", label: "Purchases", icon: ArrowLeftRight, admin: true },
  { to: "/returns", label: "Returns and Refunds", icon: Undo2, returns: true },
  { to: "/expenses", label: "Expenses", icon: Wallet, admin: true },
  { to: "/employees", label: "Employees", icon: UserCog, admin: true },
  { to: "/reports", label: "Reports", icon: BarChart3, admin: true },
  { to: "/notifications", label: "Notifications", icon: Bell, admin: true },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function Gate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm space-y-4">
        <p className="text-xs font-bold tracking-[0.3em] text-primary">MAKARIOUS GADGETS</p>
        <h1 className="text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

function Shell() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  if (me.isLoading) {
    return (
      <div className="flex min-h-screen" aria-label="Loading">
        <div className="hidden w-64 bg-sidebar lg:block" />
        <div className="flex-1 space-y-4 p-8">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }
  const m = me.data;
  if (!m || !m.active || m.role === "none") {
    return (
      <Gate title={m ? "This account has no access" : "We could not load your account"}>
        <p className="text-sm text-muted-foreground">{m ? `${m.email} is not active at this shop. Ask the shop owner to add you or switch your account back on.` : errorText(me.error)}</p>
        <Button className="w-full" onClick={() => void me.refetch()}>
          Try again
        </Button>
        <Button variant="outline" className="w-full" onClick={() => void signOut()}>
          Sign out
        </Button>
      </Gate>
    );
  }
  const admin = m.role === "admin";
  if (!admin && !m.accessOk) return <Presence onDone={() => void me.refetch()} onSignOut={() => void signOut()} name={m.fullName} />;

  const items = NAV.filter((n) => admin || (!("admin" in n) && (!("returns" in n) || m.canProcessReturns)));
  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
      {items.map((n) => (
        <Link
          key={n.to}
          to={n.to}
          onClick={() => setOpen(false)}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          activeProps={{ className: "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" }}
        >
          <n.icon className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{n.label}</span>
          {n.to === "/notifications" && m.unreadNotifications > 0 ? <span className="rounded-full bg-destructive px-1.5 text-xs font-semibold text-white">{m.unreadNotifications}</span> : null}
        </Link>
      ))}
      <button type="button" onClick={() => void signOut()} className="mt-2 flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
        <LogOut className="size-4" /> Logout
      </button>
    </nav>
  );
  const brand = (
    <div className="px-6 py-5">
      <p className="text-[10px] font-bold tracking-[0.3em] text-sidebar-primary">MAKARIOUS</p>
      <p className="text-2xl font-black tracking-tight text-sidebar-foreground">GADGETS</p>
    </div>
  );
  const who = (
    <div className="border-t border-sidebar-border px-6 py-4 text-sm text-sidebar-foreground">
      <p className="truncate font-medium">{m.fullName || m.email}</p>
      <p className="text-xs text-sidebar-foreground/70">{admin ? "Shop owner" : "Staff"}</p>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar lg:flex">
        {brand}
        {nav}
        {who}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background px-4 py-3 lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className={cn("flex w-72 flex-col gap-0 border-0 bg-sidebar p-0")}>
              <SheetTitle className="sr-only">Menu</SheetTitle>
              {brand}
              {nav}
              {who}
            </SheetContent>
          </Sheet>
          <p className="font-black tracking-tight">MAKARIOUS GADGETS</p>
        </header>
        <Outlet />
      </div>
    </div>
  );
}

/** Staff work only at the shop: the browser's location is checked once, with the owner's access code as the other way in. */
function Presence({ onDone, onSignOut, name }: { onDone: () => void; onSignOut: () => void; name: string }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (input: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; reason: string | null }>("POST", "/presence", input);
      if (res.ok) onDone();
      else setError(res.reason ?? "We could not confirm that you are at the shop.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const locate = () => {
    setError(null);
    if (!navigator.geolocation) return setError("This browser cannot share its location. Use the owner's access code.");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => void send({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => {
        setBusy(false);
        setError("Your location could not be read. Allow location for this site, or use the owner's access code.");
      },
      { enableHighAccuracy: true, timeout: 20_000 },
    );
  };

  return (
    <Gate title="Confirm you are at the shop">
      <p className="text-sm text-muted-foreground">{name ? `${name.split(" ")[0]}, staff` : "Staff"} accounts work only at MAKARIOUS GADGETS. We check your location once when you start, not while you work.</p>
      {error ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button className="w-full" disabled={busy} onClick={locate}>
        {busy ? "Checking…" : "Check my location"}
      </Button>
      <form
        className="space-y-2 border-t pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          if (code.trim().length < 6) return setError("Enter the 6-digit code from the shop owner.");
          void send({ code: code.trim() });
        }}
      >
        <Label htmlFor="code">Or enter the owner's access code</Label>
        <Input id="code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} placeholder="6 digits" />
        <Button type="submit" variant="outline" className="w-full" disabled={busy}>
          Start work
        </Button>
      </form>
      <Button variant="ghost" className="w-full" onClick={onSignOut}>
        Sign out
      </Button>
    </Gate>
  );
}
