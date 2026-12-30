import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Supplier, SupplierInput } from "@/lib/api-schemas/shop";
import { camel, ok, snake } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/suppliers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listSuppliers",
        output: z.object({ suppliers: z.array(Supplier) }),
        handler: async ({ supabase }) => ({ suppliers: camel(ok(await supabase.rpc("list_suppliers"))) }),
      }),
      apiPost({
        name: "createSupplier",
        input: SupplierInput,
        output: z.object({ id: z.uuid(), name: z.string() }),
        handler: async ({ input, supabase }) => ok(await supabase.from("suppliers").insert(snake(input) as never).select("id, name").single()),
      }),
    ),
  },
});
