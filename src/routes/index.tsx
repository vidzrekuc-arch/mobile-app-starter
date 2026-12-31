import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MAKARIOUS GADGETS — shop system" },
      { name: "description", content: "Sign in to the MAKARIOUS GADGETS shop system: sales, stock, IMEI records and reports." },
      { property: "og:title", content: "MAKARIOUS GADGETS — shop system" },
      { property: "og:description", content: "Sales, stock, IMEI records and reports for the MAKARIOUS GADGETS phone and accessories shop." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-sidebar px-6 text-sidebar-foreground">
      <div className="w-full max-w-md">
        <p className="text-xs font-bold tracking-[0.3em] text-sidebar-primary">MAKARIOUS</p>
        <h1 className="text-5xl font-black tracking-tight">GADGETS</h1>
        <p className="mt-4 text-sidebar-foreground/80">The shop's sales, stock, IMEI records and reports. For the owner and staff of MAKARIOUS GADGETS.</p>
        <div className="mt-8 flex gap-3">
          <Link to="/dashboard" className="inline-flex h-11 items-center rounded-md bg-sidebar-primary px-6 text-sm font-semibold text-sidebar-primary-foreground hover:opacity-90">
            Open the shop system
          </Link>
        </div>
      </div>
    </main>
  );
}
