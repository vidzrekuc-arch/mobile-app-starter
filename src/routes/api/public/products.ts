import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { AdminProduct, ProductInput } from "@/lib/api-schemas/shop";
import { camel, ok, snake, term } from "@/lib/shop.server";

// An in-store EAN-13 (prefix 20) for products that arrive without a printed barcode.
function newBarcode(): string {
  const body = "20" + Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join("");
  const sum = [...body].reduce((t, d, i) => t + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return body + ((10 - (sum % 10)) % 10);
}

const newSku = () => "MG-" + Math.random().toString(36).slice(2, 8).toUpperCase();

export const Route = createFileRoute("/api/public/products")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProducts",
        input: z.object({
          q: z.string().max(80).optional(),
          filter: z.enum(["all", "low", "out", "inactive"]).optional(),
          categoryId: z.uuid().optional(),
          offset: z.number().int().min(0).optional(),
        }),
        output: z.object({ products: z.array(AdminProduct) }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("products").select("*");
          const q = term(input.q);
          if (q) query = query.or(`name.ilike.%${q}%,brand.ilike.%${q}%,model.ilike.%${q}%,sku.ilike.%${q}%,barcode.eq.${q}`);
          if (input.categoryId) query = query.eq("category_id", input.categoryId);
          if (input.filter === "inactive") query = query.eq("status", "inactive");
          else query = query.eq("status", "active");
          if (input.filter === "low") query = query.eq("low_stock", true).gt("quantity", 0);
          if (input.filter === "out") query = query.eq("quantity", 0);
          const offset = input.offset ?? 0;
          return { products: camel(ok(await query.order("name").order("id").range(offset, offset + 59))) };
        },
      }),
      apiPost({
        name: "createProduct",
        input: ProductInput,
        output: AdminProduct,
        handler: async ({ input, supabase }) => {
          const row = snake({ ...input, sku: input.sku || newSku(), barcode: input.barcode || newBarcode() });
          return camel(ok(await supabase.from("products").insert(row as never).select("*").single()));
        },
      }),
    ),
  },
});
