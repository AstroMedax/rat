Kelebihan Rat (teoritis):
- No hydration — CSR full replace, gak ada mismatch/reconciliation overhead
- Bundle lebih kecil — tanpa React runtime (+40KB gzip) untuk halaman sederhana
- Startup cepat — Bun lebih enteng dari Node.js
Kekurangan Rat vs Next.js:
- Tidak ada streaming SSR, Suspense, concurrent rendering
- Reconciler basic — patch() sederhana, no keyed diffing, no fragment optimization
- No ISR, no cache strategy — tiap SSR request render ulang
- No build-time optimization — Turbopack/webpack jauh lebih mature
- No image/font optimization, no Edge runtime
- No production testing — belum ada stress test, memory leak check


opencode -s ses_1b3e61498ffe7uLR5lOz73wL4D
opencode -s ses_1b3e61498ffe7uLR5lOz73wL4D


web documentasi yang tidak teralu teknis, dan dia menggunkan kata" motivasi ala ala, brand. pakek bahasa indonesia, dan untuk banner text nya wajib time new roman, dan bg putih, text hitam, desainnya harus harus elegan, dan melanjutkan yang sudah ada, bisa juga di rombak


F:\programming language\js\framework\rat>bun dev
$ bun run packages/cli/index.ts dev
⚡ Toxiopack dev
  Server:  http://localhost:3000
  ✓ about/page
  ✓ app
  ✓ docs/deploy/page
  ✓ docs/halaman/page
  ✓ docs/ikon/page
  ✓ docs/memulai/page
  ✓ docs/page

  Compile time : 900ms
  Mode: development
  Env : .env


  Get "/about" 200 html
  
  compile "docs/deploy/page" 20ms #hanya jika di edit



  oke, saya mau membuat sistem yang agak susah mungkin,saya mau membuat supaya csrf nya di hendler otomasti oleh rat, dan untuk formnya ada kode na khusus