import type { RatApi } from "rat"

const store: { name: string; message: string }[] = []

export async function GET({ res }: RatApi) {
  return res(200).json({ data: store })
}

export async function POST({ json, res }: RatApi) {
  const data = await json()

  if (!data.name || !data.message) {
    return res(400).json({ error: "name and message required" })
  }

  store.push({ name: data.name, message: data.message })
  return res(201).json({ ok: true, total: store.length })
}
