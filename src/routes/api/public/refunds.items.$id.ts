import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPatch } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/refunds/items/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "inspectReturnedItem",
        input: z.object({ id: z.uuid(), restock: z.boolean(), note: z.string().trim().max(300).optional() }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("inspect_return_item", { _item: input.id, _restock: input.restock, _note: input.note ?? "" });
          if (error) ok({ data: null, error });
          return { ok: true };
        },
      }),
    ),
  },
});
