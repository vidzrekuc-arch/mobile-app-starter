import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/activity")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listActivity",
        input: z.object({ userId: z.uuid().optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({
          entries: z.array(
            z.object({
              id: z.uuid(),
              userName: z.string(),
              action: z.string(),
              entity: z.string(),
              entityId: z.string().nullable(),
              // Short "field: value" lines, already trimmed for the screen.
              before: z.string(),
              after: z.string(),
              createdAt: z.string(),
            }),
          ),
        }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("activity_logs").select("*");
          if (input.userId) query = query.eq("user_id", input.userId);
          const offset = input.offset ?? 0;
          const rows = ok(await query.order("created_at", { ascending: false }).order("id").range(offset, offset + 59));
          const people = ok(await supabase.from("profiles").select("id, full_name"));
          const names = new Map(people.map((p) => [p.id, p.full_name]));
          const skip = new Set(["id", "created_at", "updated_at", "low_stock", "created_by", "recorded_by"]);
          const lines = (o: unknown, n: unknown) => {
            const a = (o ?? {}) as Record<string, unknown>;
            const b = (n ?? {}) as Record<string, unknown>;
            // For an edit, only what changed; for a new or removed record, its main fields.
            const keys = Object.keys(o && n ? b : { ...a, ...b }).filter((k) => !skip.has(k) && (!(o && n) || JSON.stringify(a[k]) !== JSON.stringify(b[k])));
            const show = (src: Record<string, unknown>) =>
              keys
                .filter((k) => src[k] !== null && src[k] !== undefined && src[k] !== "")
                .slice(0, 8)
                .map((k) => `${k.replace(/_/g, " ")}: ${String(typeof src[k] === "object" ? JSON.stringify(src[k]) : src[k]).slice(0, 60)}`)
                .join("\n");
            return { before: o ? show(a) : "", after: n ? show(b) : "" };
          };
          return {
            entries: rows.map((r) => ({
              id: r.id,
              userName: (r.user_id && names.get(r.user_id)) || "System",
              action: r.action,
              entity: r.entity,
              entityId: r.entity_id,
              ...lines(r.old_value, r.new_value),
              createdAt: r.created_at,
            })),
          };
        },
      }),
    ),
  },
});
