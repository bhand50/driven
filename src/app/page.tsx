import Link from "next/link";
import { prisma } from "@/lib/db";
import { RO_STATUSES, STATUS_LABELS, computeTotals, fmtMoney } from "@/lib/totals";

export const dynamic = "force-dynamic";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ technician?: string | string[]; queue?: string | string[] }>;
}) {
  const filters = await searchParams;
  const technicianFilter = typeof filters.technician === "string" ? filters.technician : "";
  const queue = filters.queue === "unassigned" || filters.queue === "due" ? filters.queue : "";
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/New_York" }).format(new Date());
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

  const activeOrders = ros.filter((ro) => ro.status !== "PAID");
  const technicians = [...new Set(activeOrders.flatMap((ro) => ro.technician ? [ro.technician] : []))]
    .sort((a, b) => a.localeCompare(b));
  const dueOrders = activeOrders.filter((ro) => ro.promisedDate && ro.promisedDate <= today);
  const boardOrders = activeOrders.filter((ro) =>
    (!technicianFilter || ro.technician === technicianFilter) &&
    (queue !== "unassigned" || !ro.technician) &&
    (queue !== "due" || (ro.promisedDate && ro.promisedDate <= today))
  );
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

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Dispatch board</h2>
          <p className="text-sm text-slate-600">{dueOrders.length} due today or overdue</p>
        </div>
        <form className="mt-3 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">
            Technician
            <select name="technician" defaultValue={technicianFilter} className="rounded border border-slate-300 p-2">
              <option value="">All technicians</option>
              {technicians.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Queue
            <select name="queue" defaultValue={queue} className="rounded border border-slate-300 p-2">
              <option value="">All open orders</option>
              <option value="unassigned">Unassigned</option>
              <option value="due">Due today or overdue</option>
            </select>
          </label>
          <button className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white">Apply filters</button>
          {(technicianFilter || queue) && <Link href="/" className="px-2 py-2 text-sm underline">Clear</Link>}
        </form>
      </section>
      {boardOrders.length === 0 && (
        <p className="text-sm text-slate-600">No open repair orders match this view.</p>
      )}

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        {boardStatuses.map((status) => {
          const items = boardOrders.filter((ro) => ro.status === status);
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
                      <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                        <div>{ro.technician ?? "Unassigned"}</div>
                        {ro.promisedDate && (
                          <div className={ro.promisedDate < today ? "font-semibold text-red-700" : ""}>
                            {ro.promisedDate < today ? "Overdue" : "Due"} {ro.promisedDate}
                          </div>
                        )}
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
