# Joel Kojo — The GOAT

Poster interaktif buatan fans Indonesia untuk merayakan gol Joel Kojo
di Piala Asia 2023 yang ikut membantu Indonesia lolos ke babak 16 besar.

## Pengembangan

```sh
npm install
npm run dev
```

Buka http://localhost:3000 untuk poster utama. Poster lawas tersedia di
http://localhost:3000/lawas atau lewat Pengaturan. Ilustrasi kolase, termasuk
turunan WebP 2×, latar, dan lettering SVG, ada di `public/poster/`.
Untuk regenerasi turunan aset, jalankan `python scripts/prepare-poster-art.py`
dengan Pillow terpasang.

Suara saat bola diklik adalah edit dari [highlight resmi AFC Asian Cup](https://www.youtube.com/watch?v=q6inMoI1SDE&t=179s).
Kata “goal” dari komentar gol penyama kedudukan melawan Oman dipanjangkan dan disambung ke kalimat yang menyebut Kojo.

Label THE GOAT membuka cuplikan video gol dari [highlight resmi AFC Asian Cup](https://www.youtube.com/watch?v=q6inMoI1SDE&t=163s),
dengan pilihan teks Bahasa Indonesia.

Jalankan `npm run lint` untuk mengecek kode dan `npm run build` untuk build produksi.

Ilustrasi ada di `public/`. `fire-motion.webp` dan `fire-still.webp` adalah
versi ringan dan statis dari `fire.gif` asli. Poster memakai versi statis
saat pengunjung menjeda animasi atau memilih reduced motion.
