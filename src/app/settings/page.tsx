import { prisma } from "@/lib/db";
import { updateSettings } from "@/lib/actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let settings = await prisma.shopSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    settings = await prisma.shopSettings.create({ data: { id: 1 } });
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold mb-4">Shop Settings</h1>
      <form
        action={updateSettings}
        className="bg-white rounded-lg border border-slate-200 p-4 grid gap-3"
      >
        <label className="grid gap-1 text-sm">
          <span className="text-slate-600">Shop name</span>
          <input
            name="shopName"
            defaultValue={settings.shopName}
            className="rounded border border-slate-300 px-2.5 py-1.5"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-slate-600">Address</span>
          <textarea
            name="address"
            rows={2}
            defaultValue={settings.address}
            className="rounded border border-slate-300 px-2.5 py-1.5"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Phone</span>
            <input
              name="phone"
              defaultValue={settings.phone}
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Email</span>
            <input
              name="email"
              type="email"
              defaultValue={settings.email}
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Labor rate $/hr</span>
            <input
              name="laborRate"
              type="number"
              step="0.01"
              defaultValue={settings.laborRate}
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Tax rate %</span>
            <input
              name="taxRate"
              type="number"
              step="0.01"
              defaultValue={settings.taxRate}
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-slate-600">Supplies fee $</span>
            <input
              name="suppliesFee"
              type="number"
              step="0.01"
              defaultValue={settings.suppliesFee}
              className="rounded border border-slate-300 px-2.5 py-1.5"
            />
          </label>
        </div>
        <p className="text-xs text-slate-500">
          Labor rate, tax rate, and supplies fee are applied as defaults to new
          repair orders. Existing ROs keep their own values.
        </p>
        <button className="rounded bg-slate-900 text-white py-2 text-sm font-medium hover:bg-slate-700">
          Save Settings
        </button>
      </form>
    </div>
  );
}
