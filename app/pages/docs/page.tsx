import { Link } from "rat"
import type { PageMetadata } from "rat"
import "../../css/tailwind.css"

export const metadata: PageMetadata = {
  title: "Dokumentasi — Rat Framework",
  description: "Panduan lengkap pake Rat framework.",
}

const sections = [
  {
    icon: "🚀",
    title: "Memulai",
    desc: "Bikin project baru, kenalan sama struktur folder, jalanin dev server.",
    href: "/docs/memulai",
  },
  {
    icon: "📄",
    title: "Halaman & Routing",
    desc: "Cara bikin halaman, routing otomatis dari folder, dynamic route, API routes.",
    href: "/docs/halaman",
  },
  {
    icon: "🎨",
    title: "Sistem Ikon",
    desc: "Pake ribuan icon dari Iconify. Online atau offline, dua-duanya gampang.",
    href: "/docs/ikon",
  },
  {
    icon: "🌐",
    title: "Deploy",
    desc: "Build production dan deploy ke server favoritmu. VPS, port, host.",
    href: "/docs/deploy",
  },
]

export default function DocsPage() {
  return (
    <main className="max-w-3xl mx-auto px-8 py-20">
      <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-8">Dokumentasi</p>
      <h1 className="font-serif text-4xl text-black leading-tight mb-4">
        Baca, pahami, lalu bikin
      </h1>
      <p className="text-sm text-gray-500 leading-relaxed mb-16 max-w-lg">
        Gak perlu baca semuanya. Cukup ambil yang kamu butuh, sisanya tinggal explore.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {sections.map(s => (
          <Link href={s.href} className="group block p-6 border border-gray-100 rounded-lg hover:border-gray-200 hover:shadow-sm transition-all">
            <span className="text-xl mb-3 block">{s.icon}</span>
            <h2 className="font-serif text-lg text-black mb-2 group-hover:underline underline-offset-4 decoration-gray-300">{s.title}</h2>
            <p className="text-sm text-gray-400 leading-relaxed">{s.desc}</p>
          </Link>
        ))}
      </div>

      <div className="mt-16 pt-16 border-t border-gray-100 text-center">
        <p className="text-sm text-gray-400">
          Ada yang kurang jelas? Buka aja source code Rat di{' '}
          <a href="https://github.com/anomalyco/rat" className="text-black underline underline-offset-4 decoration-gray-300 hover:decoration-black transition-colors">GitHub</a>
          {' '}— semuanya cuma beberapa ribu baris.
        </p>
      </div>
    </main>
  )
}
