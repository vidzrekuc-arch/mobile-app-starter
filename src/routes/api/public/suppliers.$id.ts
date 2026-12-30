import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPatch } from "@/lib/api-route";
import { Ok, SupplierInput } from "@/lib/api-schemas/shop";
import { ok, snake } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/suppliers/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateSupplier",
        input: SupplierInput.extend({ id: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          const { id, ...rest } = input;
          ok(await supabase.from("suppliers").update(snake(rest) as never).eq("id", id).select("id").single());
          return { ok: true };
        },
      }),
      apiDelete({
        name: "deleteSupplier",
        input: z.object({ id: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          ok(await supabase.from("suppliers").delete().eq("id", input.id).select("id").single());
          return { ok: true };
        },
      }),
    ),
  },
});
