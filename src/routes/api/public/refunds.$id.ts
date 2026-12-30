import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPatch } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/refunds/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "decideRefund",
        input: z.object({ id: z.uuid(), approve: z.boolean(), note: z.string().trim().max(300).optional() }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("decide_refund", { _id: input.id, _approve: input.approve, _note: input.note ?? "" });
          if (error) ok({ data: null, error });
          return { ok: true };
        },
      }),
    ),
  },
});
