import Link from "next/link";
import "./globals.css";

export default function GlobalNotFound() {
  return (
    <html lang="uz">
      <body className="min-h-screen bg-[#0b0d0a] text-[#ecefe6] antialiased">
        <main className="mx-auto flex min-h-screen max-w-[1200px] flex-col justify-center px-6 py-16">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#c3f53c] uppercase">
            404
          </p>
          <h1 className="mt-4 font-sans text-5xl font-bold tracking-tight sm:text-7xl">
            404 — Sahifa topilmadi
          </h1>
          <p className="mt-4 max-w-md text-base text-white/65">
            So‘ralgan sahifa mavjud emas yoki ko‘chirilgan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/uz"
              className="inline-flex min-h-12 items-center rounded-full bg-[#c3f53c] px-7 text-sm font-semibold text-[#0b0d0a] hover:opacity-90"
            >
              Bosh sahifa (UZ)
            </Link>
            <Link
              href="/ru"
              className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-7 text-sm font-semibold text-[#ecefe6] hover:border-[#c3f53c]"
            >
              Главная (RU)
            </Link>
            <Link
              href="/en"
              className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-7 text-sm font-semibold text-[#ecefe6] hover:border-[#c3f53c]"
            >
              Home (EN)
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
