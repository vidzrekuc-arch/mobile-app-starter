import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/notifications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        output: z.object({
          notifications: z.array(
            z.object({
              id: z.uuid(),
              type: z.string(),
              title: z.string(),
              body: z.string(),
              entity: z.string().nullable(),
              entityId: z.uuid().nullable(),
              read: z.boolean(),
              createdAt: z.string(),
            }),
          ),
        }),
        handler: async ({ supabase }) => {
          const rows = ok(await supabase.from("notifications").select("*").order("created_at", { ascending: false }).order("id").limit(100));
          return {
            notifications: rows.map((r) => ({
              id: r.id,
              type: r.type,
              title: r.title,
              body: r.body,
              entity: r.entity,
              entityId: r.entity_id,
              read: r.read_at !== null,
              createdAt: r.created_at,
            })),
          };
        },
      }),
      apiPost({
        name: "markNotificationsRead",
        output: Ok,
        handler: async ({ supabase }) => {
          ok(await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null).select("id"));
          return { ok: true };
        },
      }),
    ),
  },
});
