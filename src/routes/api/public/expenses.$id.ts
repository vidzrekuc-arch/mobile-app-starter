import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/expenses/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteExpense",
        input: z.object({ id: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          ok(await supabase.from("expenses").delete().eq("id", input.id).select("id").single());
          return { ok: true };
        },
      }),
    ),
  },
});
