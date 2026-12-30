import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { csv, ok } from "@/lib/shop.server";

const MAX_ROWS = 20000;

export const Route = createFileRoute("/api/public/export")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "exportRecords",
        input: z.object({ kind: z.enum(["products", "imei", "sales", "sale_items", "payments", "customers", "suppliers", "expenses", "stock_movements", "refunds"]) }),
        output: z.object({ filename: z.string(), csv: z.string(), rows: z.number(), complete: z.boolean() }),
        handler: async ({ input, supabase }) => {
          if (ok(await supabase.rpc("is_admin")) !== true) throw apiError(403, "Only the owner can export records");
          const rows: Record<string, unknown>[] = [];
          let complete = false;
          for (let from = 0; from < MAX_ROWS; from += 1000) {
            const range = [from, from + 999] as const;
            let page: Record<string, unknown>[];
            switch (input.kind) {
              case "products":
                page = ok(await supabase.from("products").select("*").order("id").range(...range));
                break;
              case "imei":
                page = ok(await supabase.from("product_serial_numbers").select("*").order("id").range(...range));
                break;
              case "sales":
                page = ok(await supabase.from("sales").select("*").order("id").range(...range));
                break;
              case "sale_items":
                page = ok(await supabase.from("sale_items").select("*").order("id").range(...range));
                break;
              case "payments":
                page = ok(await supabase.from("payments").select("*").order("id").range(...range));
                break;
              case "customers":
                page = ok(await supabase.from("customers").select("*").order("id").range(...range));
                break;
              case "suppliers":
                page = ok(await supabase.from("suppliers").select("*").order("id").range(...range));
                break;
              case "expenses":
                page = ok(await supabase.from("expenses").select("*").order("id").range(...range));
                break;
              case "stock_movements":
                page = ok(await supabase.from("stock_movements").select("*").order("id").range(...range));
                break;
              default:
                page = ok(await supabase.from("refunds").select("*").order("id").range(...range));
            }
            rows.push(...page);
            if (page.length < 1000) {
              complete = true;
              break;
            }
          }
          const day = new Date().toISOString().slice(0, 10);
          return { filename: `${input.kind}-${day}.csv`, csv: csv(rows), rows: rows.length, complete };
        },
      }),
    ),
  },
});
