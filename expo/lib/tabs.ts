// The app's places, defined once for the phones' native tab bar and the browser preview's bar.
export interface TabDef {
  name: string;
  title: string;
  sf: { default: string; selected: string };
  md: string;
  adminOnly?: boolean;
}

export const TABS: TabDef[] = [
  { name: "index", title: "Sell", sf: { default: "cart", selected: "cart.fill" }, md: "shopping_cart" },
  { name: "stock", title: "Stock", sf: { default: "shippingbox", selected: "shippingbox.fill" }, md: "inventory_2" },
  { name: "sales", title: "Sales", sf: { default: "doc.text", selected: "doc.text.fill" }, md: "receipt_long" },
  { name: "overview", title: "Overview", sf: { default: "chart.bar", selected: "chart.bar.fill" }, md: "bar_chart", adminOnly: true },
  { name: "more", title: "More", sf: { default: "ellipsis.circle", selected: "ellipsis.circle.fill" }, md: "more_horiz" },
];

export const accent = { light: "#4b2e9e", dark: "#a996ff" };
export const accentTint = { light: "#e4defa", dark: "#2f2757" };
