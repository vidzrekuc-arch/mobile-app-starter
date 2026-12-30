import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

import type { ListSellableUnitsOutput, SearchCatalogOutput } from "./api.gen";

export type CatalogProduct = SearchCatalogOutput["products"][number];
export type SellableUnit = ListSellableUnitsOutput["units"][number];

export interface CartLine {
  key: string;
  product: CatalogProduct;
  /** The exact device, for phones and other serial-tracked products. */
  unit: SellableUnit | null;
  quantity: number;
  discount: number;
}

interface CartValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  /** Adds one; returns false when no more of it is in stock or that device is already in the cart. */
  add: (product: CatalogProduct, unit?: SellableUnit | null) => boolean;
  setQuantity: (key: string, quantity: number) => void;
  setDiscount: (key: string, discount: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const Ctx = createContext<CartValue | null>(null);

export const linePrice = (line: CartLine) => line.unit?.sellingPrice ?? line.product.sellingPrice;
export const lineTotal = (line: CartLine) => linePrice(line) * line.quantity - line.discount;

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);

  const add = useCallback(
    (product: CatalogProduct, unit: SellableUnit | null = null) => {
      const key = unit ? `u:${unit.id}` : `p:${product.id}`;
      const existing = lines.find((l) => l.key === key);
      if (unit) {
        if (existing) return false;
        setLines((prev) => [...prev, { key, product, unit, quantity: 1, discount: 0 }]);
        return true;
      }
      if ((existing?.quantity ?? 0) >= product.quantity) return false;
      setLines((prev) =>
        existing ? prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l)) : [...prev, { key, product, unit: null, quantity: 1, discount: 0 }],
      );
      return true;
    },
    [lines],
  );

  const value = useMemo<CartValue>(
    () => ({
      lines,
      count: lines.reduce((t, l) => t + l.quantity, 0),
      subtotal: lines.reduce((t, l) => t + linePrice(l) * l.quantity, 0),
      add,
      setQuantity: (key, quantity) =>
        setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(quantity, l.unit ? 1 : l.product.quantity)) } : l))),
      setDiscount: (key, discount) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, discount: Math.max(0, discount) } : l))),
      remove: (key) => setLines((prev) => prev.filter((l) => l.key !== key)),
      clear: () => setLines([]),
    }),
    [lines, add],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("useCart needs CartProvider");
  return value;
}
