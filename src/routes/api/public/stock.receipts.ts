import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ok } from "@/lib/shop.server";

const Receipt = z.object({
  id: z.uuid(),
  supplierId: z.uuid().nullable(),
  supplierName: z.string().nullable(),
  reference: z.string(),
  notes: z.string(),
  totalCost: z.number(),
  amountPaid: z.number(),
  receivedAt: z.string(),
  items: z.array(z.object({ productName: z.string(), quantity: z.number(), unitCost: z.number() })),
});

export const Route = createFileRoute("/api/public/stock/receipts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPurchases",
        input: z.object({ supplierId: z.uuid().optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({ purchases: z.array(Receipt) }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("stock_receipts").select("*, suppliers(name), stock_receipt_items(quantity, unit_cost, products(name))");
          if (input.supplierId) query = query.eq("supplier_id", input.supplierId);
          const offset = input.offset ?? 0;
          const rows = ok(await query.order("received_at", { ascending: false }).order("id").range(offset, offset + 39));
          return {
            purchases: rows.map((r) => ({
              id: r.id,
              supplierId: r.supplier_id,
              supplierName: r.suppliers?.name ?? null,
              reference: r.reference,
              notes: r.notes,
              totalCost: r.total_cost,
              amountPaid: r.amount_paid,
              receivedAt: r.received_at,
              items: r.stock_receipt_items.map((i) => ({ productName: i.products?.name ?? "", quantity: i.quantity, unitCost: i.unit_cost })),
            })),
          };
        },
      }),
      apiPost({
        name: "receiveStock",
        input: z.object({
          supplierId: z.uuid().nullable().optional(),
          reference: z.string().trim().max(60).optional(),
          notes: z.string().trim().max(500).optional(),
          amountPaid: z.number().min(0).optional(),
          items: z
            .array(
              z.object({
                productId: z.uuid(),
                quantity: z.number().int().min(1).optional(),
                unitCost: z.number().min(0),
                units: z
                  .array(
                    z.object({
                      imei1: z.string().trim().max(20).optional(),
                      imei2: z.string().trim().max(20).optional(),
                      serialNumber: z.string().trim().max(60).optional(),
                      colour: z.string().trim().max(30).optional(),
                      storage: z.string().trim().max(30).optional(),
                      sellingPrice: z.number().min(0).optional(),
                    }),
                  )
                  .max(200)
                  .optional(),
              }),
            )
            .min(1)
            .max(100),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          const payload = {
            supplier_id: input.supplierId ?? "",
            reference: input.reference ?? "",
            notes: input.notes ?? "",
            ...(input.amountPaid === undefined ? {} : { amount_paid: input.amountPaid }),
            items: input.items.map((i) => ({
              product_id: i.productId,
              quantity: i.quantity,
              unit_cost: i.unitCost,
              units: i.units?.map((u) => ({
                imei1: u.imei1 ?? "",
                imei2: u.imei2 ?? "",
                serial_number: u.serialNumber ?? "",
                colour: u.colour ?? "",
                storage: u.storage ?? "",
                selling_price: u.sellingPrice === undefined ? "" : String(u.sellingPrice),
              })),
            })),
          };
          return { id: ok(await supabase.rpc("receive_stock", { _p: payload })) };
        },
      }),
    ),
  },
});
