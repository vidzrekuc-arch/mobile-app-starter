import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ok } from "@/lib/shop.server";

const Expense = z.object({
  id: z.uuid(),
  title: z.string(),
  category: z.string(),
  amount: z.number(),
  expenseDate: z.string(),
  description: z.string(),
  paymentMethod: z.string(),
  recordedBy: z.string(),
});

export const Route = createFileRoute("/api/public/expenses")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listExpenses",
        input: z.object({ from: z.iso.date().optional(), to: z.iso.date().optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({ expenses: z.array(Expense), total: z.number() }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("expenses").select("*, profiles(full_name)");
          let sum = supabase.from("expenses").select("amount.sum()");
          if (input.from) {
            query = query.gte("expense_date", input.from);
            sum = sum.gte("expense_date", input.from);
          }
          if (input.to) {
            query = query.lte("expense_date", input.to);
            sum = sum.lte("expense_date", input.to);
          }
          const offset = input.offset ?? 0;
          const rows = ok(await query.order("expense_date", { ascending: false }).order("id").range(offset, offset + 59));
          const total = await sum.maybeSingle();
          return {
            expenses: rows.map((e) => ({
              id: e.id,
              title: e.title,
              category: e.category,
              amount: e.amount,
              expenseDate: e.expense_date,
              description: e.description,
              paymentMethod: e.payment_method,
              recordedBy: e.profiles?.full_name ?? "",
            })),
            total: Number((total.data as { sum?: number | null } | null)?.sum ?? rows.reduce((t, e) => t + e.amount, 0)),
          };
        },
      }),
      apiPost({
        name: "createExpense",
        input: z.object({
          title: z.string().trim().min(1).max(120),
          category: z.enum(["rent", "electricity", "internet", "transport", "salaries", "repairs", "packaging", "other"]),
          amount: z.number().positive(),
          expenseDate: z.iso.date(),
          description: z.string().trim().max(500).default(""),
          paymentMethod: z.enum(["cash", "mtn_momo", "telecel_cash", "at_money", "bank_transfer", "card"]).default("cash"),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) =>
          ok(
            await supabase
              .from("expenses")
              .insert({
                title: input.title,
                category: input.category,
                amount: input.amount,
                expense_date: input.expenseDate,
                description: input.description,
                payment_method: input.paymentMethod,
              })
              .select("id")
              .single(),
          ),
      }),
    ),
  },
});
