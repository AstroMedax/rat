<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/anomalyco/rat/main/static/banner-dark.svg">
  <img src="https://raw.githubusercontent.com/anomalyco/rat/main/static/banner.svg" alt="Rat">
</picture>

Framework web minimalis buat manusia. Dibangun di atas [Bun](https://bun.sh).

```
bun create rat ./project
cd project
bun run dev
```

## Kenapa Rat?

Framework yang ada udah banyak. Tapi kebanyakan bikin kamu berperang sama tooling, config, dan boilerplate. Rat hadir buat ngasih alternatif — kecil, cepet, dan yang paling penting: **kamu bisa paham semuanya**.

## Fitur

- **Tanpa config** — routing otomatis dari struktur folder. Taro `about/page.tsx`, langsung bisa diakses `/about`.
- **JSX tanpa React** — JSX murni, gak perlu install React. `h()` function custom sendiri.
- **Server-Side Rendering** — static, island, dan CSR. Pilih sesuai kebutuhan halaman.
- **Layout system** — nested layout dengan root layout sebagai HTML shell.
- **API routes** — bikin API endpoint tinggal export `GET` / `POST` dari file `.ts`.
- **Client-Side Rendering** — export `const csr = true`, Rat handle hydration otomatis.
- **Iconify built-in** — pakai icon dari 100.000+ ikon tanpa import komponen.
- **Inline CSS** — styling pakai template strings di `<style>` tag. Simple, gak perlu CSS-in-JS library.

## Contoh

```tsx
export const csr = true

export default function Home() {
  const [count, setCount] = useState(0)

  return (
    <main>
      <h1>Halo, dunia!</h1>
      <button onClick={() => setCount(count() + 1)}>
        Diklik {count()}x
      </button>
    </main>
  )
}
```

## Struktur Project

```
project/
├── app/               # Halaman web
│   ├── about/
│   │   └── page.tsx   # → /about
│   └── app.tsx        # → / (beranda)
├── api/               # API routes
│   └── products.ts    # → /api/products
├── public/            # Static files (gambar, dll)
├── rat.config.ts      # Konfigurasi (opsional)
└── package.json
```

## Mulai Cepat

```bash
# Inisialisasi project
mkdir project && cd project
bun init -y
bun add rat
mkdir -p app

# Tulis halaman pertama
echo 'export default () => <h1>Halo Rat!</h1>' > app/app.tsx

# Jalanin
bun run dev
```

## Perintah

| Perintah | Fungsi |
|----------|--------|
| `bun run dev` | Development server + HMR |
| `bun run build` | Build production ke `.rat/` |
| `bun run start` | Jalanin production server |

## Filosofi

Rat dibuat dengan tiga prinsip:

1. **Minimalis** — fitur dikit, tiap fitur maksimal
2. **Transparan** — source code kecil, bisa dibaca semuanya
3. **Manusiawi** — API intuitif, error message jelas

## Lisensi

MIT — [anomalyco](https://github.com/anomalyco)
