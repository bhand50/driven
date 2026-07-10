import Link from "next/link";
import { prisma } from "@/lib/db";
import { createCustomer } from "@/lib/actions";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { vehicles: true, repairOrders: { select: { id: true } } },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <section>
        <h1 className="text-2xl font-bold mb-4">Customers</h1>
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-medium">Name</th>
                <th className="px-4 py-2.5 font-medium">Phone</th>
                <th className="px-4 py-2.5 font-medium">Vehicles</th>
                <th className="px-4 py-2.5 font-medium">ROs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/customers/${c.id}`}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {c.firstName} {c.lastName}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">{c.phone ?? "—"}</td>
                  <td className="px-4 py-2.5">
                    {c.vehicles
                      .map((v) => `${v.year ?? ""} ${v.make} ${v.model}`.trim())
                      .join(", ") || "—"}
                  </td>
                  <td className="px-4 py-2.5">{c.repairOrders.length}</td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    No customers yet. Add your first customer →
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4">New Customer</h2>
        <form
          action={createCustomer}
          className="bg-white rounded-lg border border-slate-200 p-4 grid gap-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm">
              <span className="text-slate-600">First name *</span>
              <input
                name="firstName"
                required
                className="rounded border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-slate-600">Last name *</span>
              <input
                name="lastName"
                required
                className="rounded border border-slate-300 px-2.5 py-1.5"
              />
            </label>
          </div>
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Phone</span>
            <input
              name="phone"
              type="tel"
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Email</span>
            <input
              name="email"
              type="email"
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Notes</span>
            <textarea
              name="notes"
              rows={2}
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
          <button
            type="submit"
            className="rounded bg-slate-900 text-white py-2 text-sm font-medium hover:bg-slate-700"
          >
            Add Customer
          </button>
        </form>
      </section>
    </div>
  );
}
