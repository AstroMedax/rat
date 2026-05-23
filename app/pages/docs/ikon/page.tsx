import { Link } from "rat"
import type { PageMetadata } from "rat"
import { RatIcon } from "../../../icon"
import "../../../css/tailwind.css"

export const metadata: PageMetadata = {
  title: "Sistem Ikon — Rat Framework",
  description: "Pake ribuan icon dari Iconify di Rat, online atau offline.",
}

export default function IkonPage() {
  return (
    <main className="max-w-3xl mx-auto px-8 py-16">
      <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-6">Sistem Ikon</p>
      <h1 className="font-serif text-4xl text-black leading-tight mb-12">Ribuan icon, satu komponen</h1>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Pake Ikon</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Rat pake <a href="https://iconify.design" className="text-black underline underline-offset-4 decoration-gray-300 hover:decoration-black transition-colors">Iconify</a> — koleksi 200.000+ icon dari 200+ icon set. Cukup pake komponen <code className="text-xs bg-gray-100 px-1.5 py-0.5">&lt;RatIcon&gt;</code> dengan nama icon-nya.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-6 overflow-x-auto">
          <p><span className="text-blue-500">import</span> { '{ RatIcon }' } <span className="text-blue-500">from</span> <span className="text-green-600">&quot;../../icon&quot;</span></p>
          <p> </p>
          <p>{'<RatIcon name="heroicons:home" />'}</p>
          <p>{'<RatIcon name="lucide:heart" />'}</p>
          <p>{'<RatIcon name="tabler:brand-github" />'}</p>
        </div>
        <div className="flex items-center gap-4 p-5 border border-gray-100 rounded-lg">
          <RatIcon name="heroicons:home" />
          <RatIcon name="lucide:heart" />
          <RatIcon name="tabler:brand-github" />
          <RatIcon name="heroicons:cog-6-tooth" />
          <RatIcon name="heroicons:user" />
          <RatIcon name="heroicons:magnifying-glass" />
          <RatIcon name="heroicons:star" />
          <RatIcon name="heroicons:bolt" />
        </div>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Online vs Offline</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-6">
          Rat support dua mode icon. Pilih sesuai kebutuhan.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="p-6 border border-gray-100 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 bg-green-400 rounded-full" />
              <h3 className="text-sm font-medium text-black">Online <span className="text-gray-400 font-normal">(default)</span></h3>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">Ikon di-fetch on-demand dari API Iconify. Gak perlu install package tambahan. Cocok buat development atau project yang selalu online.</p>
            <div className="bg-gray-50 rounded p-3 font-mono text-xs">
              <p className="text-gray-400">// rat.config.ts</p>
              <p>icons: {'{'} offline: false {'}'}</p>
            </div>
          </div>
          <div className="p-6 border border-gray-100 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 bg-gray-300 rounded-full" />
              <h3 className="text-sm font-medium text-black">Offline</h3>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">Ikon di-preload pas build. Zero network request pas runtime. Cocok buat production, offline mode, atau performance-critical apps.</p>
            <div className="bg-gray-50 rounded p-3 font-mono text-xs">
              <p className="text-gray-400">// rat.config.ts</p>
              <p>icons: {'{'} offline: true, collections: [...] {'}'}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Konfigurasi</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Semua pengaturan icon lewat <code className="text-xs bg-gray-100 px-1.5 py-0.5">rat.config.ts</code>:
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-6 overflow-x-auto">
          <p><span className="text-blue-500">export default</span> { '{' }</p>
          <p className="pl-4">port: 3000,</p>
          <p className="pl-4">icons: {'{'}</p>
          <p className="pl-8"><span className="text-blue-500">offline</span>: <span className="text-blue-500">true</span>,</p>
          <p className="pl-8"><span className="text-blue-500">collections</span>: [<span className="text-green-600">&quot;heroicons&quot;</span>, <span className="text-green-600">&quot;lucide&quot;</span>],</p>
          <p className="pl-8"><span className="text-blue-500">fallback</span>: <span className="text-blue-500">false</span>,</p>
          <p className="pl-4">{'}'},</p>
          <p>{'}'}</p>
        </div>
        <div className="space-y-3 text-sm text-gray-500">
          <div className="flex items-start gap-3">
            <code className="text-xs bg-gray-100 px-1.5 py-0.5 mt-0.5 shrink-0">offline</code>
            <p className="text-xs text-gray-400">True = ikon di-preload pas build. False = fetch on-demand dari API.</p>
          </div>
          <div className="flex items-start gap-3">
            <code className="text-xs bg-gray-100 px-1.5 py-0.5 mt-0.5 shrink-0">collections</code>
            <p className="text-xs text-gray-400">Daftar koleksi icon yang mau di-preload (cuma berlaku kalo offline: true). Isi pake <code className="text-xs bg-gray-100 px-1">@iconify-json/{'{name}'}</code>.</p>
          </div>
          <div className="flex items-start gap-3">
            <code className="text-xs bg-gray-100 px-1.5 py-0.5 mt-0.5 shrink-0">fallback</code>
            <p className="text-xs text-gray-400">Kalo false, icon yang gak ada di collections gak akan tampil (dan console server kasih warning).</p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-serif text-xl text-black mb-3">Contoh Lengkap</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-6">
          Berbagai icon dari Heroicons yang siap dipake:
        </p>
        <div className="flex items-center gap-4 flex-wrap p-6 border border-gray-100 rounded-lg">
          <RatIcon name="heroicons:home" />
          <RatIcon name="heroicons:heart" />
          <RatIcon name="heroicons:star" />
          <RatIcon name="heroicons:cog-6-tooth" />
          <RatIcon name="heroicons:user" />
          <RatIcon name="heroicons:magnifying-glass" />
          <RatIcon name="heroicons:bolt" />
          <RatIcon name="heroicons:sun" />
          <RatIcon name="heroicons:moon" />
          <RatIcon name="heroicons:check" />
          <RatIcon name="heroicons:x-mark" />
          <RatIcon name="heroicons:plus" />
          <RatIcon name="heroicons:minus" />
          <RatIcon name="heroicons:trash" />
          <RatIcon name="heroicons:pencil" />
          <RatIcon name="heroicons:arrow-left" />
          <RatIcon name="heroicons:arrow-right" />
          <RatIcon name="heroicons:chevron-right" />
          <RatIcon name="heroicons:code-bracket" />
          <RatIcon name="heroicons:globe-alt" />
          <RatIcon name="heroicons:sparkles" />
          <RatIcon name="heroicons:question-mark-circle" />
          <RatIcon name="heroicons:bars-3" />
          <RatIcon name="heroicons:arrow-top-right-on-square" />
        </div>
      </section>

      <div className="mt-16 pt-12 border-t border-gray-100 flex items-center justify-between">
        <Link href="/docs/halaman" className="text-sm text-gray-400 hover:text-black transition-colors">← Halaman & Routing</Link>
        <Link href="/docs/deploy" className="text-sm text-black font-medium hover:underline underline-offset-4 decoration-gray-300">Selanjutnya: Deploy →</Link>
      </div>
    </main>
  )
}
