import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — MAKARIOUS GADGETS" },
      { name: "description", content: "Sign in to the MAKARIOUS GADGETS shop system." },
      { property: "og:title", content: "Sign in — MAKARIOUS GADGETS" },
      { property: "og:description", content: "Sign in to the MAKARIOUS GADGETS shop system." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "owner" | "forgot">("signin");
  const [hasOwner, setHasOwner] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
    fetch("/api/public/setup-status")
      .then((r) => r.json() as Promise<{ hasOwner?: boolean }>)
      .then((s) => {
        if (s.hasOwner === false) {
          setHasOwner(false);
          setMode("owner");
        }
      })
      .catch(() => {});
  }, [navigate]);

  const run = async () => {
    setError(null);
    setInfo(null);
    const mail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError("Enter your email address.");
    if (mode !== "forgot" && password.length < 8) return setError("The password needs at least 8 characters.");
    if (mode === "owner" && !name.trim()) return setError("Enter your name.");
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: e } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (e) throw e;
        await navigate({ to: "/dashboard", replace: true });
      } else if (mode === "owner") {
        const { data, error: e } = await supabase.auth.signUp({ email: mail, password, options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin } });
        if (e) throw e;
        if (data.session) await navigate({ to: "/dashboard", replace: true });
        else {
          setMode("signin");
          setHasOwner(true);
          setPassword("");
          setInfo("We sent a confirmation link to your email. Open it, then sign in here.");
        }
      } else {
        const { error: e } = await supabase.auth.resetPasswordForEmail(mail, { redirectTo: `${window.location.origin}/reset-password` });
        if (e) throw e;
        setMode("signin");
        setInfo("If that email has an account, a link to set a new password is on its way.");
      }
    } catch (e) {
      const said = e instanceof Error ? e.message : "";
      if (/invalid login/i.test(said)) setError("That email and password do not match.");
      else if (/not confirmed/i.test(said)) setError("Confirm your email first: open the link we sent you.");
      else if (/already registered/i.test(said)) setError("That email already has an account. Sign in instead.");
      else if (/password/i.test(said)) setError("Choose a stronger password: longer, and not a common one.");
      else setError("That did not work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div>
          <p className="text-xs font-bold tracking-[0.3em] text-sidebar-primary">MAKARIOUS</p>
          <p className="text-5xl font-black tracking-tight">GADGETS</p>
        </div>
        <p className="max-w-sm text-sidebar-foreground/80">Every phone by its IMEI, every sale with its receipt, every cedi accounted for.</p>
      </div>
      <div className="flex items-center justify-center bg-background p-6">
        <form
          className="w-full max-w-sm space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run();
          }}
        >
          <div className="lg:hidden">
            <p className="text-xs font-bold tracking-[0.3em] text-primary">MAKARIOUS</p>
            <p className="text-3xl font-black tracking-tight">GADGETS</p>
          </div>
          <div>
            <h1 className="text-2xl font-bold">{mode === "signin" ? "Sign in" : mode === "owner" ? "Set up your shop" : "Reset your password"}</h1>
            <p className="text-sm text-muted-foreground">
              {mode === "signin" ? "Use the email and password for your shop account." : mode === "owner" ? "The first account belongs to the shop owner. You add your staff afterwards." : "Enter the owner's email and we will send a link. Staff ask the owner for a new password."}
            </p>
          </div>
          {error ? (
            <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {info ? (
            <p role="status" className="rounded-md bg-accent p-3 text-sm text-accent-foreground">
              {info}
            </p>
          ) : null}
          {mode === "owner" ? (
            <div className="space-y-1">
              <Label htmlFor="name">Your name</Label>
              <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          ) : null}
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {mode !== "forgot" ? (
            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete={mode === "owner" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          ) : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "One moment…" : mode === "signin" ? "Sign in" : mode === "owner" ? "Create owner account" : "Send reset link"}
          </Button>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            {mode === "signin" ? (
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => (setMode("forgot"), setError(null))}>
                Forgot password?
              </button>
            ) : (
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => (setMode("signin"), setError(null))}>
                {mode === "owner" && !hasOwner ? "I already have an account" : "Back to sign in"}
              </button>
            )}
            <Link to="/privacy" className="text-muted-foreground hover:underline">
              Privacy policy
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
