# MathGo — Game Matematik PWA

Game latihan matematik untuk **murid sekolah rendah**. Dwibahasa (BM / English),
ada tahap kesukaran, sistem progres, mod cabaran masa, bunyi dan animasi.

- ✅ **Profil berbilang pemain** — sehingga 8 pemain, progres berasingan
- ✅ **PWA** — boleh dipasang ke skrin utama telefon / desktop
- ✅ **Offline penuh** selepas lawatan pertama (service worker)
- ✅ **localStorage** — progres, skor terbaik dan tetapan kekal tanpa server
- ✅ **Papan pendahulu** — banding pencapaian semua pemain
- ✅ **Tiada npm, tiada build step** — HTML + CSS + JS tulen

---

## Cara jalankan

PWA memerlukan `http://localhost` atau `https://` (service worker tidak berfungsi
melalui `file://`). Pilih **satu** cara di bawah — semuanya tanpa npm:

```powershell
# Python (biasanya sudah ada)
python -m http.server 8000

# atau PHP
php -S localhost:8000

# atau extension "Live Server" dalam VS Code → klik kanan index.html → Open with Live Server
```

Kemudian buka **http://localhost:8000**

> Membuka `index.html` terus (double-click) tetap boleh dimain, cuma tiada
> keupayaan offline / pemasangan.

## Cara pasang (install)

- **Chrome / Edge desktop** — klik ikon pasang di hujung bar alamat, atau
  buka **Tetapan → Pasang App** dalam game
- **Android** — menu ⋮ → "Add to Home screen"
- **iPhone / iPad** — Kongsi ↑ → "Add to Home Screen"

## Cara deploy

Muat naik seluruh folder ke mana-mana static host — GitHub Pages, Netlify Drop,
Cloudflare Pages, atau `public_html` cPanel. Semua laluan adalah **relatif**,
jadi ia berfungsi di root domain mahupun sub-folder.

---

## Struktur

```
index.html               satu halaman, 8 skrin
manifest.webmanifest     metadata PWA
sw.js                    service worker (cache app shell)
css/style.css            gaya, tema terang/gelap, animasi
js/i18n.js               kamus BM / English
js/storage.js            localStorage (kunci: mathgo.v2) + profil pemain
js/audio.js              kesan bunyi WebAudio (tiada fail .mp3)
js/questions.js          penjana soalan + pengecoh
js/game.js               enjin: skor, streak, timer, XP, buka topik
js/app.js                UI, navigasi skrin, install prompt
icons/                   ikon PWA
```

## Profil pemain

Beberapa orang boleh berkongsi satu peranti tanpa progres bercampur. Setiap pemain
ada **tahap, XP, bintang, skor terbaik dan statistik sendiri**.

| Perkara | Butiran |
|---|---|
| Cipta pemain | Menu utama → cip pemain (atas sekali) → **Tambah Pemain** |
| Nama & avatar | Maksimum 12 aksara, pilih 1 daripada 16 avatar |
| Tukar pemain | Tap cip pemain di menu utama, atau baris **Pemain** dalam Tetapan |
| Edit / padam | Skrin pilih pemain → butang ✏ pada kad pemain |
| Had | 8 pemain satu peranti |
| Papan pendahulu | Butang 🏆 di menu utama — disusun ikut tahap, kemudian XP |

**Bahasa dan bunyi mengikut setiap pemain.** Jika Ali guna English dan Siti guna BM,
antara muka bertukar automatik apabila pemain ditukar.

**Set Semula Progres** (dalam Tetapan) hanya mengosongkan progres pemain aktif —
nama dan avatarnya dikekalkan, dan pemain lain tidak tersentuh. Untuk membuang
seorang pemain sepenuhnya, guna **Padam Pemain** dalam skrin edit.

> Pemain terakhir diingati. Buka semula app dan ia terus masuk sebagai pemain itu.

### Naik taraf daripada versi lama

Jika anda pernah guna MathGo v1, progres sedia ada **dipindahkan automatik** menjadi
profil pertama bernama "Pemain 1" (termasuk tahap, XP, bintang dan skor terbaik).
Kunci lama `mathgo.v1` dipadam selepas migrasi berjaya.

---

## Cara main

| Perkara | Butiran |
|---|---|
| Topik | Tambah, Tolak, Darab, Bahagi, Campur |
| Tahap | Mudah (1–10), Sederhana (1–50), Sukar (1–100) |
| Mod Latihan | 10 soalan, tiada tekanan masa |
| Mod Cabaran Masa | 60 saat — jawab sebanyak mungkin |
| Skor | 10 mata + bonus streak (maks +10) × pengganda tahap |
| XP | 5 XP setiap jawapan betul × pengganda tahap |
| Naik tahap | Perlu `50 × tahap semasa` XP |
| Bintang | ≥60% = ★, ≥80% = ★★, 100% = ★★★ (minimum 5 soalan) |

**Topik dibuka mengikut tahap:** Darab pada Tahap 3, Bahagi pada Tahap 5,
Campur pada Tahap 7.

Jawapan salah **tidak menolak mata** — hanya reset streak. Ini sengaja, supaya
kanak-kanak tidak hilang semangat.

Papan kekunci: tekan **1–4** untuk pilih jawapan.

---

## Nota teknikal

- Guna `<script src>` biasa (bukan ES modules) supaya `index.html` boleh diuji
  terus melalui `file://`. Setiap fail mendedah satu objek di bawah `window.MathGo`.
- Timer guna `requestAnimationFrame` + `performance.now()` supaya tidak *drift*,
  dan dijeda automatik apabila tab ditukar.
- Jika `localStorage` disekat (incognito / kuki dimatikan), game tetap boleh
  dimain — data hidup dalam memori untuk sesi itu sahaja.
- Skema storan: satu kunci `mathgo.v2` mengandungi `players[]` (setiap satu dengan
  progres + `lang`/`sound` sendiri) dan `activeId`. Nilai `lang`/`sound` di aras
  atas hanyalah default sebelum sebarang profil dicipta.
- Nama pemain sentiasa ditulis melalui `textContent`, tidak pernah `innerHTML` —
  nama ialah input pengguna.
- **Selepas mengubah mana-mana fail**, naikkan versi cache dalam `sw.js`
  (`mathgo-v1` → `mathgo-v2`) supaya pengguna sedia ada dapat versi baharu.
- Set semula progres pemain aktif: **Tetapan → Set Semula Progres**.
- Untuk membuang segalanya, padam kunci `mathgo.v2` melalui DevTools → Application
  → Local Storage.
