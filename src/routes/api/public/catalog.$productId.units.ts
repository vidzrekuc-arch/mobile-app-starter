import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { SellableUnit } from "@/lib/api-schemas/shop";
import { camel, ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/catalog/$productId/units")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listSellableUnits",
        input: z.object({ productId: z.uuid() }),
        output: z.object({ units: z.array(SellableUnit) }),
        handler: async ({ input, supabase }) => ({
          units: camel(ok(await supabase.rpc("pos_units", { _product: input.productId }))),
        }),
      }),
    ),
  },
});
