import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  updateCustomer,
  createVehicle,
  deleteVehicle,
  createRepairOrder,
} from "@/lib/actions";
import { StatusBadge } from "@/components/StatusBadge";
import { computeTotals, fmtMoney } from "@/lib/totals";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      vehicles: { orderBy: { createdAt: "desc" } },
      repairOrders: {
        orderBy: { number: "desc" },
        include: { vehicle: true, lineItems: true },
      },
    },
  });
  if (!customer) notFound();

  const updateWithId = updateCustomer.bind(null, customer.id);
  const addVehicle = createVehicle.bind(null, customer.id);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          {customer.firstName} {customer.lastName}
        </h1>
        <Link href="/customers" className="text-sm text-blue-700 hover:underline">
          ← All customers
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Contact info */}
        <section className="bg-white rounded-lg border border-slate-200 p-4">
          <h2 className="font-semibold mb-3">Contact Info</h2>
          <form action={updateWithId} className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">First name</span>
                <input
                  name="firstName"
                  defaultValue={customer.firstName}
                  required
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Last name</span>
                <input
                  name="lastName"
                  defaultValue={customer.lastName}
                  required
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Phone</span>
                <input
                  name="phone"
                  defaultValue={customer.phone ?? ""}
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Email</span>
                <input
                  name="email"
                  type="email"
                  defaultValue={customer.email ?? ""}
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
            <label className="grid gap-1 text-sm">
              <span className="text-slate-600">Notes</span>
              <textarea
                name="notes"
                rows={2}
                defaultValue={customer.notes ?? ""}
                className="rounded border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <button
              type="submit"
              className="rounded bg-slate-900 text-white py-2 text-sm font-medium hover:bg-slate-700"
            >
              Save Changes
            </button>
          </form>
        </section>

        {/* Add vehicle */}
        <section className="bg-white rounded-lg border border-slate-200 p-4">
          <h2 className="font-semibold mb-3">Add Vehicle</h2>
          <form action={addVehicle} className="grid gap-3">
            <div className="grid grid-cols-3 gap-3">
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Year</span>
                <input
                  name="year"
                  type="number"
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Make *</span>
                <input
                  name="make"
                  required
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Model *</span>
                <input
                  name="model"
                  required
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">VIN</span>
                <input
                  name="vin"
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Plate</span>
                <input
                  name="plate"
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Color</span>
                <input
                  name="color"
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Mileage</span>
                <input
                  name="mileage"
                  type="number"
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded bg-slate-900 text-white py-2 text-sm font-medium hover:bg-slate-700"
            >
              Add Vehicle
            </button>
          </form>
        </section>
      </div>

      {/* Vehicles */}
      <section>
        <h2 className="text-lg font-semibold mb-3">Vehicles</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {customer.vehicles.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-lg border border-slate-200 p-4 grid gap-2"
            >
              <div className="font-medium">
                {v.year} {v.make} {v.model}
              </div>
              <div className="text-sm text-slate-600 grid gap-0.5">
                {v.plate && <span>Plate: {v.plate}</span>}
                {v.vin && <span className="break-all">VIN: {v.vin}</span>}
                {v.mileage != null && (
                  <span>Mileage: {v.mileage.toLocaleString()}</span>
                )}
                {v.color && <span>Color: {v.color}</span>}
              </div>
              <div className="flex gap-2 mt-1">
                <form action={createRepairOrder}>
                  <input type="hidden" name="customerId" value={customer.id} />
                  <input type="hidden" name="vehicleId" value={v.id} />
                  <button
                    type="submit"
                    className="rounded bg-orange-500 text-white px-3 py-1.5 text-xs font-medium hover:bg-orange-600"
                  >
                    New Repair Order
                  </button>
                </form>
                <form action={deleteVehicle.bind(null, v.id)}>
                  <button
                    type="submit"
                    className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                  >
                    Delete
                  </button>
                </form>
              </div>
            </div>
          ))}
          {customer.vehicles.length === 0 && (
            <p className="text-slate-500 text-sm">No vehicles on file.</p>
          )}
        </div>
      </section>

      {/* Repair order history */}
      <section>
        <h2 className="text-lg font-semibold mb-3">Repair Orders</h2>
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-medium">RO #</th>
                <th className="px-4 py-2.5 font-medium">Vehicle</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Concern</th>
                <th className="px-4 py-2.5 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customer.repairOrders.map((ro) => {
                const totals = computeTotals(
                  ro.lineItems,
                  ro.taxRate,
                  ro.suppliesFee
                );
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
                      {ro.vehicle.year} {ro.vehicle.make} {ro.vehicle.model}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={ro.status} />
                    </td>
                    <td className="px-4 py-2.5 max-w-xs truncate">
                      {ro.concern ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium">
                      {fmtMoney(totals.total)}
                    </td>
                  </tr>
                );
              })}
              {customer.repairOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No repair orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
