// Pure formatting and labels: no app imports, so it can be tested on its own.
/** Ghana cedi, always two decimals: GH₵1,250.00. */
export function money(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  const [whole = "0", cents = "00"] = Math.abs(n).toFixed(2).split(".");
  return `${n < 0 ? "-" : ""}GH₵${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}

/** Reads what a person typed as an amount: "1,250.50", "1250", " 20 ". */
export function parseAmount(text: string): number {
  const n = Number(text.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");

// The shop runs on Ghana time (UTC all year), whatever the phone is set to.
export function dateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}

export function dateOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export const today = () => isoDay(new Date());
export const daysAgo = (n: number) => isoDay(new Date(Date.now() - n * 86_400_000));

export type RangeKey = "today" | "7d" | "30d" | "month" | "year";
export const RANGES: { label: string; value: RangeKey }[] = [
  { label: "Today", value: "today" },
  { label: "7 days", value: "7d" },
  { label: "30 days", value: "30d" },
  { label: "This month", value: "month" },
  { label: "This year", value: "year" },
];

export function rangeDates(key: RangeKey): { from: string; to: string } {
  const to = today();
  if (key === "today") return { from: to, to };
  if (key === "7d") return { from: daysAgo(6), to };
  if (key === "30d") return { from: daysAgo(29), to };
  if (key === "month") return { from: `${to.slice(0, 7)}-01`, to };
  return { from: `${to.slice(0, 4)}-01-01`, to };
}

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "mtn_momo", label: "MTN MoMo" },
  { value: "telecel_cash", label: "Telecel Cash" },
  { value: "at_money", label: "AT Money" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "card", label: "Card" },
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export const EXPENSE_CATEGORIES = [
  { value: "rent", label: "Rent" },
  { value: "electricity", label: "Electricity" },
  { value: "internet", label: "Internet" },
  { value: "transport", label: "Transport" },
  { value: "salaries", label: "Staff salaries" },
  { value: "repairs", label: "Repairs" },
  { value: "packaging", label: "Packaging" },
  { value: "other", label: "Other" },
] as const;

const LABELS: Record<string, string> = {
  ...Object.fromEntries(PAYMENT_METHODS.map((m) => [m.value, m.label])),
  ...Object.fromEntries(EXPENSE_CATEGORIES.map((m) => [m.value, m.label])),
  in_stock: "In stock",
  reserved: "Reserved",
  sold: "Sold",
  returned: "Returned",
  defective: "Defective",
  under_repair: "Under repair",
  completed: "Completed",
  partially_refunded: "Part refunded",
  refunded: "Refunded",
  cancelled: "Cancelled",
  pending: "Waiting",
  approved: "Approved",
  rejected: "Rejected",
  received: "Stock received",
  customer_return: "Customer return",
  supplier_return: "Returned to supplier",
  damaged: "Damaged or defective",
  adjustment: "Adjustment",
  cancelled_sale: "Cancelled sale",
  resalable: "Looks resalable",
  needs_inspection: "Needs inspection",
  new: "New",
  used: "Used",
  refurbished: "Refurbished",
  admin: "Owner",
  staff: "Staff",
  gps: "Location",
  code: "Access code",
};

/** A stored value in the words the shop uses; a value this version does not know reads as itself. */
export function label(value: string | null | undefined): string {
  if (!value) return "";
  return LABELS[value] ?? value.replace(/[_.]/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function warranty(days: number): string {
  if (!days) return "No warranty";
  if (days % 365 === 0) return `${days / 365} year${days === 365 ? "" : "s"} warranty`;
  if (days % 30 === 0) return `${days / 30} month${days === 30 ? "" : "s"} warranty`;
  return `${days} days warranty`;
}

