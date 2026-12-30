import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PaymentMethod, SaleDetail, SaleSummary } from "@/lib/api-schemas/shop";
import { camel, ok, term } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/sales")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listSales",
        input: z.object({
          q: z.string().max(80).optional(),
          from: z.iso.date().optional(),
          to: z.iso.date().optional(),
          status: z.string().max(30).optional(),
          employeeId: z.uuid().optional(),
          customerId: z.uuid().optional(),
          method: PaymentMethod.optional(),
          productId: z.uuid().optional(),
          owing: z.boolean().optional(),
          offset: z.number().int().min(0).optional(),
        }),
        output: z.object({ sales: z.array(SaleSummary) }),
        handler: async ({ input, supabase }) => {
          let query = supabase
            .from("sales")
            .select("id, receipt_no, created_at, status, total, amount_paid, balance, customers(full_name), profiles!sales_employee_id_fkey(full_name)");
          const q = term(input.q);
          if (q) {
            const people = ok(await supabase.from("customers").select("id").or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`).limit(50));
            const ids = people.map((p) => p.id);
            query = query.or(`receipt_no.ilike.%${q}%` + (ids.length ? `,customer_id.in.(${ids.join(",")})` : ""));
          }
          // Africa/Accra is UTC all year, so the shop's day is the UTC day.
          if (input.from) query = query.gte("created_at", `${input.from}T00:00:00Z`);
          if (input.to) query = query.lte("created_at", `${input.to}T23:59:59.999Z`);
          if (input.status) query = query.eq("status", input.status);
          if (input.employeeId) query = query.eq("employee_id", input.employeeId);
          if (input.customerId) query = query.eq("customer_id", input.customerId);
          if (input.owing) query = query.gt("balance", 0);
          if (input.method) {
            const paid = ok(await supabase.from("payments").select("sale_id").eq("method", input.method).order("created_at", { ascending: false }).limit(500));
            query = query.in("id", [...new Set(paid.map((p) => p.sale_id))]);
          }
          if (input.productId) {
            const sold = ok(await supabase.from("sale_items").select("sale_id").eq("product_id", input.productId).limit(500));
            query = query.in("id", [...new Set(sold.map((p) => p.sale_id))]);
          }
          const offset = input.offset ?? 0;
          const rows = ok(await query.order("created_at", { ascending: false }).order("id").range(offset, offset + 49));
          return {
            sales: rows.map((s) => ({
              id: s.id,
              receiptNo: s.receipt_no,
              createdAt: s.created_at,
              status: s.status,
              total: s.total,
              amountPaid: s.amount_paid,
              balance: s.balance,
              customerName: s.customers?.full_name ?? null,
              employeeName: s.profiles?.full_name ?? "",
            })),
          };
        },
      }),
      apiPost({
        name: "createSale",
        input: z.object({
          // Made once per checkout on the phone, so a repeated tap or a retry never records the sale twice.
          clientRef: z.uuid(),
          customerId: z.uuid().nullable().optional(),
          customer: z.object({ fullName: z.string().trim().max(120), phone: z.string().trim().min(6).max(20) }).optional(),
          discount: z.number().min(0).optional(),
          items: z
            .array(
              z.object({
                productId: z.uuid(),
                unitId: z.uuid().nullable().optional(),
                quantity: z.number().int().min(1).max(10000).optional(),
                unitPrice: z.number().min(0).optional(),
                discount: z.number().min(0).optional(),
              }),
            )
            .min(1)
            .max(200),
          payments: z.array(z.object({ method: PaymentMethod, amount: z.number().min(0), reference: z.string().trim().max(60).optional() })).max(6),
        }),
        output: SaleDetail,
        handler: async ({ input, supabase }) => {
          const payload = {
            client_ref: input.clientRef,
            customer_id: input.customerId ?? "",
            customer: input.customer ? { full_name: input.customer.fullName, phone: input.customer.phone } : null,
            discount: input.discount ?? 0,
            items: input.items.map((i) => ({
              product_id: i.productId,
              ...(i.unitId ? { unit_id: i.unitId } : {}),
              quantity: i.quantity ?? 1,
              ...(i.unitPrice === undefined ? {} : { unit_price: i.unitPrice }),
              discount: i.discount ?? 0,
            })),
            payments: input.payments.map((p) => ({ method: p.method, amount: p.amount, reference: p.reference ?? "" })),
          };
          const id = ok(await supabase.rpc("process_sale", { _p: payload }));
          const sale = ok(await supabase.rpc("get_sale", { _id: id }));
          if (!sale) throw apiError(404, "Sale not found");
          return camel(sale);
        },
      }),
    ),
  },
});
