import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Customer } from "@/lib/api-schemas/shop";
import { camel, ok } from "@/lib/shop.server";

export const CustomerInput = z.object({
  fullName: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(6).max(20),
  email: z.string().trim().max(120).default(""),
  address: z.string().trim().max(300).default(""),
});

export const Route = createFileRoute("/api/public/customers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCustomers",
        input: z.object({ q: z.string().max(80).optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({ customers: z.array(Customer) }),
        handler: async ({ input, supabase }) => ({
          customers: camel(ok(await supabase.rpc("list_customers", { _q: input.q?.trim() ?? "", _limit: 60, _offset: input.offset ?? 0 }))),
        }),
      }),
      apiPost({
        name: "createCustomer",
        input: CustomerInput,
        output: z.object({ id: z.uuid(), fullName: z.string(), phone: z.string() }),
        handler: async ({ input, supabase }) =>
          camel(
            ok(
              await supabase
                .from("customers")
                .insert({ full_name: input.fullName, phone: input.phone, email: input.email, address: input.address })
                .select("id, full_name, phone")
                .single(),
            ),
          ),
      }),
    ),
  },
});
