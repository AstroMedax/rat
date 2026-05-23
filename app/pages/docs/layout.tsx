import { Link } from "rat";
import type { LayoutProps } from "rat";

export default function DocsLayout({ children, path }: LayoutProps) {
  return (
    <div>
      <div className="border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-8 py-3">
          <Link
            href="/docs"
            className="text-xs text-gray-400 hover:text-black transition-colors"
          >
            ← Kembali ke Dokumentasi
          </Link>
        </div>
      </div>
      {children}
    </div>
  );
}
