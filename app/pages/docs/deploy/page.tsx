import { Link } from "rat"
import type { PageMetadata } from "rat"
import "../../../css/tailwind.css"

export const metadata: PageMetadata = {
  title: "Deploy — Rat Framework",
  description: "Build production dan deploy Rat ke server.",
}

export default function DeployPage() {
  return (
    <main className="max-w-3xl mx-auto px-8 py-16">
      <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-6">Deploy</p>
      <h1 className="font-serif text-4xl text-black leading-tight mb-12">Build & deploy dalam 2 perintah</h1>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Build Production</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Build production cukup satu perintah. Output-nya ada di folder <code className="text-xs bg-gray-100 px-1.5 py-0.5">.rat/</code> — siap di-deploy.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-6 overflow-x-auto">
          <p><span className="text-gray-400">$</span> bun run build</p>
        </div>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Hasilnya struktur folder kayak gini:
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <p className="font-medium text-black">.rat/</p>
          <p className="pl-5">├ index.html <span className="text-gray-400">← entry point</span></p>
          <p className="pl-5">├ client.js <span className="text-gray-400">← client runtime</span></p>
          <p className="pl-5">├ router.js <span className="text-gray-400">← route definitions</span></p>
          <p className="pl-5">├ <span className="font-medium text-black">page/</span></p>
          <p className="pl-10">├ <span className="font-medium text-black">server/</span></p>
          <p className="pl-15">├ html/ <span className="text-gray-400">← pre-rendered HTML tiap halaman</span></p>
          <p className="pl-15">├ javascript/ <span className="text-gray-400">← server bundles</span></p>
          <p className="pl-15">├ css/ <span className="text-gray-400">← extracted CSS files</span></p>
          <p className="pl-10">├ <span className="font-medium text-black">client/</span> <span className="text-gray-400">← CSR page bundles</span></p>
          <p className="pl-5">├ <span className="font-medium text-black">server/</span></p>
          <p className="pl-10">├ api/ <span className="text-gray-400">← API route bundles</span></p>
          <p className="pl-5">├ server.js <span className="text-gray-400">← standalone server</span></p>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Production Server</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Begitu build selesai, jalanin production server:
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm mb-6 overflow-x-auto">
          <p><span className="text-gray-400">$</span> bun run start</p>
        </div>
        <p className="text-sm text-gray-500 leading-relaxed">
          Server akan serve file dari <code className="text-xs bg-gray-100 px-1.5 py-0.5">.rat/</code>. Pastikan foldernya ada (hasil <code className="text-xs bg-gray-100 px-1.5 py-0.5">bun run build</code>) sebelum jalanin production server.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="font-serif text-xl text-black mb-3">Deploy ke VPS</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Rat cuma butuh Bun di server. Gak perlu Nginx, gak perlu PM2, gak perlu ribet.
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <p className="text-gray-400 mb-2"># di server</p>
          <p className="mb-1"><span className="text-gray-400">$</span> git clone https://github.com/kamu/project-mu</p>
          <p className="mb-1"><span className="text-gray-400">$</span> cd project-mu</p>
          <p className="mb-1"><span className="text-gray-400">$</span> bun install</p>
          <p className="mb-1"><span className="text-gray-400">$</span> bun run build</p>
          <p className="mb-3"><span className="text-gray-400">$</span> bun run start</p>
          <p className="text-gray-400"># jalan di background pake screen:</p>
          <p><span className="text-gray-400">$</span> screen -dmS rat bun run start</p>
        </div>
      </section>

      <section>
        <h2 className="font-serif text-xl text-black mb-3">Port & Host</h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-4">
          Atur port dan host lewat <code className="text-xs bg-gray-100 px-1.5 py-0.5">rat.config.ts</code>:
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <p><span className="text-blue-500">export default</span> { '{' }</p>
          <p className="pl-4"><span className="text-blue-500">port</span>: 8080, <span className="text-gray-400">← ganti sesuai kebutuhan</span></p>
          <p className="pl-4"><span className="text-blue-500">host</span>: <span className="text-green-600">&quot;0.0.0.0&quot;</span>, <span className="text-gray-400">← biar bisa diakses dari luar</span></p>
          <p>{'}'}</p>
        </div>
      </section>

      <div className="mt-16 pt-12 border-t border-gray-100 flex items-center justify-between">
        <Link href="/docs/ikon" className="text-sm text-gray-400 hover:text-black transition-colors">← Sistem Ikon</Link>
        <Link href="/docs" className="text-sm text-black font-medium hover:underline underline-offset-4 decoration-gray-300">Kembali ke Dokumentasi →</Link>
      </div>
    </main>
  )
}
