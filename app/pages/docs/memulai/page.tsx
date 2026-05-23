import { Link } from "rat"
import type { PageMetadata } from "rat"
import "../../../css/tailwind.css"

export const metadata: PageMetadata = {
  title: "Memulai — Rat Framework",
  description: "Bikin project pertama pake Rat framework.",
}

export default function MemulaiPage() {
  return (
    <main className="max-w-3xl mx-auto px-8 py-16">
      <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-6">Memulai</p>
      <h1 className="font-serif text-4xl text-black leading-tight mb-12">Mulai dalam 30 detik</h1>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Persyaratan</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Rat cuma butuh satu dependency: <a href="https://bun.sh" className="text-black underline underline-offset-4 decoration-gray-300 hover:decoration-black transition-colors">Bun</a> — runtime JavaScript yang cepet banget.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-8 overflow-x-auto">
          <p className="text-gray-400 mb-2"># macOS / Linux</p>
          <p className="mb-3">curl -fsSL https://bun.sh/install | bash</p>
          <p className="text-gray-400 mb-2"># Windows (PowerShell)</p>
          <p>powershell -c &quot;irm bun.sh/install.ps1 | iex&quot;</p>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Bikin Project Baru</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Begitu Bun terinstall, bikin project Rat cuma perlu 3 perintah:
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-6 overflow-x-auto">
          <p className="mb-1"><span className="text-gray-400">$</span> bun create rat project-ku</p>
          <p className="mb-1"><span className="text-gray-400">$</span> cd project-ku</p>
          <p className="mb-1"><span className="text-gray-400">$</span> bun install</p>
          <p><span className="text-gray-400">$</span> bun run dev</p>
        </div>
        <p className="text-sm text-gray-500 leading-relaxed">
          Buka <span className="text-black font-medium">http://localhost:3000</span> — halaman udah muncul.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Struktur Folder</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Project Rat punya struktur yang simpel:
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <p className="text-black font-medium">project-ku/</p>
          <p className="pl-5">├ <span className="text-black font-medium">app/</span></p>
          <p className="pl-10">├ pages/ <span className="text-gray-400">← halaman web kamu</span></p>
          <p className="pl-10">├ api/ <span className="text-gray-400">← API routes</span></p>
          <p className="pl-10">├ css/ <span className="text-gray-400">← file CSS global</span></p>
          <p className="pl-5">├ public/ <span className="text-gray-400">← file static (gambar, dll)</span></p>
          <p className="pl-5">├ <span className="text-black font-medium">rat.config.ts</span> <span className="text-gray-400">← konfigurasi project</span></p>
          <p className="pl-5">├ package.json</p>
          <p className="pl-5">├ tsconfig.json</p>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Perintah Penting</h2>
        <div className="space-y-3">
          <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 text-sm">
            <p><span className="font-mono text-gray-800 font-medium">bun run dev</span></p>
            <p className="text-gray-400 text-xs mt-1">Jalanin dev server dengan file watching. Setiap perubahan langsung ke-rebuild.</p>
          </div>
          <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 text-sm">
            <p><span className="font-mono text-gray-800 font-medium">bun run build</span></p>
            <p className="text-gray-400 text-xs mt-1">Build production. Output di folder <code className="text-xs bg-gray-100 px-1">.rat/</code>.</p>
          </div>
          <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 text-sm">
            <p><span className="font-mono text-gray-800 font-medium">bun run start</span></p>
            <p className="text-gray-400 text-xs mt-1">Jalanin production server dari folder <code className="text-xs bg-gray-100 px-1">.rat/</code>.</p>
          </div>
        </div>
      </section>

      <div className="mt-16 pt-12 border-t border-gray-100 flex items-center justify-between">
        <Link href="/docs" className="text-sm text-gray-400 hover:text-black transition-colors">← Dokumentasi</Link>
        <Link href="/docs/halaman" className="text-sm text-black font-medium hover:underline underline-offset-4 decoration-gray-300">Selanjutnya: Halaman & Routing →</Link>
      </div>
    </main>
  )
}
