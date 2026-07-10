export type LineItemLike = {
  type: string;
  hours: number | null;
  rate: number | null;
  quantity: number | null;
  price: number | null;
  taxable: boolean;
};

export function lineTotal(item: LineItemLike): number {
  if (item.type === "LABOR") {
    return (item.hours ?? 0) * (item.rate ?? 0);
  }
  return (item.quantity ?? 0) * (item.price ?? 0);
}

export function computeTotals(
  items: LineItemLike[],
  taxRate: number,
  suppliesFee: number
) {
  const laborTotal = items
    .filter((i) => i.type === "LABOR")
    .reduce((sum, i) => sum + lineTotal(i), 0);
  const partsTotal = items
    .filter((i) => i.type === "PART")
    .reduce((sum, i) => sum + lineTotal(i), 0);
  const taxableBase =
    items.filter((i) => i.taxable).reduce((sum, i) => sum + lineTotal(i), 0) +
    suppliesFee;
  const subtotal = laborTotal + partsTotal;
  const tax = taxableBase * (taxRate / 100);
  const total = subtotal + suppliesFee + tax;
  return { laborTotal, partsTotal, subtotal, suppliesFee, tax, total };
}

export function fmtMoney(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export const RO_STATUSES = [
  "ESTIMATE",
  "APPROVED",
  "IN_PROGRESS",
  "COMPLETE",
  "INVOICED",
  "PAID",
] as const;

export type RoStatus = (typeof RO_STATUSES)[number];

export const STATUS_LABELS: Record<string, string> = {
  ESTIMATE: "Estimate",
  APPROVED: "Approved",
  IN_PROGRESS: "In Progress",
  COMPLETE: "Complete",
  INVOICED: "Invoiced",
  PAID: "Paid",
};

export const STATUS_COLORS: Record<string, string> = {
  ESTIMATE: "bg-slate-100 text-slate-700 border-slate-300",
  APPROVED: "bg-blue-50 text-blue-700 border-blue-300",
  IN_PROGRESS: "bg-amber-50 text-amber-700 border-amber-300",
  COMPLETE: "bg-emerald-50 text-emerald-700 border-emerald-300",
  INVOICED: "bg-violet-50 text-violet-700 border-violet-300",
  PAID: "bg-green-100 text-green-800 border-green-400",
};
