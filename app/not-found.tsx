import Link from "next/link";
import "./globals.css";

export default function GlobalNotFound() {
  return (
    <html lang="uz">
      <body className="min-h-screen bg-[#05080f] text-[#eaf3ff] antialiased">
        <main className="mx-auto flex min-h-screen max-w-[1200px] flex-col justify-center px-6 py-16">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#35e6ff] uppercase">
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
              className="inline-flex min-h-12 items-center rounded-full bg-[#35e6ff] px-7 text-sm font-semibold text-[#05080f] hover:opacity-90"
            >
              Bosh sahifa (UZ)
            </Link>
            <Link
              href="/ru"
              className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-7 text-sm font-semibold text-[#eaf3ff] hover:border-[#35e6ff]"
            >
              Главная (RU)
            </Link>
            <Link
              href="/en"
              className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-7 text-sm font-semibold text-[#eaf3ff] hover:border-[#35e6ff]"
            >
              Home (EN)
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
