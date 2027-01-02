/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { api, errorText, type Me } from "@/lib/shop-api";
import { cn } from "@/lib/utils";

export type Row = Record<string, any>;

export function useApi<T = any>(key: unknown[], path: string, input?: unknown, enabled = true) {
  return useQuery<T>({ queryKey: key, queryFn: () => api<T>("GET", path, input), enabled });
}

export function useMe() {
  return useQuery<Me>({ queryKey: ["me"], queryFn: () => api<Me>("GET", "/me"), staleTime: 30_000 });
}

/** Runs a change, says what happened, and refreshes everything on screen. */
export function useAct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (run: { fn: () => Promise<unknown>; done?: string }) => {
      const out = await run.fn();
      return { out, done: run.done };
    },
    onSuccess: ({ done }) => {
      if (done) toast.success(done);
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorText(e)),
  });
}

export function Page({ title, detail, actions, children }: { title: string; detail?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
          {detail ? <p className="text-sm text-muted-foreground">{detail}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card", className)}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Stat({ label, value, detail, tone }: { label: string; value: string; detail?: string; tone?: "primary" | "warning" | "destructive" | "success" }) {
  return (
    <div className={cn("rounded-xl border bg-card p-4", tone === "primary" && "border-primary bg-primary text-primary-foreground")}>
      <p className={cn("text-xs font-medium", tone === "primary" ? "text-primary-foreground/80" : "text-muted-foreground")}>{label}</p>
      <p className={cn("mt-1 truncate text-2xl font-bold tabular-nums", tone === "warning" && "text-warning", tone === "destructive" && "text-destructive", tone === "success" && "text-success")}>{value}</p>
      {detail ? <p className={cn("text-xs", tone === "primary" ? "text-primary-foreground/80" : "text-muted-foreground")}>{detail}</p> : null}
    </div>
  );
}

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  right?: boolean;
  className?: string;
}

export function DataTable<T extends Row>({ query, rows, columns, onRow, empty }: { query?: { isLoading: boolean; error: unknown; refetch: () => void }; rows: T[] | undefined; columns: Column<T>[]; onRow?: (row: T) => void; empty: string }) {
  if (query?.isLoading) {
    return (
      <div className="space-y-2 p-4" aria-label="Loading">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (query?.error && !rows) {
    return (
      <div className="flex flex-col items-center gap-3 p-8 text-center">
        <p className="text-sm">{errorText(query.error)}</p>
        <Button variant="outline" onClick={() => query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!rows || rows.length === 0) return <p className="p-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.header} className={cn(c.right && "text-right", c.className)}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={row["id"] ?? i} onClick={onRow ? () => onRow(row) : undefined} className={cn(onRow && "cursor-pointer")}>
              {columns.map((c) => (
                <TableCell key={c.header} className={cn(c.right && "text-right tabular-nums", c.className)}>
                  {c.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function StatusBadge({ status, children }: { status: string; children: string }) {
  const good = ["completed", "in_stock", "approved", "active"].includes(status);
  const bad = ["cancelled", "defective", "rejected", "refunded", "inactive", "out"].includes(status);
  const mid = ["pending", "reserved", "partially_refunded", "returned", "under_repair", "low"].includes(status);
  return <Badge variant="outline" className={cn(good && "border-success/40 text-success", bad && "border-destructive/40 text-destructive", mid && "border-warning/50 text-warning")}>{children}</Badge>;
}

export interface FieldSpec {
  name: string;
  label: string;
  type?: "text" | "number" | "money" | "password" | "email" | "tel" | "date" | "textarea" | "select" | "switch";
  options?: { label: string; value: string }[];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  half?: boolean;
}

export function FormDialog({ open, title, description, fields, initial, submitLabel = "Save", onClose, onSubmit, extra }: { open: boolean; title: string; description?: string; fields: FieldSpec[]; initial?: Row; submitLabel?: string; onClose: () => void; onSubmit: (values: Row) => Promise<unknown>; extra?: ReactNode }) {
  const [v, setV] = useState<Row>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setV(initial ?? {});
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const submit = async () => {
    setError(null);
    const out: Row = {};
    for (const f of fields) {
      const raw = v[f.name];
      if (f.type === "switch") out[f.name] = Boolean(raw);
      else if (f.type === "number" || f.type === "money") {
        if (raw === "" || raw === undefined || raw === null) {
          if (f.required) return setError(`Enter ${f.label.toLowerCase()}.`);
        } else {
          const n = Number(String(raw).replace(/[^0-9.-]/g, ""));
          if (!Number.isFinite(n)) return setError(`${f.label} must be a number.`);
          out[f.name] = n;
        }
      } else {
        const text = typeof raw === "string" ? raw.trim() : (raw ?? "");
        if (f.required && !text) return setError(`Enter ${f.label.toLowerCase()}.`);
        if (text !== "" || !f.required) out[f.name] = text;
      }
    }
    setBusy(true);
    try {
      await onSubmit(out);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description ?? "Fill in the details and save."}</DialogDescription>
        </DialogHeader>
        <form
          className="grid grid-cols-2 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {fields.map((f) => (
            <div key={f.name} className={cn("space-y-1", f.half ? "col-span-1" : "col-span-2")}>
              {f.type === "switch" ? (
                <div className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div>
                    <Label htmlFor={f.name}>{f.label}</Label>
                    {f.hint ? <p className="text-xs text-muted-foreground">{f.hint}</p> : null}
                  </div>
                  <Switch id={f.name} checked={Boolean(v[f.name])} onCheckedChange={(c) => setV({ ...v, [f.name]: c })} />
                </div>
              ) : (
                <>
                  <Label htmlFor={f.name}>{f.label}</Label>
                  {f.type === "select" ? (
                    <Select value={String(v[f.name] ?? "")} onValueChange={(val) => setV({ ...v, [f.name]: val })}>
                      <SelectTrigger id={f.name} className="w-full">
                        <SelectValue placeholder="Choose" />
                      </SelectTrigger>
                      <SelectContent>
                        {(f.options ?? []).map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : f.type === "textarea" ? (
                    <Textarea id={f.name} value={v[f.name] ?? ""} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
                  ) : (
                    <Input
                      id={f.name}
                      type={f.type === "money" || f.type === "number" ? "text" : (f.type ?? "text")}
                      inputMode={f.type === "money" ? "decimal" : f.type === "number" ? "numeric" : undefined}
                      value={v[f.name] ?? ""}
                      placeholder={f.placeholder}
                      onChange={(e) => setV({ ...v, [f.name]: e.target.value })}
                    />
                  )}
                  {f.hint ? <p className="text-xs text-muted-foreground">{f.hint}</p> : null}
                </>
              )}
            </div>
          ))}
          {extra ? <div className="col-span-2">{extra}</div> : null}
          {error ? (
            <p role="alert" className="col-span-2 rounded-md bg-destructive/10 p-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter className="col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Bars({ items, format, empty }: { items: { label: string; value: number; detail?: string }[]; format: (n: number) => string; empty: string }) {
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  if (items.length === 0) return <p className="p-4 text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="space-y-3 p-4">
      {items.map((i) => (
        <div key={i.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{i.label}</span>
            <span className={cn("font-semibold tabular-nums", i.value < 0 && "text-destructive")}>{format(i.value)}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", i.value < 0 ? "bg-destructive" : "bg-primary")} style={{ width: `${Math.max(2, (Math.abs(i.value) / max) * 100)}%` }} />
          </div>
          {i.detail ? <p className="mt-0.5 text-xs text-muted-foreground">{i.detail}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function Line({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "success" | "warning" | "destructive" }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-sm">
      <span className={strong ? "font-semibold" : "text-muted-foreground"}>{label}</span>
      <span className={cn("tabular-nums", strong && "text-base font-bold", tone === "success" && "text-success", tone === "warning" && "text-warning", tone === "destructive" && "text-destructive")}>{value}</span>
    </div>
  );
}

export function Pick<T extends string>({ options, value, onChange }: { options: readonly { label: string; value: T }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <Button key={o.value} type="button" size="sm" variant={o.value === value ? "default" : "outline"} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </Button>
      ))}
    </div>
  );
}

export function useDebounced(value: string, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value.trim()), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Older and newer pages of a list that keeps growing. */
export function Pager({ page, setPage, count, size = 60 }: { page: number; setPage: (p: number) => void; count: number; size?: number }) {
  if (page === 0 && count < size) return null;
  return (
    <div className="mt-3 flex items-center justify-end gap-2">
      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-muted-foreground">Page {page + 1}</span>
      <Button variant="outline" size="sm" disabled={count < size} onClick={() => setPage(page + 1)}>
        Next
      </Button>
    </div>
  );
}
