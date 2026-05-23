import { Link } from "rat"
import type { PageMetadata } from "rat"
import "../css/tailwind.css"

export const metadata: PageMetadata = {
  title: "Rat — Framework Web Modern buat Manusia",
  description: "Rat adalah framework web minimalis buatan Indonesia. Ringan, cepat, dan manusiawi.",
}

export default function HomePage() {
  return (
    <main>
      <section className="px-8 pt-32 pb-24 text-center">
        <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-8">Framework web minimalis · made in indonesia</p>
        <h1 className="font-serif text-6xl md:text-7xl text-black leading-[1.1] mb-6 max-w-3xl mx-auto">
          Bikin web yang{" "}
          <span className="italic">beneran</span>{" "}
          kamu banggakan
        </h1>
        <p className="text-gray-500 text-base max-w-xl mx-auto leading-relaxed mb-10">
          Rat itu framework web minimalis yang gak ribet. React-style JSX, SSR, routing otomatis, icon system — semua udah siap, tinggal kamu pakai.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/docs/memulai" className="inline-flex items-center gap-2 bg-black text-white px-6 py-3 text-sm font-medium hover:bg-gray-800 transition-colors">
            Mulai Sekarang
          </Link>
          <Link href="/about" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-black transition-colors">
            Kenalan Dulu
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-8 pb-24">
        <div className="text-center mb-16">
          <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-4">Kenapa Rat?</p>
          <h2 className="font-serif text-3xl text-black">Gak perlu pilih-pilih fitur. Semua udah jadi satu.</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="text-center">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="text-lg">⚡</span>
            </div>
            <h3 className="font-serif text-lg text-black mb-2">Cepet beneran</h3>
            <p className="text-sm text-gray-500 leading-relaxed">Build pake Bun, output static HTML. Gak pake Virtual DOM di server, gak pake overhead yang gak perlu.</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="text-lg">📁</span>
            </div>
            <h3 className="font-serif text-lg text-black mb-2">Routing otomatis</h3>
            <p className="text-sm text-gray-500 leading-relaxed">Bikin folder, taruh <code className="text-xs bg-gray-100 px-1.5 py-0.5">page.tsx</code>, jadi halaman. Gak perlu config routing manual.</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="text-lg">🎨</span>
            </div>
            <h3 className="font-serif text-lg text-black mb-2">Ikon siap pakai</h3>
            <p className="text-sm text-gray-500 leading-relaxed">200.000+ icon dari Iconify. Online tinggal pake, offline tinggal config. Gak perlu install package icon satu-satu.</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="text-lg">🖥️</span>
            </div>
            <h3 className="font-serif text-lg text-black mb-2">SSR + CSR</h3>
            <p className="text-sm text-gray-500 leading-relaxed">Static SSR, SSR-island, sama CSR — pilih sesuai kebutuhan. Atau campur aja dalam satu halaman.</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="text-lg">🧩</span>
            </div>
            <h3 className="font-serif text-lg text-black mb-2">JSX tanpa React</h3>
            <p className="text-sm text-gray-500 leading-relaxed">Virtual DOM custom, gak perlu React. Hasil bundle kecil, loading cepet, gak perlu khawatir license.</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="text-lg">🔧</span>
            </div>
            <h3 className="font-serif text-lg text-black mb-2">Zero config</h3>
            <p className="text-sm text-gray-500 leading-relaxed">Clone, <code className="text-xs bg-gray-100 px-1.5 py-0.5">bun install</code>, <code className="text-xs bg-gray-100 px-1.5 py-0.5">bun run dev</code>. Udah jalan. Gak perlu setup webpack, vite, atau apapun.</p>
          </div>
        </div>
      </section>

      <section className="border-t border-gray-100">
        <div className="max-w-5xl mx-auto px-8 py-24 text-center">
          <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-4">Mulai dalam 30 detik</p>
          <h2 className="font-serif text-3xl text-black mb-10">Coba sendiri sekarang</h2>
          <div className="bg-gray-50 border border-gray-100 rounded-lg p-6 inline-block text-left font-mono text-sm max-w-md mx-auto">
            <p className="text-gray-400 mb-2"># buat project baru</p>
            <p className="mb-1"><span className="text-gray-400">$</span> <span className="text-black">bun create rat project-ku</span></p>
            <p className="mb-1"><span className="text-gray-400">$</span> <span className="text-black">cd project-ku</span></p>
            <p className="mb-4"><span className="text-gray-400">$</span> <span className="text-black">bun run dev</span></p>
            <p className="text-gray-400"># buka http://localhost:3000</p>
          </div>
          <p className="text-gray-400 text-sm mt-6">Gak perlu install apa-apa lagi. <span className="text-black font-medium">Beneran.</span></p>
        </div>
      </section>

      <section className="border-t border-gray-100">
        <div className="max-w-3xl mx-auto px-8 py-24 text-center">
          <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-4">Testimonial</p>
          <blockquote className="font-serif text-2xl text-black italic leading-relaxed mb-6">
            "The best tools are the ones you forget you're using."
          </blockquote>
          <p className="text-sm text-gray-400">— kata orang, entah siapa</p>
        </div>
      </section>
    </main>
  )
}
