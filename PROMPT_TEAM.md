# Prompt lanjutan tim (setelah MVP masuk ke main)

Semua orang pakai Claude, jadi pembagiannya **per area file**, bukan per keahlian.
Setiap orang: `git pull` dari `main`, buat branch sendiri, tempel prompt bagiannya ke sesi
Claude Code masing-masing. Setiap prompt menyentuh file yang berbeda supaya tidak bentrok.
Satu orang (Lead) yang merge PR.

Awali setiap prompt dengan kalimat ini:

```
Baca AGENTS.md dan PROMPT_MVP.md dulu. MVP Fragile Delivery sudah ada di src/scenes/delivery/.
Hanya ubah file yang disebut di bawah. npm run check dan npm run build harus bersih.
Uji di preview, commit, push ke branch-mu, buka PR ke main.
```

---

## 1. Lead: fisika + receiver + integrasi
File: `src/scenes/delivery/artifact.ts`, `receiver.ts`, `index.ts`
```
Rapikan fisika artefak: damage dari kecepatan sepanjang normal tumbukan (juga dinding),
batas kecepatan, reset bila keluar layar, lompat lebih lemah saat membawa, artefak mewarisi
sebagian vx kurir saat dilepas. Pecah di 100: freeze singkat lalu gagal.
Tambah event 'artifact:impact', 'artifact:state', 'receiver:result' di core/events.ts
supaya orang lain bisa memasang suara dan efek. Dukung beberapa level (load dari config).
```

## 2. Level
File: `src/scenes/delivery/level.ts`, bagian `delivery.levels` di `src/config.ts`
```
Tambah permukaan: '=' impact plate (damage +bonus kecil), '~' foam (damage x0.5),
'^' hazard (x1.5, bukan instant kill), lewat surfaceAt(map,x,y). Buat 3 level sesuai GDD
bagian 7 (Training Bay, Cushion Route, Precision Drop) dan transisi antar level.
Pastikan setiap level bisa diselesaikan, tidak ada softlock, selesai 45-90 detik.
```

## 3. Low-spec + HUD
File: `src/scenes/delivery/render.ts`, `corruption.ts`, `hud.ts`
```
Pisahkan render dari index.ts. Tambah efek per state: CHIPPED noise tepi, CRACKED warna
dibatasi + retakan layar ringan, CRITICAL channel offset + jitter kecil. Semua kosmetik,
HUD tetap tajam, tanpa flicker cepat. Tambah label state (PRISTINE..CRITICAL), partikel
serpihan dan shake per impact (dengarkan event 'artifact:impact').
```

## 4. Art
File: `art/` (sumber), `src/scenes/delivery/art.ts`
```
Buat mentahan SVG berlapis untuk: kurir (idle, jalan 2 frame, membawa), artefak 5 state
retak, receiver (idle, scan, accept, reject), tile lantai/plate/foam/hazard, latar gudang.
Gaya: gudang kurir rapi, bentuk geometris, outline tebal; palet charcoal/navy, off-white,
teal, oranye (plate), merah lembut (bahaya), artefak kaca kebiruan. Simpan di art/raw/.
Buat art.ts yang memuat gambar hasil edit tim dari art/final/ dan dipakai render.ts.
```
Setelah itu: **tim menggambar ulang / mengedit** mentahan di Inkscape sebelum dipakai (aturan lomba).

## 5. Audio + layar + rilis
File: `src/systems/audio.ts` (tambah suara saja), `src/scenes/delivery/screens.ts`, `src/scenes/menu.ts`, `index.html`
```
Tambah SFX sintetis: 'crack' (pitch turun sesuai besar impact), 'accept', 'reject',
'shatter', 'glitch' (saat state berubah). Pasang lewat event dari Lead.
Buat layar: judul "FRAGILE DELIVERY" + hook "The receiver only accepts a cracked artifact.",
intro level 2 detik, Level Clear, Fail dengan alasan spesifik, Ending setelah level 3.
Siapkan build untuk itch.io (npm run build, zip dist/).
```

---

**Urutan:** MVP dulu (1 orang). Begitu masuk `main`, kelima prompt jalan paralel.
**Sinkron:** tiap 2-3 jam merge ke `main`, semua `git pull`, cek game masih jalan.
**Freeze:** Minggu 16.00 tidak ada fitur baru. **Submit:** Minggu 18.00.
