import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Movement } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/stock")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMovements",
        input: z.object({ productId: z.uuid().optional(), type: z.string().max(30).optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({ movements: z.array(Movement) }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("stock_movements").select("*, products(name)");
          if (input.productId) query = query.eq("product_id", input.productId);
          if (input.type) query = query.eq("type", input.type);
          const offset = input.offset ?? 0;
          const rows = ok(await query.order("created_at", { ascending: false }).order("id").range(offset, offset + 59));
          const people = ok(await supabase.from("profiles").select("id, full_name"));
          const names = new Map(people.map((p) => [p.id, p.full_name]));
          return {
            movements: rows.map((m) => ({
              id: m.id,
              productId: m.product_id,
              productName: m.products?.name ?? "",
              type: m.type,
              quantity: m.quantity,
              balanceAfter: m.balance_after,
              reason: m.reason,
              userName: names.get(m.user_id) ?? "",
              createdAt: m.created_at,
            })),
          };
        },
      }),
      apiPost({
        name: "adjustStock",
        input: z.object({
          productId: z.uuid(),
          change: z.number().int(),
          type: z.enum(["adjustment", "damaged", "supplier_return"]),
          reason: z.string().trim().min(3).max(300),
        }),
        output: z.object({ quantity: z.number() }),
        handler: async ({ input, supabase }) => ({
          quantity: ok(await supabase.rpc("adjust_stock", { _product: input.productId, _delta: input.change, _type: input.type, _reason: input.reason })),
        }),
      }),
    ),
  },
});
