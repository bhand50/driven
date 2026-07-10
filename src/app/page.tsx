import Link from "next/link";
import { prisma } from "@/lib/db";
import { RO_STATUSES, STATUS_LABELS, computeTotals, fmtMoney } from "@/lib/totals";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const ros = await prisma.repairOrder.findMany({
    include: { customer: true, vehicle: true, lineItems: true },
    orderBy: { updatedAt: "desc" },
  });

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const inShop = ros.filter((ro) =>
    ["APPROVED", "IN_PROGRESS"].includes(ro.status)
  ).length;
  const awaitingApproval = ros.filter((ro) => ro.status === "ESTIMATE").length;
  const readyForPickup = ros.filter((ro) => ro.status === "COMPLETE").length;
  const paidToday = ros
    .filter((ro) => ro.status === "PAID" && ro.updatedAt >= startOfDay)
    .reduce(
      (sum, ro) =>
        sum + computeTotals(ro.lineItems, ro.taxRate, ro.suppliesFee).total,
      0
    );

  const stats = [
    { label: "Cars in shop", value: String(inShop) },
    { label: "Awaiting approval", value: String(awaitingApproval) },
    { label: "Ready for pickup", value: String(readyForPickup) },
    { label: "Collected today", value: fmtMoney(paidToday) },
  ];

  // Board shows the active pipeline; PAID drops off after the day it's paid.
  const boardStatuses = RO_STATUSES.filter((s) => s !== "PAID");

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link
          href="/repair-orders"
          className="rounded bg-orange-500 text-white px-4 py-2 text-sm font-medium hover:bg-orange-600"
        >
          + New Repair Order
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-lg border border-slate-200 p-4"
          >
            <div className="text-sm text-slate-500">{s.label}</div>
            <div className="text-2xl font-bold mt-1">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Status board */}
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        {boardStatuses.map((status) => {
          const items = ros.filter((ro) => ro.status === status);
          return (
            <div
              key={status}
              className="bg-slate-100 rounded-lg p-2 min-h-40"
            >
              <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 flex justify-between">
                {STATUS_LABELS[status]}
                <span>{items.length}</span>
              </div>
              <div className="grid gap-2">
                {items.map((ro) => {
                  const totals = computeTotals(
                    ro.lineItems,
                    ro.taxRate,
                    ro.suppliesFee
                  );
                  return (
                    <Link
                      key={ro.id}
                      href={`/repair-orders/${ro.id}`}
                      className="block bg-white rounded-md border border-slate-200 p-3 hover:border-orange-400 transition-colors"
                    >
                      <div className="flex justify-between items-baseline">
                        <span className="font-semibold text-sm">
                          #{ro.number}
                        </span>
                        <span className="text-xs font-medium">
                          {fmtMoney(totals.total)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        {ro.vehicle.year} {ro.vehicle.make} {ro.vehicle.model}
                      </div>
                      <div className="text-xs text-slate-500">
                        {ro.customer.firstName} {ro.customer.lastName}
                      </div>
                      {ro.concern && (
                        <div className="text-xs text-slate-400 mt-1 truncate">
                          {ro.concern}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
