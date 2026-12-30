import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { AdminUnit } from "@/lib/api-schemas/shop";
import { ok, term } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/units")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "searchUnits",
        input: z.object({
          q: z.string().max(80).optional(),
          status: z.string().max(20).optional(),
          productId: z.uuid().optional(),
          offset: z.number().int().min(0).optional(),
        }),
        output: z.object({ units: z.array(AdminUnit) }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("product_serial_numbers").select("*, products(name)");
          const q = term(input.q);
          if (q) {
            const matches = ok(await supabase.from("products").select("id").or(`name.ilike.%${q}%,model.ilike.%${q}%,brand.ilike.%${q}%`).limit(50));
            const ids = matches.map((m) => m.id);
            query = query.or(
              `imei1.ilike.%${q}%,imei2.ilike.%${q}%,serial_number.ilike.%${q}%` + (ids.length ? `,product_id.in.(${ids.join(",")})` : ""),
            );
          }
          if (input.status) query = query.eq("status", input.status);
          if (input.productId) query = query.eq("product_id", input.productId);
          const offset = input.offset ?? 0;
          const rows = ok(await query.order("received_at", { ascending: false }).order("id").range(offset, offset + 59));
          return {
            units: rows.map((u) => ({
              id: u.id,
              productId: u.product_id,
              productName: u.products?.name ?? "",
              imei1: u.imei1,
              imei2: u.imei2,
              serialNumber: u.serial_number,
              colour: u.colour,
              storage: u.storage,
              purchasePrice: u.purchase_price,
              sellingPrice: u.selling_price,
              warrantyDays: u.warranty_days,
              status: u.status,
              receivedAt: u.received_at,
              soldAt: u.sold_at,
              saleId: u.sale_id,
            })),
          };
        },
      }),
    ),
  },
});
