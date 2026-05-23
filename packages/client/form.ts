// ============================================================
// RAT FRAMEWORK - useForm Hook
// ============================================================

import { useState } from "./reactivity"

export interface FormHandlers {
  add(name: string, value: string): void
  set(data: Record<string, string>): void
  get(name: string): string
  reset(): void
}

export function useForm(endpoint: string) {
  const [data, setData] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  const form: FormHandlers = {
    add: (name: string, value: string) => {
      setData((prev: Record<string, string>) => ({ ...prev, [name]: value }))
    },
    set: (vals: Record<string, string>) => {
      setData((prev: Record<string, string>) => ({ ...prev, ...vals }))
    },
    get: (name: string): string => {
      return data()[name] || ""
    },
    reset: () => setData({}),
  }

  const onSubmit = async (): Promise<Response | null> => {
    if (pending()) return null
    setPending(true)
    try {
      const tokenRes = await fetch("/api/csrf-token")
      const { token } = await tokenRes.json()

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data(), "csrf-token": token }),
      })
      return res
    } catch {
      return null
    } finally {
      setPending(false)
    }
  }

  return [form, pending(), onSubmit] as const
}
