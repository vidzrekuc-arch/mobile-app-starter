import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Product, SellableUnit } from "@/lib/api-schemas/shop";
import { camel, ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/catalog/lookup")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "lookupCode",
        input: z.object({ code: z.string().trim().min(1).max(80) }),
        output: z.object({ product: Product.nullable(), unit: SellableUnit.nullable() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("lookup_code", { _code: input.code });
          if (error) ok({ data, error });
          const found = camel<{ product: z.input<typeof Product>; unit: z.input<typeof SellableUnit> | null } | null>(data);
          return { product: found?.product ?? null, unit: found?.unit ?? null };
        },
      }),
    ),
  },
});
