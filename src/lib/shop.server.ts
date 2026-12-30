// Shared helpers for the shop's API routes.
import { apiError } from "@/lib/api-route";

type Result<T> = { data: T; error: { code?: string; message?: string } | null };

// Unwraps a Supabase result. Messages raised by the shop's database rules are written for people, so they pass through.
export function ok<T>(res: Result<T>): NonNullable<T> {
  if (res.error) {
    const { code, message = "" } = res.error;
    if (code === "P0001") {
      if (message.startsWith("ACCESS:")) throw apiError(403, message.slice(7).trim());
      throw apiError(400, message);
    }
    throw res.error;
  }
  return res.data as NonNullable<T>;
}

const toCamel = (key: string) => key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

// Database rows use snake_case; the API speaks camelCase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- every answer is checked against its zod schema before it leaves
export function camel<T = any>(value: unknown): T {
  if (Array.isArray(value)) return value.map((v) => camel(v)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [toCamel(k), camel(v)])) as T;
  }
  return value as T;
}

const toSnake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

export function snake(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [toSnake(k), v]));
}

export function callerIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? ""
  );
}

// Keeps a search term from changing the meaning of a PostgREST filter.
export function term(q: string | undefined): string {
  return (q ?? "").replace(/[%,()*\\]/g, " ").trim();
}

export function csv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0] ?? {});
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
}
