import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PaymentMethod, SaleDetail } from "@/lib/api-schemas/shop";
import { camel, ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/sales/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getSale",
        input: z.object({ id: z.uuid() }),
        output: SaleDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("get_sale", { _id: input.id });
          if (error) ok({ data, error });
          if (!data) throw apiError(404, "Sale not found");
          return camel(data);
        },
      }),
      apiPost({
        name: "addPayment",
        input: z.object({ id: z.uuid(), method: PaymentMethod, amount: z.number().positive(), reference: z.string().trim().max(60).optional() }),
        output: SaleDetail,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("add_payment", { _sale: input.id, _method: input.method, _amount: input.amount, _reference: input.reference ?? "" });
          if (error) ok({ data: null, error });
          return camel(ok(await supabase.rpc("get_sale", { _id: input.id })));
        },
      }),
      apiDelete({
        name: "cancelSale",
        input: z.object({ id: z.uuid(), reason: z.string().trim().min(3).max(300) }),
        output: SaleDetail,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("cancel_sale", { _id: input.id, _reason: input.reason });
          if (error) ok({ data: null, error });
          return camel(ok(await supabase.rpc("get_sale", { _id: input.id })));
        },
      }),
    ),
  },
});
