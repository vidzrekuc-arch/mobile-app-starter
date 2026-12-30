import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { AdminProduct, ProductInput } from "@/lib/api-schemas/shop";
import { camel, ok, snake } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/products/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProduct",
        input: z.object({ id: z.uuid() }),
        output: AdminProduct,
        handler: async ({ input, supabase }) => camel(ok(await supabase.from("products").select("*").eq("id", input.id).single())),
      }),
      apiPatch({
        name: "updateProduct",
        input: ProductInput.partial().extend({ id: z.uuid() }),
        output: AdminProduct,
        handler: async ({ input, supabase }) => {
          const { id, ...rest } = input;
          return camel(ok(await supabase.from("products").update(snake(rest) as never).eq("id", id).select("*").single()));
        },
      }),
      apiDelete({
        name: "deleteProduct",
        input: z.object({ id: z.uuid() }),
        // A product with stock history is kept and switched off, so past sales still make sense.
        output: z.object({ deleted: z.boolean(), deactivated: z.boolean() }),
        handler: async ({ input, supabase }) => {
          ok(await supabase.from("products").select("id").eq("id", input.id).single());
          const { error } = await supabase.from("products").delete().eq("id", input.id);
          if (!error) return { deleted: true, deactivated: false };
          if (error.code !== "23503") throw error;
          ok(await supabase.from("products").update({ status: "inactive" }).eq("id", input.id).select("id").single());
          return { deleted: false, deactivated: true };
        },
      }),
    ),
  },
});
