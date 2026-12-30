import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Employee } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/employees")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listEmployees",
        output: z.object({ employees: z.array(Employee) }),
        handler: async ({ supabase }) => {
          if (ok(await supabase.rpc("is_admin")) !== true) throw apiError(403, "Only the owner can manage staff");
          const people = ok(await supabase.from("profiles").select("*").order("full_name"));
          const roles = ok(await supabase.from("user_roles").select("user_id, role"));
          const roleOf = new Map(roles.map((r) => [r.user_id, r.role as string]));
          return {
            employees: people
              .filter((p) => roleOf.has(p.id))
              .map((p) => ({
                id: p.id,
                fullName: p.full_name,
                phone: p.phone,
                email: p.email,
                active: p.active,
                canProcessReturns: p.can_process_returns,
                canGiveDiscounts: p.can_give_discounts,
                role: roleOf.get(p.id) ?? "staff",
                createdAt: p.created_at,
              })),
          };
        },
      }),
      apiPost({
        name: "createEmployee",
        input: z.object({
          fullName: z.string().trim().min(1).max(120),
          email: z.email().max(160),
          phone: z.string().trim().max(30).default(""),
          password: z.string().min(8).max(72),
          canProcessReturns: z.boolean().default(false),
          canGiveDiscounts: z.boolean().default(false),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          // The caller's own access decides; the privileged client is only loaded once they are known to be the owner.
          if (ok(await supabase.rpc("is_admin")) !== true) throw apiError(403, "Only the owner can add staff");
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const created = await supabaseAdmin.auth.admin.createUser({
            email: input.email,
            password: input.password,
            email_confirm: true,
            user_metadata: { full_name: input.fullName },
          });
          if (created.error || !created.data.user) {
            throw apiError(400, /already/i.test(created.error?.message ?? "") ? "That email already has an account" : "The account could not be created. Check the email and password.");
          }
          const id = created.data.user.id;
          ok(await supabaseAdmin.from("user_roles").insert({ user_id: id, role: "staff" }).select("id").single());
          ok(
            await supabase
              .from("profiles")
              .update({ full_name: input.fullName, phone: input.phone, active: true, can_process_returns: input.canProcessReturns, can_give_discounts: input.canGiveDiscounts })
              .eq("id", id)
              .select("id")
              .single(),
          );
          return { id };
        },
      }),
    ),
  },
});
