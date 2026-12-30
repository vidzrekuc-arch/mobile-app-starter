import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { camel, ok } from "@/lib/shop.server";

const n = z.number();

export const Route = createFileRoute("/api/public/dashboard")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getDashboard",
        output: z.object({
          todaySales: n,
          todayCount: n,
          monthSales: n,
          monthCount: n,
          yearSales: n,
          products: n,
          unitsInStock: n,
          phonesInStock: n,
          accessoriesInStock: n,
          lowStock: n,
          outOfStock: n,
          stockCostValue: n,
          stockSellValue: n,
          outstandingBalances: n,
          pendingRefunds: n,
          awaitingInspection: n,
          unreadNotifications: n,
          lowStockItems: z.array(z.object({ id: z.uuid(), name: z.string(), quantity: n, minStock: n })),
        }),
        handler: async ({ supabase }) => camel(ok(await supabase.rpc("dashboard_summary"))),
      }),
    ),
  },
});
