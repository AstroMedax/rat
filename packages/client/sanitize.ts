// ============================================================
// RAT FRAMEWORK - Input Sanitization
// Helpers untuk API routes: sanitasi input dari user
// ============================================================

const DANGEROUS_PROTOCOLS = /^(javascript|vbscript|data):/i

export function sanitizeUrl(url: string): string {
  if (typeof url !== "string") return url
  const trimmed = url.trim()
  if (DANGEROUS_PROTOCOLS.test(trimmed)) {
    console.warn(`[Rat] Blocked dangerous URL protocol`)
    return "#"
  }
  return url
}

export function sanitizeHtml(str: string): string {
  if (typeof str !== "string") return str
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function stripHtml(str: string): string {
  if (typeof str !== "string") return str
  return str.replace(/<[^>]*>/g, "")
}

export function sanitize(str: string): string {
  return sanitizeHtml(str)
}
