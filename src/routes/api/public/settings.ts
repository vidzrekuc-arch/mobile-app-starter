import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { Settings } from "@/lib/api-schemas/shop";
import { camel, ok, snake } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/settings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getSettings",
        output: Settings,
        handler: async ({ supabase }) => camel(ok(await supabase.from("business_settings").select("*").single())),
      }),
      apiPatch({
        name: "updateSettings",
        input: z.object({
          shopName: z.string().trim().min(1).max(80).optional(),
          phone: z.string().trim().max(40).optional(),
          email: z.string().trim().max(120).optional(),
          address: z.string().trim().max(300).optional(),
          receiptPrefix: z.string().trim().min(1).max(6).regex(/^[A-Za-z0-9]+$/).optional(),
          receiptFooter: z.string().trim().max(300).optional(),
          returnPolicy: z.string().trim().max(600).optional(),
          taxEnabled: z.boolean().optional(),
          taxName: z.string().trim().min(1).max(20).optional(),
          taxRate: z.number().min(0).max(100).optional(),
          allowCreditSales: z.boolean().optional(),
          sessionHours: z.number().int().min(1).max(24).optional(),
        }),
        output: Settings,
        handler: async ({ input, supabase }) =>
          camel(ok(await supabase.from("business_settings").update(snake(input) as never).eq("id", true).select("*").single())),
      }),
    ),
  },
});
