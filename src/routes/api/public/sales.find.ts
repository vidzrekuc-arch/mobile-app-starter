import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { SaleDetail } from "@/lib/api-schemas/shop";
import { camel, ok } from "@/lib/shop.server";

export const Route = createFileRoute("/api/public/sales/find")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "findSaleByReceipt",
        input: z.object({ receiptNo: z.string().trim().min(1).max(40) }),
        output: z.object({ sale: SaleDetail.nullable() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("find_sale", { _receipt_no: input.receiptNo });
          if (error) ok({ data, error });
          return { sale: data ? camel(data) : null };
        },
      }),
    ),
  },
});
