import type { PageMetadata } from "rat"
import { useForm, useState } from "rat"
import "../../css/tailwind.css"

export const csr = true

export const metadata: PageMetadata = {
  title: "Form — Rat Framework",
  description: "Contoh form dengan CSRF protection.",
}

export default function FormPage() {
  const [form, pending, onSubmit] = useForm("/api/add")
  const [status, setStatus] = useState<{ msg: string; ok: boolean } | null>(null)

  const handleSubmit = async () => {
    const res = await onSubmit()
    if (!res) {
      setStatus({ msg: "Network error", ok: false })
      return
    }
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setStatus({ msg: "Terkirim!", ok: true })
      form.reset()
    } else {
      setStatus({ msg: data.error || "Gagal", ok: false })
    }
  }

  return (
    <main className="max-w-lg mx-auto px-8 py-20">
      <p className="text-xs text-gray-400 tracking-[0.2em] uppercase mb-8">
        Form Demo
      </p>

      <h1 className="font-serif text-4xl text-black leading-tight mb-4">
        Kirim Pesan
      </h1>
      <p className="text-sm text-gray-400 mb-10">
        Data dikirim ke{" "}
        <code className="text-black text-xs bg-gray-100 px-1.5 py-0.5">
          /api/add
        </code>{" "}
        dengan CSRF protection.
      </p>

      <div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1.5 tracking-wide">
              Nama
            </label>
            <input
              onChange={(e) => form.add("name", (e.target as HTMLInputElement).value)}
              type="text"
              className="w-full border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-black transition-colors"
              placeholder="nama kamu"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1.5 tracking-wide">
              Pesan
            </label>
            <textarea
              onChange={(e) => form.add("message", (e.target as HTMLTextAreaElement).value)}
              className="w-full border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-black transition-colors h-28 resize-none"
              placeholder="pesan kamu"
            />
          </div>
          <button
            onClick={handleSubmit}
            disabled={pending}
            className="w-full bg-black text-white text-sm py-3 font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
          >
            {pending ? "Mengirim..." : "Kirim"}
          </button>
          {status() && (
            <p
              className={`text-xs text-center ${status()!.ok ? "text-green-600" : "text-red-600"}`}
            >
              {status()!.ok ? "✓ " : "✗ "}{status()!.msg}
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
