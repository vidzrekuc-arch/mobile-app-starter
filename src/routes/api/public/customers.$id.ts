import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { Ok, SaleSummary } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/customers/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getCustomer",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          id: z.uuid(),
          fullName: z.string(),
          phone: z.string(),
          email: z.string(),
          address: z.string(),
          createdAt: z.string(),
          sales: z.array(SaleSummary),
          // What they bought, with the warranty each item carries; only the owner sees other people's sales.
          purchases: z.array(
            z.object({ id: z.uuid(), productName: z.string(), imei: z.string().nullable(), quantity: z.number(), warrantyDays: z.number(), soldAt: z.string(), receiptNo: z.string() }),
          ),
        }),
        handler: async ({ input, supabase }) => {
          const c = ok(await supabase.from("customers").select("*").eq("id", input.id).single());
          const sales = ok(
            await supabase
              .from("sales")
              .select("id, receipt_no, created_at, status, total, amount_paid, balance, profiles!sales_employee_id_fkey(full_name)")
              .eq("customer_id", input.id)
              .order("created_at", { ascending: false })
              .limit(100),
          );
          const live = sales.filter((s) => s.status !== "cancelled");
          const items = live.length
            ? ok(await supabase.from("sale_items").select("id, sale_id, product_name, imei, quantity, warranty_days").in("sale_id", live.map((s) => s.id)).limit(500))
            : [];
          const bySale = new Map(live.map((s) => [s.id, s]));
          return {
            id: c.id,
            fullName: c.full_name,
            phone: c.phone,
            email: c.email,
            address: c.address,
            createdAt: c.created_at,
            sales: sales.map((s) => ({
              id: s.id,
              receiptNo: s.receipt_no,
              createdAt: s.created_at,
              status: s.status,
              total: s.total,
              amountPaid: s.amount_paid,
              balance: s.balance,
              customerName: c.full_name,
              employeeName: s.profiles?.full_name ?? "",
            })),
            purchases: items.map((i) => ({
              id: i.id,
              productName: i.product_name,
              imei: i.imei,
              quantity: i.quantity,
              warrantyDays: i.warranty_days,
              soldAt: bySale.get(i.sale_id)?.created_at ?? "",
              receiptNo: bySale.get(i.sale_id)?.receipt_no ?? "",
            })),
          };
        },
      }),
      apiPatch({
        name: "updateCustomer",
        input: z.object({
          id: z.uuid(),
          fullName: z.string().trim().min(1).max(120),
          phone: z.string().trim().min(6).max(20),
          email: z.string().trim().max(120).default(""),
          address: z.string().trim().max(300).default(""),
        }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          ok(
            await supabase
              .from("customers")
              .update({ full_name: input.fullName, phone: input.phone, email: input.email, address: input.address })
              .eq("id", input.id)
              .select("id")
              .single(),
          );
          return { ok: true };
        },
      }),
    ),
  },
});
