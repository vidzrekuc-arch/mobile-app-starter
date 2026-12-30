import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ok } from "@/lib/shop.server";

const Category = z.object({ id: z.uuid(), name: z.string() });

export const Route = createFileRoute("/api/public/categories")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCategories",
        output: z.object({ categories: z.array(Category) }),
        handler: async ({ supabase }) => ({
          categories: ok(await supabase.from("categories").select("id, name").order("sort_order").order("name")),
        }),
      }),
      apiPost({
        name: "createCategory",
        input: z.object({ name: z.string().trim().min(1).max(60) }),
        output: Category,
        handler: async ({ input, supabase }) =>
          ok(await supabase.from("categories").insert({ name: input.name }).select("id, name").single()),
      }),
    ),
  },
});
