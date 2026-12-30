import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/setup-status")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getSetupStatus",
        public: true,
        // siteUrl is where links sent by email (confirm, reset password) open.
        output: z.object({ hasOwner: z.boolean(), siteUrl: z.string() }),
        handler: async ({ supabase, request }) => ({
          hasOwner: ok(await supabase.rpc("shop_has_owner")) === true,
          siteUrl: (process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin).replace(/\/$/, ""),
        }),
      }),
    ),
  },
});
