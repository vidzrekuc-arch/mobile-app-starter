// The website talks to the same operations as the phone app, as the signed-in person.
import { supabase } from "@/integrations/supabase/client";

export * from "../../expo/lib/format";

export class ApiFail extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, input?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  let url = `/api/public${path}`;
  const init: RequestInit = { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } };
  if (input !== undefined) {
    if (method === "GET" || method === "DELETE") url += `?input=${encodeURIComponent(JSON.stringify(input))}`;
    else init.body = JSON.stringify(input);
  }
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiFail(0, "No connection. Check your internet and try again.");
  }
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) {
    const said = body?.error ?? "";
    const message =
      said === "Invalid input"
        ? "Some details are missing or not valid. Check the form and try again."
        : said === "Already exists"
          ? "That already exists (the same phone number, barcode or code is in use)."
          : said && said !== "Internal error" && said !== "Not allowed"
            ? said
            : res.status === 403
              ? "You are not allowed to do that."
              : "That did not go through. Try again.";
    throw new ApiFail(res.status, message);
  }
  return body as T;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "That did not go through. Try again.");

export function downloadText(filename: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([`\uFEFF${text}`], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Opens a page of HTML in the print dialog, where it can also be saved as a PDF. */
export function printHtml(html: string) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  }, 250);
}

export interface Me {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  active: boolean;
  canProcessReturns: boolean;
  canGiveDiscounts: boolean;
  accessOk: boolean;
  accessExpiresAt: string | null;
  shop: { shopName: string; taxEnabled: boolean; taxName: string; taxRate: number; allowCreditSales: boolean } | null;
  unreadNotifications: number;
}
