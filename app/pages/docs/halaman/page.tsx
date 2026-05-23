import { Link } from "rat"
import type { PageMetadata } from "rat"
import "../../../css/tailwind.css"

export const metadata: PageMetadata = {
  title: "Halaman & Routing — Rat Framework",
  description: "Cara routing otomatis di Rat pake folder.",
}

export default function HalamanPage() {
  return (
    <main className="max-w-3xl mx-auto px-8 py-16">
      <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-6">Halaman & Routing</p>
      <h1 className="font-serif text-4xl text-black leading-tight mb-12">Folder adalah route</h1>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Routing Otomatis</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Di Rat, gak perlu config routing. Cukup bikin folder dan taruh <code className="text-xs bg-gray-100 px-1.5 py-0.5">page.tsx</code> di dalemnya — langsung jadi halaman.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <p className="text-black font-medium">app/pages/</p>
          <p className="pl-5">├ <span className="text-black font-medium">app.tsx</span> <span className="text-gray-400">→ /</span></p>
          <p className="pl-5">├ <span className="text-black font-medium">about/</span></p>
          <p className="pl-10">├ page.tsx <span className="text-gray-400">→ /about</span></p>
          <p className="pl-5">├ <span className="text-black font-medium">docs/</span></p>
          <p className="pl-10">├ page.tsx <span className="text-gray-400">→ /docs</span></p>
          <p className="pl-10">├ <span className="text-black font-medium">memulai/</span></p>
          <p className="pl-15">├ page.tsx <span className="text-gray-400">→ /docs/memulai</span></p>
          <p className="pl-10">├ <span className="text-black font-medium">halaman/</span></p>
          <p className="pl-15">├ page.tsx <span className="text-gray-400">→ /docs/halaman</span></p>
        </div>
        <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-800">
          <span className="font-medium">Catatan:</span> File yang mulai dengan <code className="text-xs bg-blue-100 px-1">_</code> akan diabaikan oleh router. Cocok buat file component helper.
        </div>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Dynamic Route</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Mau route yang dinamis? Pake kurung siku <code className="text-xs bg-gray-100 px-1.5 py-0.5">[param]</code> sebagai nama folder.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-6 overflow-x-auto">
          <p className="text-black font-medium">app/pages/</p>
          <p className="pl-5">├ <span className="text-black font-medium">[slug]/</span></p>
          <p className="pl-10">├ page.tsx <span className="text-gray-400">→ /:slug ( /apapun )</span></p>
          <p className="pl-5">├ <span className="text-black font-medium">[category]/</span></p>
          <p className="pl-10">├ <span className="text-black font-medium">[product]/</span></p>
          <p className="pl-15">├ page.tsx <span className="text-gray-400">→ /:category/:product</span></p>
        </div>
        <p className="text-sm text-gray-500 leading-relaxed">
          Parameter bisa diakses lewat <code className="text-xs bg-gray-100 px-1.5 py-0.5">getServerProps(ctx)</code> — <code className="text-xs bg-gray-100 px-1.5 py-0.5">ctx.params.slug</code>.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">API Routes</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          API routes juga pake file-based, bedanya di folder <code className="text-xs bg-gray-100 px-1.5 py-0.5">app/api/</code>. Nama file = endpoint, HTTP method = nama export function.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-6 overflow-x-auto">
          <p className="text-black font-medium">app/api/</p>
          <p className="pl-5">├ products.ts <span className="text-gray-400">→ /api/products</span></p>
          <p className="pl-5">├ orders.ts <span className="text-gray-400">→ /api/orders</span></p>
          <p className="pl-5">├ [id].ts <span className="text-gray-400">→ /api/:id</span></p>
        </div>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto whitespace-pre">
          {`// app/api/products.ts

export function GET(req) {
  return Response.json({ products: [...] })
}

export function POST(req) {
  // bikin produk baru
  return Response.json({ ok: true })
}`}
        </div>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Tipe Halaman</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-6">
          Rat punya 3 mode rendering. Masing-masing cocok buat kebutuhan yang berbeda.
        </p>
        <div className="space-y-4">
          <div className="p-5 border border-gray-100 rounded-lg hover:border-gray-200 transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 bg-green-400 rounded-full" />
              <h3 className="text-sm font-medium text-black">SSR Static <span className="text-gray-400 font-normal">(default)</span></h3>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">Komponen di-render pas build, jadinya HTML statis. Cepet banget, cocok buat halaman yang isinya jarang berubah (blog, docs, landing page).</p>
          </div>
          <div className="p-5 border border-gray-100 rounded-lg hover:border-gray-200 transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 bg-yellow-400 rounded-full" />
              <h3 className="text-sm font-medium text-black">SSR Island</h3>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">Export <code className="text-xs bg-gray-100 px-1.5 py-0.5">getServerProps(ctx)</code>. Di-render tiap request. Props dikirim ke client lewat <code className="text-xs bg-gray-100 px-1.5 py-0.5">window.__RAT_SERVER_PROPS__</code>. Cocok buat halaman dinamis (user profile, search results).</p>
          </div>
          <div className="p-5 border border-gray-100 rounded-lg hover:border-gray-200 transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 bg-blue-400 rounded-full" />
              <h3 className="text-sm font-medium text-black">CSR <span className="text-gray-400 font-normal">(Client-Side Rendering)</span></h3>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">Export <code className="text-xs bg-gray-100 px-1.5 py-0.5">const csr = true</code>. Pre-rendered HTML buat first-paint, lalu client JS hydrasi. Cocok buat halaman interaktif (dashboard, form complex).</p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-serif text-xl text-black mb-3">Layout System</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Rat punya sistem layout bersarang. Taruh <code className="text-xs bg-gray-100 px-1.5 py-0.5">layout.tsx</code> di folder mana aja — otomatis jadi wrapper buat semua halaman di folder itu dan subfolder-nya.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <p className="text-black font-medium">app/pages/</p>
          <p className="pl-5">├ <span className="text-black font-medium">layout.tsx</span> <span className="text-gray-400">→ root layout (HTML shell)</span></p>
          <p className="pl-5">├ app.tsx <span className="text-gray-400">→ pake root layout</span></p>
          <p className="pl-5">├ <span className="text-black font-medium">docs/</span></p>
          <p className="pl-10">├ <span className="text-black font-medium">layout.tsx</span> <span className="text-gray-400">→ docs layout (tambahan)</span></p>
          <p className="pl-10">├ page.tsx <span className="text-gray-400">→ pake root + docs layout</span></p>
        </div>
        <p className="text-sm text-gray-500 leading-relaxed mt-4">
          Layout menerima props <code className="text-xs bg-gray-100 px-1.5 py-0.5">LayoutProps</code> dari <code className="text-xs bg-gray-100 px-1.5 py-0.5">"rat"</code>: <code className="text-xs bg-gray-100 px-1.5 py-0.5">{'{ children, metadata, params, path }'}</code>.
        </p>
      </section>

      <div className="mt-16 pt-12 border-t border-gray-100 flex items-center justify-between">
        <Link href="/docs/memulai" className="text-sm text-gray-400 hover:text-black transition-colors">← Memulai</Link>
        <Link href="/docs/ikon" className="text-sm text-black font-medium hover:underline underline-offset-4 decoration-gray-300">Selanjutnya: Sistem Ikon →</Link>
      </div>
    </main>
  )
}
