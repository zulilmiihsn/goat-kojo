# Joel Kojo — The GOAT

Poster interaktif buatan fans Indonesia untuk merayakan gol Joel Kojo
di Piala Asia 2023 yang ikut membantu Indonesia lolos ke babak 16 besar.

## Pengembangan

Pakai Bun 1.4.2 (lockfile tunggal `bun.lock`) dan Node 24:

```sh
bun install --frozen-lockfile
bun run dev
```

Buka http://localhost:3000 untuk poster utama. Poster lawas tersedia di
http://localhost:3000/lawas atau lewat Pengaturan. Ilustrasi kolase, termasuk
turunan WebP 2×, latar, dan lettering SVG, ada di `public/poster/`.
Untuk regenerasi turunan aset, jalankan `python scripts/prepare-poster-art.py`
dengan Pillow terpasang.

Penting: jangan menjalankan `bun run build` saat `bun run dev` masih hidup.
Keduanya memakai folder `.next` yang sama dan akan saling menimpa.

## Counter penobatan

Klik penobatan di modal (poster utama) dan di mahkota poster lawas memakai
counter global yang sama melalui `GET`/`POST /api/coronations`:

- Isi `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` (atau pasangan
  `KV_REST_API_URL`/`KV_REST_API_TOKEN`) di `.env.local` — lihat
  `.env.example`. Jangan pernah memakai prefix `NEXT_PUBLIC_`.
- Di produksi, identitas klien untuk rate limit dibaca dari header
  `x-vercel-forwarded-for`. Tanpa header ingress yang valid, API membalas
  `503` (fail-closed).
- Tanpa konfigurasi Redis, API membalas `503` dan UI memakai hitungan lokal
  perangkat (`localStorage`), ditandai "dari perangkat ini".

## Pengujian

```sh
bun run test          # unit: route API + store counter (bun:test, tanpa Redis)
bun run "test:redis"  # integrasi: transaksi Lua atomik di Redis disposable
bun run "test:e2e"    # Playwright: dialog, tabs, api cursor, media (server produksi 3100)
```

Tes integrasi membutuhkan Redis di `127.0.0.1:6389` (CI menyediakannya lewat
service container `redis:7.4-alpine`). Tes tidak pernah memakai kredensial
Redis produksi.

## Deployment

Aplikasi ini butuh runtime Next.js penuh (API dinamis, redirect), bukan
static export. Deployment target adalah Vercel dengan integrasi Git:

- Framework: Next.js, root direktori repo, Node 24, instalasi Bun frozen,
  build `bun run build`.
- Isi variabel Redis pada environment Preview dan Production secara terpisah
  (database Preview tidak boleh berbagi dengan Production).
- Jalankan smoke test Preview (`/`, `/lawas`, `GET`/`POST /api/coronations`)
  sebelum mempromosikan ke Production.

GitHub Actions hanya menjalankan CI (typecheck, lint, unit, integrasi Redis,
build produksi, E2E) pada push ke `main` dan pull request.

Suara saat bola diklik adalah edit dari [highlight resmi AFC Asian Cup](https://www.youtube.com/watch?v=q6inMoI1SDE&t=179s).
Kata “goal” dari komentar gol penyama kedudukan melawan Oman dipanjangkan dan disambung ke kalimat yang menyebut Kojo.

Label THE GOAT membuka cuplikan video gol dari [highlight resmi AFC Asian Cup](https://www.youtube.com/watch?v=q6inMoI1SDE&t=163s),
dengan pilihan teks Bahasa Indonesia.

Jalankan `bun run lint` untuk mengecek kode dan `bun run build` untuk build produksi.

Ilustrasi ada di `public/`. `fire-motion.webp` dan `fire-still.webp` adalah
versi ringan dan statis dari `fire.gif` asli. Poster memakai versi statis
saat pengunjung menjeda animasi atau memilih reduced motion.
