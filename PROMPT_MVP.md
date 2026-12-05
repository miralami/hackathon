# Prompt MVP: Fragile Delivery

> **Arsip.** MVP sudah selesai (PR #3). Desain terbaru: `RENCANA.md` bagian PIVOT dan `PROMPT_TEAM.md` Fase 2.

MVP = **satu ruangan** yang bisa dimainkan dari awal sampai menang atau gagal. Tidak lebih.
Satu orang menjalankan prompt ini di satu sesi Claude Code. Setelah MVP masuk ke `main`,
tim lanjut dengan `PROMPT_TEAM.md`.

---

```
Bangun MVP paling minimal untuk game jam "Fragile Delivery" di repo ini. Tujuannya hanya
membuktikan core loop terasa seru. Jangan tambah apa pun di luar daftar "Harus ada".

## Baca dulu
- AGENTS.md (aturan engine; ikuti batasan kerasnya).
- src/scenes/platform.ts + src/systems/platformer.ts + src/systems/tilemap.ts: platformer yang
  sudah jalan. Pakai ulang.
- GDD (opsional, untuk detail): Fragile_Delivery_Low_Spec_GDD.md

## Konsep
Kurir membawa artefak kaca ke mesin receiver. Receiver hanya menerima artefak RETAK:
damage 50-79. Di bawah 50 ditolak, 80-99 ditolak, 100 pecah = gagal. Setiap benturan
menambah damage dan membuat tampilan game makin pixelated.

## Harus ada (dan hanya ini)
1. Satu level ASCII (32x18, tile 30): lantai, satu platform rendah, satu platform tinggi,
   receiver di kanan. '#' padat, 'P' kurir, 'A' artefak, 'R' zona receiver.
2. Kurir: gerak A/D, lompat Space (pakai stepPlatformer). E = ambil/letakkan artefak.
3. Artefak: kotak dengan gravitasi dan pantul kecil. Saat dipegang menempel di depan kurir.
   Damage dari kecepatan jatuh saat menyentuh lantai/platform, cooldown 0.35 detik:
   < 250 px/s: 0 | 250-349: +15 | 350-499: +25 | >= 500: +40. Clamp 0-100.
4. Receiver: artefak di zona dan tidak dipegang selama 1 detik -> scan.
   <50 "Too intact", 50-79 "Delivery accepted" (menang), 80-99 "Too damaged".
   Damage 100 -> "Shattered" (gagal).
5. Low-spec: render dunia ke offscreen canvas, ukurannya per damage:
   <50 960x540, 50-79 480x270, >=80 320x180. drawImage ke layar dengan
   imageSmoothingEnabled = false. HUD digambar setelahnya, resolusi penuh.
   Fisika dan kontrol TIDAK berubah.
6. HUD: angka damage + bar 0-100 dengan zona 50-79 ditandai, pesan receiver, hint
   "A/D gerak · SPACE lompat · E ambil/letakkan · R ulang".
7. R = restart. Menang/gagal: teks besar di tengah + "Enter untuk ulang".
8. Menu: tombol MULAI membuka scene ini (ganti tujuan di src/scenes/menu.ts).

## Jangan dibuat dulu
Level 2-3, foam/impact plate/hazard, efek noise/offset/jitter, partikel, SFX baru,
layar judul baru, art, ending. Semua itu fase berikutnya.

## Teknis
- File: src/scenes/delivery/index.ts (scene), artifact.ts, level.ts. Masing-masing < 200 baris.
- Angka tuning di config.ts bagian baru `delivery`.
- update(dt) dt = 1/60; tidak ada logika di render. Nol dependensi baru.
- Bentuk prosedural saja (systems/draw): kurir kotak teal, artefak kotak kaca biru,
  receiver kotak besar abu-abu. Suara: pakai sfx yang sudah ada ('pickup', 'hit', 'levelup', 'hurt').

## Selesai bila
- npm run check dan npm run build bersih.
- Dimainkan lewat preview: bisa menang dengan 2-3 jatuhan; <50 dan >79 ditolak; 100 pecah;
  tampilan makin pixelated saat damage naik; HUD tetap tajam; R ulang.
- Laporkan jujur apa yang sudah dan belum teruji.

## Git
Branch baru `mvp/fragile-delivery`. Commit, push, buka PR ke main. Jangan merge sendiri.
```
