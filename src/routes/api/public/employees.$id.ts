import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import { Employee, Ok } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/employees/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getEmployee",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          employee: Employee,
          salesCount: z.number(),
          salesTotal: z.number(),
          logins: z.array(z.object({ id: z.uuid(), success: z.boolean(), method: z.string(), reason: z.string().nullable(), createdAt: z.string() })),
          activity: z.array(z.object({ id: z.uuid(), action: z.string(), entity: z.string(), createdAt: z.string() })),
        }),
        handler: async ({ input, supabase }) => {
          if (ok(await supabase.rpc("is_admin")) !== true) throw apiError(403, "Only the owner can manage staff");
          const p = ok(await supabase.from("profiles").select("*").eq("id", input.id).single());
          const [roles, logins, activity, totals] = await Promise.all([
            supabase.from("user_roles").select("role").eq("user_id", input.id),
            supabase.from("employee_sessions").select("id, success, method, reason, created_at").eq("user_id", input.id).order("created_at", { ascending: false }).limit(30),
            supabase.from("activity_logs").select("id, action, entity, created_at").eq("user_id", input.id).order("created_at", { ascending: false }).limit(40),
            supabase.from("sales").select("total.sum(), id.count()").eq("employee_id", input.id).neq("status", "cancelled").maybeSingle(),
          ]);
          const t = totals.data as { sum?: number | null; count?: number | null } | null;
          return {
            employee: {
              id: p.id,
              fullName: p.full_name,
              phone: p.phone,
              email: p.email,
              active: p.active,
              canProcessReturns: p.can_process_returns,
              canGiveDiscounts: p.can_give_discounts,
              role: roles.data?.some((r) => r.role === "admin") ? "admin" : "staff",
              createdAt: p.created_at,
            },
            salesCount: Number(t?.count ?? 0),
            salesTotal: Number(t?.sum ?? 0),
            logins: (logins.data ?? []).map((l) => ({ id: l.id, success: l.success, method: l.method, reason: l.reason, createdAt: l.created_at })),
            activity: (activity.data ?? []).map((a) => ({ id: a.id, action: a.action, entity: a.entity, createdAt: a.created_at })),
          };
        },
      }),
      apiPatch({
        name: "updateEmployee",
        input: z.object({
          id: z.uuid(),
          fullName: z.string().trim().min(1).max(120).optional(),
          phone: z.string().trim().max(30).optional(),
          active: z.boolean().optional(),
          canProcessReturns: z.boolean().optional(),
          canGiveDiscounts: z.boolean().optional(),
        }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          if (input.id === userId && input.active === false) throw apiError(400, "You cannot switch off your own account");
          const patch = {
            ...(input.fullName === undefined ? {} : { full_name: input.fullName }),
            ...(input.phone === undefined ? {} : { phone: input.phone }),
            ...(input.active === undefined ? {} : { active: input.active }),
            ...(input.canProcessReturns === undefined ? {} : { can_process_returns: input.canProcessReturns }),
            ...(input.canGiveDiscounts === undefined ? {} : { can_give_discounts: input.canGiveDiscounts }),
          };
          ok(await supabase.from("profiles").update(patch).eq("id", input.id).select("id").single());
          return { ok: true };
        },
      }),
      apiPost({
        name: "resetEmployeePassword",
        input: z.object({ id: z.uuid(), password: z.string().min(8).max(72) }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          if (ok(await supabase.rpc("is_admin")) !== true) throw apiError(403, "Only the owner can reset passwords");
          if (input.id === userId) throw apiError(400, "Change your own password from Settings");
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.auth.admin.updateUserById(input.id, { password: input.password });
          if (error) throw apiError(400, "The password could not be changed. Try a longer one.");
          // Their presence check ends too, so the old phone has to prove itself again.
          await supabaseAdmin.from("employee_sessions").update({ revoked_at: new Date().toISOString() }).eq("user_id", input.id).is("revoked_at", null);
          await supabaseAdmin.from("activity_logs").insert({ user_id: userId, action: "password.reset", entity: "profiles", entity_id: input.id });
          return { ok: true };
        },
      }),
    ),
  },
});
