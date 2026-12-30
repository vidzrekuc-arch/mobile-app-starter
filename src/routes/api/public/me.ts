import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: z.object({
          userId: z.uuid(),
          email: z.string(),
          fullName: z.string(),
          role: z.string(),
          active: z.boolean(),
          canProcessReturns: z.boolean(),
          canGiveDiscounts: z.boolean(),
          accessOk: z.boolean(),
          accessExpiresAt: z.string().nullable(),
          shop: z
            .object({
              shopName: z.string(),
              taxEnabled: z.boolean(),
              taxName: z.string(),
              taxRate: z.number(),
              allowCreditSales: z.boolean(),
            })
            .nullable(),
          unreadNotifications: z.number(),
        }),
        handler: async ({ supabase, userId }) => {
          const [profile, roles, access, session, shop, unread] = await Promise.all([
            supabase.from("profiles").select("full_name, email, active, can_process_returns, can_give_discounts").eq("id", userId).maybeSingle(),
            supabase.from("user_roles").select("role").eq("user_id", userId),
            supabase.rpc("can_operate"),
            supabase.from("employee_sessions").select("expires_at").eq("user_id", userId).eq("success", true).is("revoked_at", null).order("created_at", { ascending: false }).limit(1),
            supabase.from("business_settings").select("shop_name, tax_enabled, tax_name, tax_rate, allow_credit_sales").maybeSingle(),
            supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
          ]);
          const role = roles.data?.some((r) => r.role === "admin") ? "admin" : roles.data?.some((r) => r.role === "staff") ? "staff" : "none";
          const s = shop.data;
          return {
            userId,
            email: profile.data?.email ?? "",
            fullName: profile.data?.full_name ?? "",
            role,
            active: profile.data?.active ?? false,
            canProcessReturns: role === "admin" || (profile.data?.can_process_returns ?? false),
            canGiveDiscounts: role === "admin" || (profile.data?.can_give_discounts ?? false),
            accessOk: access.data === true,
            accessExpiresAt: role === "staff" ? (session.data?.[0]?.expires_at ?? null) : null,
            shop: s
              ? { shopName: s.shop_name, taxEnabled: s.tax_enabled, taxName: s.tax_name, taxRate: s.tax_rate, allowCreditSales: s.allow_credit_sales }
              : null,
            unreadNotifications: unread.count ?? 0,
          };
        },
      }),
    ),
  },
});
