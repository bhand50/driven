import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { computeTotals, fmtMoney, lineTotal } from "@/lib/totals";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";

export default async function PrintRoPage({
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
  const totals = computeTotals(ro.lineItems, ro.taxRate, ro.suppliesFee);
  const isInvoice = ["INVOICED", "PAID"].includes(ro.status);
  const labor = ro.lineItems.filter((i) => i.type === "LABOR");
  const parts = ro.lineItems.filter((i) => i.type === "PART");

  return (
    <div className="max-w-3xl mx-auto bg-white print:max-w-none">
      {/* Toolbar (hidden when printing) */}
      <div className="print:hidden flex items-center justify-between py-3 mb-4 border-b border-slate-200">
        <Link
          href={`/repair-orders/${ro.id}`}
          className="text-sm text-blue-700 hover:underline"
        >
          ← Back to RO #{ro.number}
        </Link>
        <PrintButton />
      </div>

      <div className="p-8 print:p-0">
        {/* Letterhead */}
        <div className="flex justify-between items-start border-b-4 border-slate-900 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-9 h-9 rounded bg-orange-500 text-white text-center leading-9 font-black text-xl">
                D
              </span>
              <span className="text-3xl font-black tracking-tight">
                {settings?.shopName ?? "Driven Auto Repair"}
              </span>
            </div>
            <div className="text-sm text-slate-600 mt-2 whitespace-pre-line">
              {settings?.address}
            </div>
            <div className="text-sm text-slate-600">
              {[settings?.phone, settings?.email].filter(Boolean).join(" · ")}
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold uppercase tracking-wide">
              {isInvoice ? "Invoice" : "Estimate"}
            </div>
            <div className="text-sm text-slate-600 mt-1">RO #{ro.number}</div>
            <div className="text-sm text-slate-600">
              {new Date(ro.updatedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </div>
            {ro.status === "PAID" && (
              <div className="mt-2 inline-block border-2 border-green-600 text-green-700 font-bold px-3 py-0.5 rounded uppercase text-sm">
                Paid
              </div>
            )}
          </div>
        </div>

        {/* Customer / vehicle */}
        <div className="grid grid-cols-2 gap-8 py-5 text-sm">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">
              Customer
            </div>
            <div className="font-semibold">
              {ro.customer.firstName} {ro.customer.lastName}
            </div>
            {ro.customer.phone && <div>{ro.customer.phone}</div>}
            {ro.customer.email && <div>{ro.customer.email}</div>}
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">
              Vehicle
            </div>
            <div className="font-semibold">
              {ro.vehicle.year} {ro.vehicle.make} {ro.vehicle.model}
            </div>
            {ro.vehicle.vin && <div>VIN: {ro.vehicle.vin}</div>}
            {ro.vehicle.plate && <div>Plate: {ro.vehicle.plate}</div>}
            {ro.mileageIn != null && (
              <div>Mileage: {ro.mileageIn.toLocaleString()}</div>
            )}
          </div>
        </div>

        {ro.concern && (
          <div className="text-sm pb-4">
            <span className="text-xs uppercase tracking-wide text-slate-500">
              Customer concern:{" "}
            </span>
            {ro.concern}
          </div>
        )}

        {/* Line items */}
        {labor.length > 0 && (
          <table className="w-full text-sm mb-4">
            <thead>
              <tr className="border-b-2 border-slate-300 text-left text-slate-600">
                <th className="py-1.5 font-semibold">Labor</th>
                <th className="py-1.5 font-semibold text-right w-20">Hours</th>
                <th className="py-1.5 font-semibold text-right w-24">Rate</th>
                <th className="py-1.5 font-semibold text-right w-28">Amount</th>
              </tr>
            </thead>
            <tbody>
              {labor.map((item) => (
                <tr key={item.id} className="border-b border-slate-100">
                  <td className="py-1.5">{item.description}</td>
                  <td className="py-1.5 text-right">{item.hours}</td>
                  <td className="py-1.5 text-right">{fmtMoney(item.rate ?? 0)}</td>
                  <td className="py-1.5 text-right">{fmtMoney(lineTotal(item))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {parts.length > 0 && (
          <table className="w-full text-sm mb-4">
            <thead>
              <tr className="border-b-2 border-slate-300 text-left text-slate-600">
                <th className="py-1.5 font-semibold">Parts</th>
                <th className="py-1.5 font-semibold text-right w-20">Qty</th>
                <th className="py-1.5 font-semibold text-right w-24">Price</th>
                <th className="py-1.5 font-semibold text-right w-28">Amount</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((item) => (
                <tr key={item.id} className="border-b border-slate-100">
                  <td className="py-1.5">{item.description}</td>
                  <td className="py-1.5 text-right">{item.quantity}</td>
                  <td className="py-1.5 text-right">{fmtMoney(item.price ?? 0)}</td>
                  <td className="py-1.5 text-right">{fmtMoney(lineTotal(item))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Totals */}
        <div className="flex justify-end">
          <dl className="text-sm w-64 grid gap-1">
            <div className="flex justify-between">
              <dt className="text-slate-600">Labor</dt>
              <dd>{fmtMoney(totals.laborTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Parts</dt>
              <dd>{fmtMoney(totals.partsTotal)}</dd>
            </div>
            {ro.suppliesFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-slate-600">Shop supplies</dt>
                <dd>{fmtMoney(ro.suppliesFee)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-slate-600">Tax ({ro.taxRate}%)</dt>
              <dd>{fmtMoney(totals.tax)}</dd>
            </div>
            <div className="flex justify-between border-t-2 border-slate-900 pt-1.5 mt-1 text-base font-bold">
              <dt>Total</dt>
              <dd>{fmtMoney(totals.total)}</dd>
            </div>
          </dl>
        </div>

        {!isInvoice && (
          <div className="mt-10 pt-6 border-t border-slate-300 text-sm text-slate-600">
            <p className="mb-8">
              This estimate is valid for 30 days. Final invoice may vary if
              additional work is authorized.
            </p>
            <div className="grid grid-cols-2 gap-12">
              <div className="border-t border-slate-400 pt-1">
                Customer signature
              </div>
              <div className="border-t border-slate-400 pt-1">Date</div>
            </div>
          </div>
        )}

        <div className="mt-10 text-center text-xs text-slate-400">
          Thank you for choosing {settings?.shopName ?? "Driven Auto Repair"}!
        </div>
      </div>
    </div>
  );
}
