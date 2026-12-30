import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ok } from "@/lib/shop.server";

const Refund = z.object({
  id: z.uuid(),
  saleId: z.uuid(),
  receiptNo: z.string(),
  customerName: z.string().nullable(),
  reason: z.string(),
  refundAmount: z.number(),
  refundMethod: z.string(),
  status: z.string(),
  requestedBy: z.string(),
  decisionNote: z.string(),
  createdAt: z.string(),
  items: z.array(
    z.object({
      id: z.uuid(),
      productName: z.string(),
      imei: z.string().nullable(),
      quantity: z.number(),
      amount: z.number(),
      condition: z.string(),
      inspected: z.boolean(),
      restocked: z.boolean(),
    }),
  ),
});

export const Route = createFileRoute("/api/public/refunds")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listRefunds",
        input: z.object({ status: z.enum(["pending", "approved", "rejected"]).optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({ refunds: z.array(Refund) }),
        handler: async ({ input, supabase }) => {
          let query = supabase
            .from("refunds")
            .select(
              "*, sales(receipt_no), customers(full_name), profiles!refunds_requested_by_fkey(full_name), refund_items(id, quantity, amount, condition, inspected_at, restocked, sale_items(product_name, imei))",
            );
          if (input.status) query = query.eq("status", input.status);
          const offset = input.offset ?? 0;
          const rows = ok(await query.order("created_at", { ascending: false }).order("id").range(offset, offset + 39));
          return {
            refunds: rows.map((r) => ({
              id: r.id,
              saleId: r.sale_id,
              receiptNo: r.sales?.receipt_no ?? "",
              customerName: r.customers?.full_name ?? null,
              reason: r.reason,
              refundAmount: r.refund_amount,
              refundMethod: r.refund_method,
              status: r.status,
              requestedBy: r.profiles?.full_name ?? "",
              decisionNote: r.decision_note,
              createdAt: r.created_at,
              items: (r.refund_items ?? []).map((i) => ({
                id: i.id,
                productName: i.sale_items?.product_name ?? "",
                imei: i.sale_items?.imei ?? null,
                quantity: i.quantity,
                amount: i.amount,
                condition: i.condition,
                inspected: i.inspected_at !== null,
                restocked: i.restocked,
              })),
            })),
          };
        },
      }),
      apiPost({
        name: "requestReturn",
        input: z.object({
          saleId: z.uuid(),
          reason: z.string().trim().min(3).max(300),
          refundMethod: z.enum(["cash", "mtn_momo", "telecel_cash", "at_money", "bank_transfer", "card"]),
          items: z
            .array(z.object({ saleItemId: z.uuid(), quantity: z.number().int().min(1), condition: z.enum(["resalable", "needs_inspection", "defective"]) }))
            .min(1)
            .max(100),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => ({
          id: ok(
            await supabase.rpc("request_return", {
              _p: {
                sale_id: input.saleId,
                reason: input.reason,
                refund_method: input.refundMethod,
                items: input.items.map((i) => ({ sale_item_id: i.saleItemId, quantity: i.quantity, condition: i.condition })),
              },
            }),
          ),
        }),
      }),
    ),
  },
});
