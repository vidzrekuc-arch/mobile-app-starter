import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { camel, ok } from "@/lib/shop.server";

const n = z.number();
const Bar = z.object({ label: z.string(), sales: n, count: n.optional(), quantity: n.optional(), profit: n.optional() });

export const Report = z.object({
  summary: z.object({
    grossSales: n,
    discounts: n,
    tax: n,
    refunds: n,
    netSales: n,
    cogs: n,
    grossProfit: n,
    expenses: n,
    netProfit: n,
    transactions: n,
    balances: n,
  }),
  byDay: z.array(Bar),
  byCategory: z.array(Bar),
  byProduct: z.array(Bar),
  byEmployee: z.array(Bar),
  byPayment: z.array(z.object({ label: z.string(), amount: n, count: n })),
  expensesByCategory: z.array(z.object({ label: z.string(), amount: n })),
  refunds: z.array(z.object({ receiptNo: z.string(), amount: n, reason: z.string(), method: z.string(), date: z.string() })),
  customerBalances: z.array(z.object({ name: z.string(), phone: z.string(), balance: n })),
  monthly: z.array(z.object({ label: z.string(), sales: n, expenses: n, profit: n })),
  yearly: z.array(z.object({ label: z.string(), sales: n, count: n })),
});

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getReport",
        input: z.object({ from: z.iso.date(), to: z.iso.date() }),
        output: Report,
        handler: async ({ input, supabase }) => camel(ok(await supabase.rpc("business_report", { _from: input.from, _to: input.to }))),
      }),
    ),
  },
});
