import { createFileRoute } from "@tanstack/react-router";

import { apiDelete, apiHandlers } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteAccount",
        output: Ok,
        handler: async ({ userId }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);
          await supabaseAdmin
            .from("profiles")
            .update({ full_name: "Former team member", email: null, phone: null, active: false, can_process_returns: false, can_give_discounts: false })
            .eq("id", userId);
          await supabaseAdmin.from("employee_sessions").update({ revoked_at: new Date().toISOString() }).eq("user_id", userId).is("revoked_at", null);
          // Sales keep pointing at the anonymised profile, so an account with sales is emptied and locked rather than removed.
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) {
            const { error: lockError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
              email: `deleted-${userId}@deleted.invalid`,
              password: crypto.randomUUID() + crypto.randomUUID(),
              ban_duration: "876000h",
              user_metadata: {},
            });
            if (lockError) throw lockError;
          }
          return { ok: true };
        },
      }),
    ),
  },
});
