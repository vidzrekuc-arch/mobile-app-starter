import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — MAKARIOUS GADGETS" },
      { name: "description", content: "Set a new password for your MAKARIOUS GADGETS account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Set a new password — MAKARIOUS GADGETS" },
      { property: "og:description", content: "Set a new password for your MAKARIOUS GADGETS account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  // The link in the email opens this page with a short-lived recovery session.
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const save = async () => {
    setError(null);
    if (password.length < 8) return setError("The password needs at least 8 characters.");
    setBusy(true);
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) return setError("That password was not accepted. Choose a longer one that is not common.");
    setDone(true);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm space-y-4">
        <p className="text-xs font-bold tracking-[0.3em] text-primary">MAKARIOUS GADGETS</p>
        <h1 className="text-2xl font-bold">Set a new password</h1>
        {done ? (
          <>
            <p className="text-sm text-muted-foreground">Your password is changed. Use it to sign in on the website and in the phone app.</p>
            <Button asChild className="w-full">
              <Link to="/dashboard">Continue</Link>
            </Button>
          </>
        ) : !ready ? (
          <>
            <p className="text-sm text-muted-foreground">Open this page from the link in the password email. If the link has expired, ask for a new one.</p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            {error ? (
              <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <div className="space-y-1">
              <Label htmlFor="password">New password</Label>
              <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <p className="text-xs text-muted-foreground">At least 8 characters.</p>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Saving…" : "Save password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
