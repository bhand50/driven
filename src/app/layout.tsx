import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Driven Shop Manager",
  description: "Shop management for Driven Auto Repair",
};

const nav = [
  { href: "/", label: "Dashboard" },
  { href: "/repair-orders", label: "Repair Orders" },
  { href: "/customers", label: "Customers" },
  { href: "/settings", label: "Settings" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <header className="bg-slate-900 text-white print:hidden">
          <div className="mx-auto max-w-7xl px-4 flex items-center gap-8 h-14 w-full">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold text-lg tracking-tight"
            >
              <span className="inline-block w-7 h-7 rounded bg-orange-500 text-center leading-7 font-black">
                D
              </span>
              Driven
            </Link>
            <nav className="flex gap-1 text-sm">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-2 rounded hover:bg-slate-700 transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 w-full flex-1 print:p-0 print:max-w-none">
          {children}
        </main>
      </body>
    </html>
  );
}
