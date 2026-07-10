import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  addLineItem,
  deleteLineItem,
  deleteRepairOrder,
  updateLineItem,
  updateRepairOrderDetails,
  updateRepairOrderStatus,
} from "@/lib/actions";
import { StatusBadge } from "@/components/StatusBadge";
import {
  RO_STATUSES,
  STATUS_LABELS,
  computeTotals,
  fmtMoney,
  lineTotal,
} from "@/lib/totals";

export const dynamic = "force-dynamic";

const inputCls = "rounded border border-slate-300 px-2 py-1 text-sm";

export default async function RepairOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ro = await prisma.repairOrder.findUnique({
    where: { id },
    include: {
      customer: true,
      vehicle: true,
      lineItems: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!ro) notFound();

  const settings = await prisma.shopSettings.findUnique({ where: { id: 1 } });
  const laborRate = settings?.laborRate ?? 120;
  const totals = computeTotals(ro.lineItems, ro.taxRate, ro.suppliesFee);
  const labor = ro.lineItems.filter((i) => i.type === "LABOR");
  const parts = ro.lineItems.filter((i) => i.type === "PART");

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">RO #{ro.number}</h1>
          <StatusBadge status={ro.status} />
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/repair-orders/${ro.id}/print`}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
          >
            Print / PDF
          </Link>
          <form action={deleteRepairOrder.bind(null, ro.id)}>
            <button className="rounded border border-red-200 bg-white px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
              Delete RO
            </button>
          </form>
        </div>
      </div>

      {/* Status workflow */}
      <div className="bg-white rounded-lg border border-slate-200 p-3 flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-600 mr-1">Status:</span>
        {RO_STATUSES.map((s) => (
          <form key={s} action={updateRepairOrderStatus.bind(null, ro.id, s)}>
            <button
              disabled={s === ro.status}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                s === ro.status
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
              }`}
            >
              {STATUS_LABELS[s]}
            </button>
          </form>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-6 content-start">
          {/* Customer + vehicle */}
          <section className="bg-white rounded-lg border border-slate-200 p-4 grid sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-1">
                Customer
              </h3>
              <Link
                href={`/customers/${ro.customer.id}`}
                className="font-medium text-blue-700 hover:underline"
              >
                {ro.customer.firstName} {ro.customer.lastName}
              </Link>
              <div className="text-sm text-slate-600">
                {ro.customer.phone && <div>{ro.customer.phone}</div>}
                {ro.customer.email && <div>{ro.customer.email}</div>}
              </div>
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-1">
                Vehicle
              </h3>
              <div className="font-medium">
                {ro.vehicle.year} {ro.vehicle.make} {ro.vehicle.model}
              </div>
              <div className="text-sm text-slate-600">
                {ro.vehicle.plate && <div>Plate: {ro.vehicle.plate}</div>}
                {ro.vehicle.vin && <div>VIN: {ro.vehicle.vin}</div>}
              </div>
            </div>
          </section>

          {/* Labor lines */}
          <section className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 font-semibold text-sm">
              Labor
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr className="border-b border-slate-100">
                  <th className="px-4 py-2 font-medium">Description</th>
                  <th className="px-2 py-2 font-medium w-20">Hours</th>
                  <th className="px-2 py-2 font-medium w-24">Rate</th>
                  <th className="px-2 py-2 font-medium w-14">Tax</th>
                  <th className="px-2 py-2 font-medium w-24 text-right">Total</th>
                  <th className="w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {labor.map((item) => (
                  <tr key={item.id}>
                    <td colSpan={6} className="p-0">
                      <div className="flex items-center gap-0 w-full">
                        <form
                          action={updateLineItem.bind(null, item.id)}
                          className="flex items-center flex-1"
                          id={`li-${item.id}`}
                        >
                          <span className="px-4 py-2 flex-1">
                            <input
                              name="description"
                              defaultValue={item.description}
                              required
                              className={`${inputCls} w-full`}
                            />
                          </span>
                          <span className="px-2 py-2 w-20">
                            <input
                              name="hours"
                              type="number"
                              step="0.1"
                              defaultValue={item.hours ?? 0}
                              className={`${inputCls} w-full`}
                            />
                          </span>
                          <span className="px-2 py-2 w-24">
                            <input
                              name="rate"
                              type="number"
                              step="0.01"
                              defaultValue={item.rate ?? 0}
                              className={`${inputCls} w-full`}
                            />
                          </span>
                          <span className="px-2 py-2 w-14 text-center">
                            <input
                              name="taxable"
                              type="checkbox"
                              defaultChecked={item.taxable}
                            />
                          </span>
                          <span className="px-2 py-2 w-24 text-right font-medium">
                            {fmtMoney(lineTotal(item))}
                          </span>
                          <span className="px-1 py-2">
                            <button className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">
                              Save
                            </button>
                          </span>
                        </form>
                        <form action={deleteLineItem.bind(null, item.id)}>
                          <button
                            className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-50 mr-2"
                            title="Remove line"
                          >
                            ✕
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
                {/* Add labor row */}
                <tr className="bg-slate-50/50">
                  <td colSpan={6} className="p-0">
                    <form
                      action={addLineItem.bind(null, ro.id)}
                      className="flex items-center"
                    >
                      <input type="hidden" name="type" value="LABOR" />
                      <input type="hidden" name="taxable" value="on" />
                      <span className="px-4 py-2 flex-1">
                        <input
                          name="description"
                          placeholder="Add labor — e.g. Replace front brake pads"
                          required
                          className={`${inputCls} w-full`}
                        />
                      </span>
                      <span className="px-2 py-2 w-20">
                        <input
                          name="hours"
                          type="number"
                          step="0.1"
                          placeholder="1.0"
                          className={`${inputCls} w-full`}
                        />
                      </span>
                      <span className="px-2 py-2 w-24">
                        <input
                          name="rate"
                          type="number"
                          step="0.01"
                          placeholder={String(laborRate)}
                          className={`${inputCls} w-full`}
                        />
                      </span>
                      <span className="px-2 py-2 w-[136px] text-right">
                        <button className="rounded bg-slate-900 text-white px-3 py-1 text-xs font-medium hover:bg-slate-700">
                          + Add Labor
                        </button>
                      </span>
                    </form>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Parts lines */}
          <section className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 font-semibold text-sm">
              Parts
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr className="border-b border-slate-100">
                  <th className="px-4 py-2 font-medium">Description</th>
                  <th className="px-2 py-2 font-medium w-16">Qty</th>
                  <th className="px-2 py-2 font-medium w-24">Cost</th>
                  <th className="px-2 py-2 font-medium w-24">Price</th>
                  <th className="px-2 py-2 font-medium w-14">Tax</th>
                  <th className="px-2 py-2 font-medium w-24 text-right">Total</th>
                  <th className="w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parts.map((item) => (
                  <tr key={item.id}>
                    <td colSpan={7} className="p-0">
                      <div className="flex items-center w-full">
                        <form
                          action={updateLineItem.bind(null, item.id)}
                          className="flex items-center flex-1"
                        >
                          <span className="px-4 py-2 flex-1">
                            <input
                              name="description"
                              defaultValue={item.description}
                              required
                              className={`${inputCls} w-full`}
                            />
                          </span>
                          <span className="px-2 py-2 w-16">
                            <input
                              name="quantity"
                              type="number"
                              step="0.01"
                              defaultValue={item.quantity ?? 1}
                              className={`${inputCls} w-full`}
                            />
                          </span>
                          <span className="px-2 py-2 w-24">
                            <input
                              name="cost"
                              type="number"
                              step="0.01"
                              defaultValue={item.cost ?? ""}
                              className={`${inputCls} w-full`}
                            />
                          </span>
                          <span className="px-2 py-2 w-24">
                            <input
                              name="price"
                              type="number"
                              step="0.01"
                              defaultValue={item.price ?? 0}
                              className={`${inputCls} w-full`}
                            />
                          </span>
                          <span className="px-2 py-2 w-14 text-center">
                            <input
                              name="taxable"
                              type="checkbox"
                              defaultChecked={item.taxable}
                            />
                          </span>
                          <span className="px-2 py-2 w-24 text-right font-medium">
                            {fmtMoney(lineTotal(item))}
                          </span>
                          <span className="px-1 py-2">
                            <button className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">
                              Save
                            </button>
                          </span>
                        </form>
                        <form action={deleteLineItem.bind(null, item.id)}>
                          <button
                            className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-50 mr-2"
                            title="Remove line"
                          >
                            ✕
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
                {/* Add part row */}
                <tr className="bg-slate-50/50">
                  <td colSpan={7} className="p-0">
                    <form
                      action={addLineItem.bind(null, ro.id)}
                      className="flex items-center"
                    >
                      <input type="hidden" name="type" value="PART" />
                      <input type="hidden" name="taxable" value="on" />
                      <span className="px-4 py-2 flex-1">
                        <input
                          name="description"
                          placeholder="Add part — e.g. Brake pads (front set)"
                          required
                          className={`${inputCls} w-full`}
                        />
                      </span>
                      <span className="px-2 py-2 w-16">
                        <input
                          name="quantity"
                          type="number"
                          step="0.01"
                          placeholder="1"
                          className={`${inputCls} w-full`}
                        />
                      </span>
                      <span className="px-2 py-2 w-24">
                        <input
                          name="cost"
                          type="number"
                          step="0.01"
                          placeholder="Cost"
                          className={`${inputCls} w-full`}
                        />
                      </span>
                      <span className="px-2 py-2 w-24">
                        <input
                          name="price"
                          type="number"
                          step="0.01"
                          placeholder="Price"
                          className={`${inputCls} w-full`}
                        />
                      </span>
                      <span className="px-2 py-2 w-[136px] text-right">
                        <button className="rounded bg-slate-900 text-white px-3 py-1 text-xs font-medium hover:bg-slate-700">
                          + Add Part
                        </button>
                      </span>
                    </form>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>

        {/* Right column: totals + details */}
        <div className="grid gap-6 content-start">
          <section className="bg-white rounded-lg border border-slate-200 p-4">
            <h3 className="font-semibold mb-3">Totals</h3>
            <dl className="text-sm grid gap-1.5">
              <div className="flex justify-between">
                <dt className="text-slate-600">Labor</dt>
                <dd>{fmtMoney(totals.laborTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Parts</dt>
                <dd>{fmtMoney(totals.partsTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Shop supplies</dt>
                <dd>{fmtMoney(ro.suppliesFee)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Tax ({ro.taxRate}%)</dt>
                <dd>{fmtMoney(totals.tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 mt-1 text-base font-bold">
                <dt>Total</dt>
                <dd>{fmtMoney(totals.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-white rounded-lg border border-slate-200 p-4">
            <h3 className="font-semibold mb-3">Details</h3>
            <form
              action={updateRepairOrderDetails.bind(null, ro.id)}
              className="grid gap-3"
            >
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Customer concern</span>
                <textarea
                  name="concern"
                  rows={2}
                  defaultValue={ro.concern ?? ""}
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Internal notes</span>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={ro.notes ?? ""}
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-slate-600">Mileage in</span>
                <input
                  name="mileageIn"
                  type="number"
                  defaultValue={ro.mileageIn ?? ""}
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-sm">
                  <span className="text-slate-600">Tax rate %</span>
                  <input
                    name="taxRate"
                    type="number"
                    step="0.01"
                    defaultValue={ro.taxRate}
                    className="rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="text-slate-600">Supplies fee $</span>
                  <input
                    name="suppliesFee"
                    type="number"
                    step="0.01"
                    defaultValue={ro.suppliesFee}
                    className="rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </label>
              </div>
              <button className="rounded bg-slate-900 text-white py-2 text-sm font-medium hover:bg-slate-700">
                Save Details
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
