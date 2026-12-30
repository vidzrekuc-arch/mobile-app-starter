import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { AdminUnit, Ok } from "@/lib/api-schemas/shop";
import { ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/units/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getUnit",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          unit: AdminUnit,
          supplierName: z.string().nullable(),
          receiptNo: z.string().nullable(),
          customerName: z.string().nullable(),
          history: z.array(
            z.object({ id: z.uuid(), event: z.string(), fromStatus: z.string().nullable(), toStatus: z.string(), note: z.string(), userName: z.string(), createdAt: z.string() }),
          ),
        }),
        handler: async ({ input, supabase }) => {
          const u = ok(
            await supabase
              .from("product_serial_numbers")
              .select("*, products(name), suppliers(name), sales(receipt_no, customers(full_name))")
              .eq("id", input.id)
              .single(),
          );
          const events = ok(await supabase.from("unit_events").select("*").eq("unit_id", input.id).order("created_at", { ascending: false }).limit(200));
          const people = ok(await supabase.from("profiles").select("id, full_name"));
          const names = new Map(people.map((p) => [p.id, p.full_name]));
          return {
            unit: {
              id: u.id,
              productId: u.product_id,
              productName: u.products?.name ?? "",
              imei1: u.imei1,
              imei2: u.imei2,
              serialNumber: u.serial_number,
              colour: u.colour,
              storage: u.storage,
              purchasePrice: u.purchase_price,
              sellingPrice: u.selling_price,
              warrantyDays: u.warranty_days,
              status: u.status,
              receivedAt: u.received_at,
              soldAt: u.sold_at,
              saleId: u.sale_id,
            },
            supplierName: u.suppliers?.name ?? null,
            receiptNo: u.sales?.receipt_no ?? null,
            customerName: u.sales?.customers?.full_name ?? null,
            history: events.map((e) => ({
              id: e.id,
              event: e.event,
              fromStatus: e.from_status,
              toStatus: e.to_status,
              note: e.note,
              userName: (e.user_id && names.get(e.user_id)) || "",
              createdAt: e.created_at,
            })),
          };
        },
      }),
      apiPatch({
        name: "setUnitStatus",
        input: z.object({
          id: z.uuid(),
          status: z.enum(["in_stock", "reserved", "returned", "defective", "under_repair"]),
          note: z.string().trim().min(3).max(300),
        }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("set_unit_status", { _unit: input.id, _status: input.status, _note: input.note });
          if (error) ok({ data: null, error });
          return { ok: true };
        },
      }),
    ),
  },
});
