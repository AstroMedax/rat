import type { RatApi } from "rat"

export async function GET({ res }: RatApi) {
  const token = crypto.randomUUID()
  return new Response(JSON.stringify({ token }), {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `csrf-token=${token}; Path=/; HttpOnly; SameSite=Strict`,
    },
  })
}
