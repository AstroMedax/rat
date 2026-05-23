import { Link } from "rat"
import type { LayoutProps } from "rat"

export default function RootLayout({ children, metadata, path }: LayoutProps) {
  const title = metadata?.title ?? "Rat App"
  const desc = metadata?.description
  const p = path ?? "/"
  return (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title}</title>
        {desc && <meta name="description" content={desc} />}
      </head>
      <body>
        <div className="min-h-screen bg-white flex flex-col">
          <nav className="sticky top-0 bg-white/90 backdrop-blur border-b border-gray-100 z-50">
            <div className="flex items-center justify-between px-8 py-4 max-w-5xl mx-auto">
              <Link href="/" className="font-bold text-lg tracking-tight">Rat</Link>
              <div className="flex items-center gap-8 text-sm">
                <Link href="/" className={`hover:text-black transition-colors ${p === "/" ? "text-black font-medium" : "text-gray-500"}`}>Beranda</Link>
                <Link href="/docs" className={`hover:text-black transition-colors ${p.startsWith("/docs") ? "text-black font-medium" : "text-gray-500"}`}>Dokumentasi</Link>
                <Link href="/about" className={`hover:text-black transition-colors ${p.startsWith("/about") ? "text-black font-medium" : "text-gray-500"}`}>Tentang</Link>
                <a href="https://github.com/anomalyco/rat" target="_blank" className="text-gray-400 hover:text-black transition-colors">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
                </a>
              </div>
            </div>
          </nav>

          <div className="flex-1">{children}</div>

          <footer className="border-t border-gray-100">
            <div className="max-w-5xl mx-auto px-8 py-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                <div>
                  <h3 className="text-sm font-medium text-black mb-3">Rat</h3>
                  <p className="text-xs text-gray-400 leading-relaxed">Framework web minimalis buatan Indonesia. Dibikin dengan rasa ingin tau dan secangkir kopi.</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-black mb-3">Navigasi</h3>
                  <div className="space-y-2 text-xs">
                    <Link href="/" className="block text-gray-400 hover:text-black transition-colors">Beranda</Link>
                    <Link href="/docs" className="block text-gray-400 hover:text-black transition-colors">Dokumentasi</Link>
                    <Link href="/about" className="block text-gray-400 hover:text-black transition-colors">Tentang</Link>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-black mb-3">Tautan</h3>
                  <div className="space-y-2 text-xs">
                    <a href="https://github.com/anomalyco/rat" target="_blank" className="block text-gray-400 hover:text-black transition-colors">GitHub</a>
                    <a href="https://bun.sh" target="_blank" className="block text-gray-400 hover:text-black transition-colors">Bun</a>
                  </div>
                </div>
              </div>
              <div className="pt-8 border-t border-gray-100 text-center text-xs text-gray-400">
                Rat Framework — dibuat dengan sepenuh hati
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  )
}
