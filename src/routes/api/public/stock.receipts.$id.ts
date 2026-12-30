import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPatch } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/stock/receipts/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "paySupplier",
        input: z.object({ id: z.uuid(), amount: z.number().positive() }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("pay_supplier", { _receipt: input.id, _amount: input.amount });
          if (error) ok({ data: null, error });
          return { ok: true };
        },
      }),
    ),
  },
});
