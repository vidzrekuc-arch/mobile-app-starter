import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { callerIp, ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/presence")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "verifyPresence",
        input: z.object({
          latitude: z.number().min(-90).max(90).optional(),
          longitude: z.number().min(-180).max(180).optional(),
          accuracy: z.number().min(0).optional(),
          code: z.string().trim().max(12).optional(),
        }),
        output: z.object({ ok: z.boolean(), reason: z.string().nullable(), expiresAt: z.string().nullable() }),
        handler: async ({ input, userId, request }) => {
          // The check runs with the server's own access so the caller cannot supply the network address it is judged by.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const res = ok(
            await supabaseAdmin.rpc("verify_presence", {
              _user: userId,
              _lat: (input.latitude ?? null) as number,
              _lng: (input.longitude ?? null) as number,
              _accuracy: (input.accuracy ?? null) as number,
              _ip: callerIp(request),
              _code: input.code ?? "",
            }),
          ) as { ok: boolean; reason: string | null; expires_at: string | null };
          return { ok: res.ok, reason: res.reason ?? null, expiresAt: res.expires_at ?? null };
        },
      }),
    ),
  },
});
