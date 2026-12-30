import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Product } from "@/lib/api-schemas/shop";
import { camel, ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/catalog")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "searchCatalog",
        input: z.object({ q: z.string().max(80).optional(), categoryId: z.uuid().optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({ products: z.array(Product) }),
        handler: async ({ input, supabase }) => ({
          products: camel(
            ok(
              await supabase.rpc("pos_catalog", {
                _q: input.q?.trim() ?? "",
                _category: (input.categoryId ?? null) as string,
                _limit: 60,
                _offset: input.offset ?? 0,
              }),
            ),
          ),
        }),
      }),
    ),
  },
});
