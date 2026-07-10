"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded bg-slate-900 text-white px-4 py-1.5 text-sm font-medium hover:bg-slate-700"
    >
      Print / Save as PDF
    </button>
  );
}
