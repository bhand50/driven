import Link from "next/link";
import { prisma } from "@/lib/db";
import { createRepairOrder } from "@/lib/actions";
import { StatusBadge } from "@/components/StatusBadge";
import { computeTotals, fmtMoney } from "@/lib/totals";

export const dynamic = "force-dynamic";

export default async function RepairOrdersPage() {
  const [ros, customers] = await Promise.all([
    prisma.repairOrder.findMany({
      orderBy: { number: "desc" },
      include: { customer: true, vehicle: true, lineItems: true },
    }),
    prisma.customer.findMany({
      orderBy: { lastName: "asc" },
      include: { vehicles: true },
    }),
  ]);

  const customersWithVehicles = customers.filter((c) => c.vehicles.length > 0);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Repair Orders</h1>
      </div>

      {/* Quick create */}
      <section className="bg-white rounded-lg border border-slate-200 p-4">
        <h2 className="font-semibold mb-3 text-sm">New Repair Order</h2>
        {customersWithVehicles.length === 0 ? (
          <p className="text-sm text-slate-500">
            Add a{" "}
            <Link href="/customers" className="text-blue-700 hover:underline">
              customer with a vehicle
            </Link>{" "}
            first.
          </p>
        ) : (
          <form
            action={createRepairOrder}
            className="flex flex-wrap items-end gap-3"
          >
            <label className="grid gap-1 text-sm">
              <span className="text-slate-600">Vehicle</span>
              <select
                name="vehicleKey"
                className="rounded border border-slate-300 px-2.5 py-1.5 min-w-64"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Select vehicle…
                </option>
                {customersWithVehicles.flatMap((c) =>
                  c.vehicles.map((v) => (
                    <option key={v.id} value={`${c.id}|${v.id}`}>
                      {c.firstName} {c.lastName} — {v.year} {v.make} {v.model}
                    </option>
                  ))
                )}
              </select>
            </label>
            <label className="grid gap-1 text-sm flex-1 min-w-48">
              <span className="text-slate-600">Customer concern</span>
              <input
                name="concern"
                placeholder="e.g. Brakes squealing"
                className="rounded border border-slate-300 px-2.5 py-1.5 w-full"
              />
            </label>
            <button className="rounded bg-orange-500 text-white px-4 py-2 text-sm font-medium hover:bg-orange-600">
              Create RO
            </button>
          </form>
        )}
      </section>

      {/* RO table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-slate-600">
            <tr>
              <th className="px-4 py-2.5 font-medium">RO #</th>
              <th className="px-4 py-2.5 font-medium">Customer</th>
              <th className="px-4 py-2.5 font-medium">Vehicle</th>
              <th className="px-4 py-2.5 font-medium">Concern</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ros.map((ro) => {
              const totals = computeTotals(ro.lineItems, ro.taxRate, ro.suppliesFee);
              return (
                <tr key={ro.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/repair-orders/${ro.id}`}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      #{ro.number}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">
                    {ro.customer.firstName} {ro.customer.lastName}
                  </td>
                  <td className="px-4 py-2.5">
                    {ro.vehicle.year} {ro.vehicle.make} {ro.vehicle.model}
                  </td>
                  <td className="px-4 py-2.5 max-w-xs truncate">
                    {ro.concern ?? "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={ro.status} />
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {fmtMoney(totals.total)}
                  </td>
                </tr>
              );
            })}
            {ros.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No repair orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
