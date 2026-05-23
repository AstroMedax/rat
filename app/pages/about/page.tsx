import { Link, useEffect, useState } from "rat"
import type { PageMetadata } from "rat"
import "../../css/tailwind.css"

export const metadata: PageMetadata = {
  title: "Tentang — Rat Framework",
  description: "Kenapa Rat ada, apa yang bikin beda, dan siapa di baliknya.",
}

export const csr = true

export default function AboutPage() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    console.log("jumlahnya ", count())
  }, [count()])

  return (
    <main className="max-w-3xl mx-auto px-8 py-20">
      <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-8">
        Tentang Rat
      </p>

      <h1 className="font-serif text-4xl text-black leading-tight mb-8">
        Framework yang lahir dari rasa ingin tau
      </h1>

      <div className="space-y-5 text-sm text-gray-500 leading-relaxed mb-16">
        <p>
          Rat dimulai dari satu pertanyaan sederhana:{" "}
          <span className="italic text-black">
            gimana caranya bikin framework web sendiri?
          </span>
        </p>
        <p>
          Bukan karena framework yang udah ada gak bagus. Tapi karena kadang
          kita butuh sesuatu yang lebih ringan, lebih minimal, lebih{" "}
          <span className="italic text-black">paham</span> sama apa yang kita
          mau. Sesuatu yang gak bikin kita berperang melawan tooling, config,
          dan boilerplate.
        </p>
        <p>
          Rat dibangun di atas Bun — runtime JavaScript yang cepet banget.
          Routing otomatis dari struktur folder. JSX tanpa React. Icon system
          tanpa ribet. Dan SSR yang... ya, SSR beneran. Bukan SPA yang
          dipaksa-paksa jadi static.
        </p>
        <p>
          Tujuan Rat cuma satu:{" "}
          <span className="text-black font-medium">
            bikin developer seneng ngoding.
          </span>{" "}
          Gak perlu mikir webpack, gak perlu setup build tool, gak perlu install
          package yang gak kepake. Tinggal tulis kode, jalanin, selesai.
        </p>
      </div>

      <div className="mb-16 pt-16 border-t border-gray-100">
        <h2 className="font-serif text-2xl text-black mb-6">
          Kenapa nama Rat?
        </h2>
        <p className="text-sm text-gray-500 leading-relaxed">
          Karena tikus itu kecil, lincah, dan bisa masuk ke mana aja. Framework
          ini juga kecil, cepet, dan bisa dipasang di project mana pun. Dan
          jujur aja, <span className="italic text-black">rat</span> lebih
          gampang diinget daripada{" "}
          <span className="italic">Hypertext Asynchronous Reactive Kernel</span>{" "}
          atau semacamnya.
        </p>
      </div>

      <div className="mb-16 pt-16 border-t border-gray-100">
        <h2 className="font-serif text-2xl text-black mb-8">Filosofi</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-5 border border-gray-100 rounded-lg">
            <h3 className="text-sm font-medium text-black mb-2">Minimalis</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Fitur dikit, tapi tiap fitur maksimal. Gak ada yang namanya
              "mungkin berguna nanti".
            </p>
          </div>
          <div className="p-5 border border-gray-100 rounded-lg">
            <h3 className="text-sm font-medium text-black mb-2">Transparan</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Source code kecil. Kamu bisa baca semuanya dalam satu sore. Gak
              ada magic yang gak bisa dijelaskan.
            </p>
          </div>
          <div className="p-5 border border-gray-100 rounded-lg">
            <h3 className="text-sm font-medium text-black mb-2">Manusiawi</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Dibuat buat manusia, bukan buat mesin. Error message yang jelas,
              API yang intuitif.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-16 border-t border-gray-100 text-center">
        <p className="text-sm text-gray-500 mb-6">Tertarik buat nyoba?</p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/docs/memulai" className="inline-flex items-center gap-2 bg-black text-white px-6 py-3 text-sm font-medium hover:bg-gray-800 transition-colors">
            Mulai Sekarang
          </Link>
          <button
            onClick={() => setCount(count() + 1)}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium border border-gray-200 text-gray-500 hover:text-black hover:border-gray-400 transition-colors"
          >
            {count()}
          </button>
        </div>
      </div>
    </main>
  )
}
