import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { callerIp, ok } from "@/lib/shop.server";

const Location = z.object({
  name: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  radiusM: z.number(),
  networkSet: z.boolean(),
  onShopNetwork: z.boolean(),
  enforceNetwork: z.boolean(),
  accessCode: z.string().nullable(),
  accessCodeExpiresAt: z.string().nullable(),
});

type Row = {
  name: string;
  latitude: number | null;
  longitude: number | null;
  radius_m: number;
  network_ip: string | null;
  enforce_network: boolean;
  access_code: string | null;
  access_code_expires_at: string | null;
};

const shape = (r: Row, ip: string) => {
  const live = r.access_code_expires_at !== null && new Date(r.access_code_expires_at) > new Date();
  return {
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    radiusM: r.radius_m,
    networkSet: r.network_ip !== null,
    onShopNetwork: r.network_ip !== null && r.network_ip === ip,
    enforceNetwork: r.enforce_network,
    accessCode: live ? r.access_code : null,
    accessCodeExpiresAt: live ? r.access_code_expires_at : null,
  };
};

export const Route = createFileRoute("/api/public/location")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getShopLocation",
        output: Location,
        handler: async ({ supabase, request }) => shape(ok(await supabase.from("shop_locations").select("*").limit(1).single()), callerIp(request)),
      }),
      apiPatch({
        name: "updateShopLocation",
        input: z.object({
          name: z.string().trim().min(1).max(60).optional(),
          latitude: z.number().min(-90).max(90).optional(),
          longitude: z.number().min(-180).max(180).optional(),
          radiusM: z.number().int().min(20).max(2000).optional(),
          enforceNetwork: z.boolean().optional(),
          // Remembers the network this request came from as the shop's Wi-Fi.
          useThisNetwork: z.boolean().optional(),
          forgetNetwork: z.boolean().optional(),
          // Issues a fresh staff access code that works for this many hours; 0 cancels the current one.
          accessCodeHours: z.number().int().min(0).max(24).optional(),
        }),
        output: Location,
        handler: async ({ input, supabase, request }) => {
          const ip = callerIp(request);
          const current = ok(await supabase.from("shop_locations").select("id").limit(1).single());
          const patch: Partial<Row> & { updated_at: string } = { updated_at: new Date().toISOString() };
          if (input.name !== undefined) patch.name = input.name;
          if (input.latitude !== undefined) patch.latitude = input.latitude;
          if (input.longitude !== undefined) patch.longitude = input.longitude;
          if (input.radiusM !== undefined) patch.radius_m = input.radiusM;
          if (input.enforceNetwork !== undefined) patch.enforce_network = input.enforceNetwork;
          if (input.useThisNetwork && ip) patch.network_ip = ip;
          if (input.forgetNetwork) {
            patch.network_ip = null;
            patch.enforce_network = false;
          }
          if (input.accessCodeHours !== undefined) {
            if (input.accessCodeHours === 0) {
              patch.access_code = null;
              patch.access_code_expires_at = null;
            } else {
              const digits = new Uint32Array(1);
              crypto.getRandomValues(digits);
              patch.access_code = String((digits[0] ?? 0) % 1_000_000).padStart(6, "0");
              patch.access_code_expires_at = new Date(Date.now() + input.accessCodeHours * 3_600_000).toISOString();
            }
          }
          return shape(ok(await supabase.from("shop_locations").update(patch).eq("id", current.id).select("*").single()), ip);
        },
      }),
    ),
  },
});
