> **Catatan (Minggu 6 Des 00.00):** desain inti diubah (relik di tas + kepingan + soket). Bagian 3-7 di bawah sudah usang. Acuan terbaru: `RENCANA.md` bagian PIVOT.

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

_GAME JAM 2026  /  CONCEPT DOCUMENT_ 

# **FRAGILE DELIVERY** 

### **BREAK IT TO MAKE IT THROUGH.** 

#### **HIGH CONCEPT** 

A physics platformer about delivering a glass artifact that must arrive cracked—but not shattered. Every impact damages the artifact and visibly degrades the game world itself. 

|**PRISTINE**|**CHIPPED**|**CRACKED**|**CRITICAL**|**SHATTERED**|
|---|---|---|---|---|
|Normal world|Small visual flaws|Low-spec world<br>DELIVERY WINDOW|Heavy corruption<br>REJECTED|Artifact breaks<br>RESTART|



Genre: 2D physics platformer / puzzle Format: Single-player browser game, Canvas 2D Target session: 5–8 minutes Production target: 48-hour game jam 

Document status: Proposed design; values require playtesting 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     1 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

## **Isi Dokumen** 

- 1. Ringkasan konsep 

- 2. Pilar desain dan pengalaman pemain 

- 3. Core gameplay dan game loop 

- 4. Sistem artefak dan kerusakan 

- 5. Sistem Low-Spec / visual corruption 

- 6. Kontrol, interaksi, dan aturan fisika 

- 7. Struktur level dan progresi 

- 8. UI, visual, audio, dan feedback 

- 9. Implementasi teknis 

- 10. Scope 48 jam dan pembagian kerja 

- 11. Risiko desain dan mitigasi 

- 12. Kriteria selesai dan checklist playtest 

#### **KEPUTUSAN DESAIN TERPENTING** 

Kerusakan visual adalah konsekuensi dan indikator kondisi artefak, bukan perubahan aturan collision. Jangan membuat game benar-benar berjalan pada FPS rendah. Simulasi tetap stabil; yang menurun adalah kualitas presentasinya. 

## **1. Ringkasan Konsep** 

### **Logline** 

Seorang kurir harus mengantar artefak kaca ke mesin penerima. Mesin tersebut hanya bisa mengaktifkan artefak yang retak: artefak utuh terlalu stabil untuk dibaca, sedangkan artefak yang hancur sudah tidak bisa dikenali. Pemain harus menciptakan kerusakan secukupnya melalui jatuhan, benturan, dan lemparan, lalu membawa paket melewati rute tanpa merusaknya terlalu jauh. 

### **Identitas permainan** 

|**Elemen**|**Deskripsi**|
|---|---|
|Genre|2D platformer dengan puzzle fisika ringan dan pengelolaan risiko|
|Sudut pandang|Side view; level satu layar atau kamera mengikuti sedikit|
|Pemain|Satu kurir dan satu artefak yang harus dikirim|
|Tujuan|Letakkan artefak di area penerima saat damage berada pada rentang<br>50–79|
|Kegagalan|Artefak terlalu rusak, hancur, atau tidak dapat dijangkau|
|Hook utama|Kerusakan benda yang dibawa ikut merusak tampilan game secara<br>bertahap|
|Tone|Absurd, playful, sedikit satir; bukan horor atau simulasi realistis|



### **Mengapa artefak harus retak?** 

Mesin penerima membutuhkan pola resonansi dari retakan untuk membaca artefak. Artefak yang utuh tidak menghasilkan sinyal, tetapi artefak yang pecah menjadi serpihan kehilangan bentuk dan identitasnya. Penjelasan ini cukup disampaikan lewat satu kalimat pada layar awal atau dialog singkat; cerita tidak perlu menjadi fokus produksi. 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     2 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

## **2. Pilar Desain dan Pengalaman Pemain** 

|**Pilar**|**Prinsip**|**Wujud di gameplay**|
|---|---|---|
|1. Damage is progress|Pemain harus menyebabkan kerusakan<br>untuk maju.|Artefak utuh tidak diterima; retakan<br>membuka peluang menang.|
|2. Stop at the sweet spot|Lebih banyak kerusakan tidak selalu lebih<br>baik.|Ada rentang damage yang diterima dan batas<br>over-damage.|
|3. The game breaks with the cargo|Kondisi artefak terlihat pada kualitas dunia.|Retakan bertambah, warna bergeser,<br>resolusi turun, audio terdistorsi.|
|4. Fail fast, retry fast|Kesalahan harus mudah dipahami dan<br>murah untuk diulang.|Restart level instan; level pendek; feedback<br>jelas.|



### **Emosi yang ingin dibangun** 

1.  Awalnya pemain bertindak seperti kurir biasa: menjaga paket dan menghindari benturan. 

2.  Pemain sadar bahwa paket justru harus dibenturkan. Kebiasaan awal dibalik. 

3.  Saat kerusakan masuk rentang yang tepat, pemain merasa berhasil mengendalikan risiko. 

4.  Ketika visual ikut rusak, pemain merasakan konsekuensi dari keputusan mereka, bukan hanya melihat angka damage naik. 

#### **DESAIN GUARDRAIL** 

Pemain boleh merasa dunia semakin jelek, tetapi tidak boleh merasa kontrolnya rusak karena bug. Jangan mengacak input, menghapus platform penting, menyembunyikan bahaya, atau menurunkan simulation FPS sebagai hukuman. 

## **3. Core Gameplay dan Game Loop** 

### **Tujuan setiap level** 

Antarkan artefak ke receiver dengan damage 50–79. Artefak harus berada di dalam area receiver dan tidak sedang dipegang pemain selama sekitar 1 detik agar proses pemindaian berjalan. Receiver memberikan hasil yang spesifik sesuai kondisi artefak. 

|**Kondisi saat scan**|**Respons receiver**|**Hasil**|
|---|---|---|
|Damage 0–49|“Too intact. No resonance detected.”|Tolak; pemain perlu membuat retakan<br>tambahan.|
|Damage 50–79|“Resonance stable. Delivery accepted.”|Level selesai.|
|Damage 80–99|“Structural integrity too low.”|Tolak; artefak masih ada, tetapi terlalu rusak.|
|Damage 100|Artefak pecah menjadi serpihan.|Gagal; restart level.|



### **Core loop** 

|**Tahap**|**Aksi pemain**|**Pertanyaan yang dipikirkan pemain**|
|---|---|---|
|1. Observe|Lihat jalur, ketinggian, permukaan, dan<br>receiver.|Di mana titik benturan yang aman?|
|2. Manipulate|Ambil, bawa, jatuhkan, atau lempar artefak.|Berapa besar impact yang dibutuhkan?|



FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     3 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

|**Tahap**|**Aksi pemain**|**Pertanyaan yang dipikirkan pemain**|
|---|---|---|
|3. Read feedback|Pantau retakan, meter damage, dan<br>perubahan visual.|Apakah sudah masuk rentang target?|
|4. Transport|Bawa artefak melewati rute platforming.|Bagaimana menghindari benturan<br>tambahan?|
|5. Deliver|Letakkan artefak di receiver dan tunggu scan.|Apakah kondisinya tepat?|



### **Struktur sesi** 

Satu sesi idealnya terdiri dari 3 level utama dan berlangsung sekitar 5–8 menit. Setiap level memperkenalkan satu tantangan baru, bukan menambah banyak sistem baru. Pemain sebaiknya langsung bermain setelah layar judul; instruksi kontrol muncul di dalam level pertama. 

## **4. Sistem Artefak dan Kerusakan** 

### **Damage model** 

Gunakan nilai damage 0–100. Nilai dimulai dari 0 dan hanya meningkat. Tidak ada repair selama level karena inti temanya adalah pengorbanan permanen. Angka dan rentang di bawah adalah nilai awal untuk prototipe, bukan angka final. 

|**Damage**|**State**|**Kondisi artefak**|**Status delivery**|
|---|---|---|---|
|0–24|PRISTINE|Bentuk utuh; belum ada retakan<br>yang jelas.|Belum bisa diterima.|
|25–49|CHIPPED|Retak kecil atau serpihan di<br>sudut.|Masih terlalu utuh.|
|50–79|CRACKED|Retakan utama terlihat; benda<br>masih utuh sebagai satu objek.|VALID — target pemain.|
|80–99|CRITICAL|Retakan menyebar; artefak<br>hampir pecah.|Terlalu rusak.|
|100|SHATTERED|Objek pecah menjadi serpihan.|Gagal; restart level.|



### **Cara damage bertambah** 

Damage dihitung dari kecepatan benturan artefak pada arah normal permukaan, bukan dari kecepatan total. Ini membuat jatuh vertikal ke lantai lebih relevan daripada sekadar meluncur di lantai. 

|**Kecepatan impact awal**|**Damage tambahan**|**Feedback**|
|---|---|---|
|Di bawah 250 px/s|0|Bunyi tumpul ringan; tidak ada retakan baru.|
|250–349 px/s|+15|Bunyi “tik”; retakan kecil.|
|350–499 px/s|+25|Bunyi kaca retak; garis retakan baru.|
|500 px/s atau lebih|+40|Impact keras; retakan besar dan screen<br>shake singkat.|



_Tambahkan cooldown impact sekitar 0,3–0,4 detik agar satu benturan yang sama tidak dihitung berkali-kali saat artefak memantul. Terapkan batas maksimum 100. Uji angka ini dengan beberapa ketinggian jatuh dan sesuaikan sampai pemain bisa mencapai target dengan 2–3 benturan yang disengaja._ 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     4 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

### **Material dan permukaan** 

|**Permukaan**|**Efek**|**Kegunaan level**|
|---|---|---|
|Lantai biasa|Damage mengikuti kecepatan impact.|Permukaan dasar.|
|Impact plate / pelat baja|Impact menghasilkan damage lebih<br>konsisten; bisa diberi bonus kecil.|Tempat pemain sengaja membuat retakan.|
|Bantalan / foam|Mengurangi damage impact, misalnya<br>menjadi 50%.|Zona aman untuk mengangkut artefak<br>setelah retak.|
|Dinding keras|Dapat merusak artefak jika dilempar dengan<br>kecepatan cukup.|Alternatif untuk membuat damage.|
|Hazard merah|Benturan berisiko memberi damage tinggi.<br>Hindari instant-kill di level awal.|Menambah ketegangan di level lanjutan.|



### **Aturan receiver** 

- Receiver hanya memindai artefak ketika benda berada di dalam zona dan tidak sedang dipegang pemain. 

- Scan membutuhkan waktu singkat, misalnya 1 detik, agar kondisi artefak bisa berubah sebelum diterima. 

- Respons harus spesifik: terlalu utuh, kondisi tepat, atau terlalu rusak. Jangan hanya menampilkan “failed”. 

- Artefak yang sudah masuk rentang target tetap valid selama tidak menerima benturan baru. Pemain tetap harus mengangkutnya dengan hati-hati. 

## **5. Sistem Low-Spec / Visual Corruption** 

### **Tujuan sistem** 

Setiap tingkat kerusakan artefak mengubah kualitas presentasi game. Efeknya harus langsung terbaca dan berkembang seiring damage, sehingga pemain merasa dunia ikut menanggung akibat dari tindakan mereka. Efek Low-Spec bukan simulasi kerusakan komputer yang sesungguhnya: game tetap berjalan stabil. 

|**State artefak**|**Perubahan tampilan**|**Audio / feedback**|**Batas keterbacaan**|
|---|---|---|---|
|PRISTINE|Resolusi penuh; warna normal;<br>garis bersih.|Audio jernih.|Baseline.|
|CHIPPED|Retakan muncul pada artefak;<br>sedikit chromatic shift/noise di tepi<br>layar.|Satu klik kaca dan sedikit static.|Tidak boleh menutup objek<br>penting.|
|CRACKED|Render internal turun, misalnya<br>480×270 lalu diperbesar dengan<br>nearest-neighbor; warna sedikit<br>terbatas; retakan layar ringan.|Audio sedikit low-pass/bitcrush;<br>bunyi crack lebih berat.|Platform, artefak, receiver, dan<br>damage meter harus tetap jelas.|
|CRITICAL|Render lebih rendah, misalnya<br>320×180; offset warna dan jitter<br>dekoratif singkat.|Static lebih kuat; suara lebih<br>teredam.|Jangan gunakan flicker cepat atau<br>mengganggu input.|
|SHATTERED|Freeze singkat, efek serpihan,<br>kemudian layar gagal/restart.|Suara kaca pecah.|Efek hanya pada transisi gagal.|



### **Teknik visual yang disarankan** 

1.  Gambar seluruh scene ke offscreen canvas beresolusi rendah berdasarkan state damage. 

2.  Tampilkan offscreen canvas ke layar utama dengan image smoothing dimatikan agar pixelation terlihat jelas. 

3.  Tambahkan efek tambahan secara bertahap: overlay noise, offset channel warna, vignette, dan sedikit jitter. 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     5 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

4.  Gambar HUD penting di atas hasil render dengan resolusi normal agar angka damage dan instruksi tetap terbaca. 

### **Prinsip keadilan** 

|**Lakukan**|**Hindari**|
|---|---|
|Turunkan resolusi render, bukan resolusi simulasi.|Benar-benar membatasi game ke 4 FPS.|
|Pertahankan collision box dan posisi objek.|Membuat hitbox berubah mengikuti pixelation.|
|Gunakan jitter kosmetik yang kecil dan singkat.|Menggeser seluruh level sampai pemain salah membaca posisi.|
|Jaga kontras hazard dan receiver.|Menghilangkan warna pembeda yang dibutuhkan untuk membaca<br>bahaya.|
|Pertahankan HUD utama tetap tajam.|Membuat angka damage atau tombol kontrol sulit dibaca.|



#### **ATURAN EMAS** 

Yang rusak adalah kualitas dunia yang dirender, bukan aturan dunia. Jika pemain gagal, penyebabnya harus keputusan dan timing mereka—bukan visual yang membuat informasi penting tidak terbaca. 

## **6. Kontrol, Interaksi, dan Aturan Fisika** 

### **Kontrol keyboard** 

|**Input**|**Aksi**|**Catatan**|
|---|---|---|
|A / D atau ← / →|Bergerak kiri / kanan.|Percepatan dan deselerasi dibuat responsif.|
|Space|Melompat.|Tetap tersedia saat membawa artefak, tetapi<br>bisa sedikit lebih lambat.|
|E|Ambil atau letakkan artefak.|Hanya aktif dalam jarak interaksi.|
|R|Restart level.|Restart cepat; tampilkan sebagai hint.|
|Esc|Pause / resume.|Opsional jika waktu produksi terbatas.|



_Untuk prototipe pertama, jangan menambahkan sistem lempar dengan banyak tombol. Cukup buat pemain bisa mengambil dan menjatuhkan artefak. Jika gameplay terasa kurang ekspresif setelah vertical slice, baru tambahkan lemparan terarah sebagai fitur tambahan._ 

### **Perilaku membawa artefak** 

- Saat dibawa, artefak mengikuti titik pegangan di depan/atas pemain dengan jarak tetap. 

- Artefak yang dibawa tidak menerima damage dari animasi berjalan biasa. 

- Saat dilepas, artefak menjadi objek fisika dan jatuh dengan gravitasi normal. 

- Jika pemain bergerak saat melepas, artefak boleh menerima sebagian momentum horizontal pemain; batasi agar hasilnya mudah diprediksi. 

- Pemain dapat mengambil kembali artefak selama masih berada dalam jarak interaksi dan belum hancur. 

### **Aturan fisika sederhana** 

- Gunakan gravity, velocity X/Y, collision dengan platform, dan friction secukupnya. 

- Artefak sebaiknya berbentuk satu kotak atau bentuk sederhana; jangan membuat simulasi serpihan kompleks sebelum fitur inti selesai. 

- Hitung impact dari kecepatan relatif sepanjang normal collision. Abaikan gesekan kecil di permukaan. 

- Gunakan batas kecepatan maksimum untuk menghindari artefak melesat keluar layar. 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     6 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

- Setiap level harus punya cara mengambil kembali artefak atau restart; hindari softlock. 

## **7. Struktur Level dan Progresi** 

Rekomendasi produksi adalah 3 level yang selesai dan teruji. Satu level tambahan hanya dibuat jika tiga level utama sudah stabil. Setiap level harus mengajarkan satu gagasan baru dan menjaga waktu retry tetap singkat. 

|**Level**|**Layout dan tantangan**|**Pelajaran pemain**|**Kondisi target**|
|---|---|---|---|
|1. Training Bay|Ruangan sederhana, artefak di<br>lantai, satu platform rendah, satu<br>impact plate, receiver dekat.|Ambil, jatuhkan, baca damage<br>meter, dan pahami bahwa retak<br>adalah progres.|Mencapai 50–79 lewat 2–3 impact<br>ringan/sedang.|
|2. Cushion Route|Jalur bertingkat dengan lantai keras<br>dan bantalan. Receiver berada di<br>ujung platform.|Membuat retakan tanpa<br>menambah damage saat<br>perjalanan.|Damage dibuat di awal, lalu dibawa<br>melalui jalur bantalan.|
|3. Precision Drop|Ada celah, dinding keras, satu<br>impact plate, dan ruang receiver<br>yang sempit.|Mengatur sudut, ketinggian, dan<br>lokasi benturan; tidak boleh over-<br>damage.|Mencapai target dari satu impact<br>kuat atau kombinasi dua impact.|
|4. Final Dispatch (stretch)|Rute pendek dengan beberapa<br>permukaan berbeda dan receiver di<br>area akhir.|Menggabungkan semua hal yang<br>telah dipelajari.|Satu pengiriman bersih tanpa<br>tutorial tambahan.|



### **Prinsip layout** 

- Receiver harus terlihat sejak awal level agar tujuan pemain jelas. 

- Impact plate harus memiliki bentuk/ikon visual yang membedakannya dari lantai biasa. 

- Bantalan harus mudah dikenali sebagai permukaan yang melindungi artefak. 

- Sediakan ruang untuk mengambil artefak kembali setelah jatuh. 

- Jangan gabungkan puzzle damage yang rumit dengan platforming presisi pada level pertama. 

- Satu level sebaiknya bisa diselesaikan dalam 45–90 detik setelah pemain memahami mekaniknya. 

### **Flow layar** 

|**Layar**|**Isi**|**Durasi / perilaku**|
|---|---|---|
|Title|Judul, satu kalimat hook, Play.|Langsung ke gameplay.|
|Level intro|Nama level dan satu instruksi kontekstual.|Maksimum 2–3 detik; bisa dilewati.|
|Gameplay|Player, artefak, receiver, damage meter, hint<br>kontrol.|Fokus utama.|
|Level clear|Scan sukses, “Delivery accepted”, tombol<br>Next.|Singkat dan memuaskan.|
|Retry|Alasan gagal dan tombol Retry.|Satu input untuk mengulang.|
|Ending|Rekap pengiriman / punchline singkat.|Opsional jika waktu cukup.|



FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     7 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

## **8. UI, Visual, Audio, dan Feedback** 

### **UI wajib** 

|**Elemen**|**Informasi**|**Prioritas**|
|---|---|---|
|Damage meter|Angka 0–100 dan rentang target 50–79 yang<br>terlihat jelas.|Wajib|
|State label|PRISTINE / CHIPPED / CRACKED / CRITICAL.|Wajib|
|Receiver status|Too intact / Accepted / Too damaged.|Wajib|
|Control hint|Move, Jump, Pick/Drop, Restart.|Wajib pada level pertama|
|Level progress|Level 1/3, 2/3, 3/3.|Disarankan|
|Pause menu|Resume dan restart.|Opsional|



### **Arah visual** 

Gunakan gaya “warehouse pengiriman yang rapi tetapi mulai korup”. Lingkungan dasar dibuat bersih dan kontras; artefak menjadi objek paling menarik secara visual. Saat damage bertambah, efek Low-Spec terasa makin kuat tanpa menghilangkan siluet objek. 

|**Komponen**|**Arahan artistik**|
|---|---|
|Artefak|Kristal/kaca geometris dengan highlight, outline, dan retakan yang<br>bertambah per state.|
|Kurir|Karakter kecil dengan siluet sederhana; animasi jalan, lompat,<br>mengambil, dan terkejut.|
|Lingkungan|Lantai, rak, conveyor, impact plate, foam pad, receiver scanner;<br>bentuk geometris tegas.|
|Receiver|Pintu atau mesin dengan frame besar, indikator status, dan efek<br>scan.|
|Corruption|Pixelation, channel offset, noise, garis scan, dan sedikit flicker yang<br>terkontrol.|



_Palet awal: charcoal/navy untuk struktur, off-white untuk area bersih, teal/mint untuk elemen aman, orange untuk impact plate, dan merah lembut untuk kondisi kritis. Jangan mengandalkan warna saja; gunakan ikon, pola, dan label._ 

### **Audio** 

|**Event**|**Audio yang disarankan**|**Tujuan**|
|---|---|---|
|Pickup / drop|Click ringan atau bunyi mekanis.|Konfirmasi interaksi.|
|Impact kecil|Tap kaca pendek.|Membuat benturan terasa.|
|Impact sedang/besar|Crack dengan pitch dan intensitas berbeda.|Menunjukkan kenaikan damage.|
|State berubah|Glitch chirp / static pendek.|Menghubungkan kerusakan benda dan<br>dunia.|
|Receiver reject|Dua nada turun atau bunyi printer gagal.|Feedback jelas tanpa teks saja.|
|Receiver accept|Chime bersih dan satisfying.|Hadiah untuk mencapai sweet spot.|



FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     8 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

|**Event**|**Audio yang disarankan**|**Tujuan**|
|---|---|---|
|Shatter|Pecahan kaca singkat.|Menandai kegagalan.|



_Audio bisa dibuat lewat Web Audio API agar tidak perlu mencari banyak file eksternal. Pastikan volume efek tidak mengejutkan dan tersedia tombol mute._ 

## **9. Implementasi Teknis** 

### **Stack dan batas implementasi** 

Target implementasi: TypeScript + HTML Canvas 2D, single-player, browser. Gunakan starter project yang sudah tersedia. Prioritaskan satu loop gameplay yang solid sebelum menambah dependency, sistem fisika berat, atau efek visual yang mahal. 

### **Pemisahan sistem** 

|**Modul**|**Tanggung jawab**|**Catatan implementasi**|
|---|---|---|
|GameState|Title, Playing, LevelClear, Failed, Paused.|Semua transisi layar terpusat.|
|InputManager|Membaca keyboard dan state tombol.|Pisahkan input dari update fisika.|
|Player|Movement, jump, carry/drop, interaction range.|Tidak mengelola damage artefak.|
|Artifact|Position, velocity, collision, damage, state.|Satu sumber kebenaran untuk damage.|
|Physics / Collision|Gravity, platform collision, impact speed.|Cukup untuk kebutuhan level; jangan overbuild.|
|Level|Spawn, platforms, surfaces, receiver, bounds.|Level disimpan sebagai data/config.|
|Receiver|Mengecek posisi dan state artefak.|Menangani scan dan response text.|
|Renderer|Menggambar scene sesuai render quality state.|Gunakan offscreen canvas.|
|AudioManager|SFX, low-pass/bitcrush, mute.|Efek audio mengikuti state damage.|



### **Alur teknis damage** 

1.  Saat collision terjadi, ambil relative velocity artefak terhadap permukaan. 

2.  Proyeksikan ke normal collision untuk mendapat impact speed. 

3.  Jika impact speed melewati ambang dan cooldown selesai, hitung damage tambahan. 

4.  Clamp damage ke 0–100, lalu tentukan state artefak dari threshold. 

5.  Kirim perubahan state ke renderer dan audio manager. 

6.  Update receiver eligibility berdasarkan nilai damage saat proses scan. 

### **Pseudocode aturan state** 

function getArtifactState(damage: number) { if (damage >= 100) return "SHATTERED"; if (damage >= 80)  return "CRITICAL"; if (damage >= 50)  return "CRACKED"; if (damage >= 25)  return "CHIPPED"; return "PRISTINE"; 

} 

function canDeliver(damage: number) { 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     9 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

return damage >= 50 && damage <= 79; } 

### **Render quality** 

Simpan beberapa preset ukuran internal, misalnya 960×540, 640×360, 480×270, dan 320×180. Pilih preset berdasarkan state damage. Render ke offscreen canvas dengan ukuran tersebut, lalu scale ke canvas utama dengan imageSmoothingEnabled = false. Simulasi fisika tetap menggunakan delta time tetap atau fixed timestep agar tidak berubah ketika resolusi render berubah. 

### **Struktur folder yang disarankan** 

src/ core/       game.ts, gameState.ts, input.ts entities/   player.ts, artifact.ts, receiver.ts physics/    collision.ts, movement.ts levels/     levelData.ts, level1.ts, level2.ts, level3.ts render/     renderer.ts, corruption.ts, effects.ts audio/      audioManager.ts ui/         hud.ts, screens.ts main.ts 

## **10. Scope 48 Jam dan Pembagian Kerja** 

### **Prioritas fitur** 

|**Prioritas**|**Fitur**|**Keputusan**|
|---|---|---|
|MUST|Gerak, lompat, pickup/drop artefak.|Tanpa ini game tidak berjalan.|
|MUST|Collision dan damage dari impact.|Inti gameplay.|
|MUST|Lima state artefak dan rentang delivery 50–79.|Aturan Lose to Win harus jelas.|
|MUST|Visual degradation minimal 3 tingkat.|Hook Low-Spec harus terlihat.|
|MUST|Receiver, win/fail, restart cepat.|Membuat loop lengkap.|
|SHOULD|Tiga level dengan layout berbeda.|Target konten utama.|
|SHOULD|SFX pickup, impact, crack, reject, accept.|Polish dengan biaya rendah.|
|SHOULD|Animasi retakan dan screen feedback.|Memperkuat feedback.|
|COULD|Audio bitcrush/low-pass dinamis.|Tambahkan setelah gameplay stabil.|
|COULD|Lemparan terarah, skor, timer, level tambahan.|Potong pertama jika waktu mepet.|
|WON’T|Multiplayer, inventory, cerita panjang, physics<br>realistis.|Di luar scope jam.|



### **Rencana produksi 48 jam** 

|**Blok waktu**|**Target hasil**|**Tes wajib**|
|---|---|---|
|Jam 0–4|Project berjalan, satu scene, player bergerak<br>dan melompat.|Input dan collision dasar stabil.|
|Jam 4–10|Artefak bisa diambil, dibawa, dilepas, dan jatuh.|Pemain bisa mengambil kembali artefak.|



FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     10 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

|**Blok waktu**|**Target hasil**|**Tes wajib**|
|---|---|---|
|Jam 10–16|Impact damage, state, meter, dan receiver<br>bekerja.|Bisa menang dengan damage 50–79; bisa gagal<br>bila over-damage.|
|Jam 16–22|Visual corruption terhubung ke damage state.|Resolusi turun tanpa mengubah fisika/kontrol.|
|Jam 22–30|Tiga level selesai secara kasar.|Setiap level punya solusi dan tidak softlock.|
|Jam 30–36|SFX, animasi, UI, transisi, dan feedback.|Pemain paham status tanpa penjelasan lisan.|
|Jam 36–42|Playtest, tuning damage, perbaikan bug.|Orang yang belum tahu konsep dapat<br>menyelesaikan level 1.|
|Jam 42–48|Build final, cek browser, polish, submit.|Tidak ada fitur baru kecuali perbaikan kritis.|



### **Pembagian kerja berbasis peran** 

|**Peran**|**Tanggung jawab**|**Output**|
|---|---|---|
|Gameplay / Physics|Movement, pickup/drop, collision, damage,<br>receiver.|Loop inti playable.|
|Rendering / Visual|Artefak, retakan, Low-Spec pipeline, UI<br>visual.|Perubahan kualitas visual sesuai damage.|
|Level / Game Design|Layout level, tuning, hint, kondisi<br>menang/gagal.|3 level yang dapat diselesaikan.|
|Audio / Polish / QA|SFX, feedback, testing, bug list, build check.|Game terasa responsif dan siap dinilai.|



_Jika anggota tim lebih sedikit, gabungkan peran. Tetapkan satu orang sebagai pemilik integrasi/build agar perubahan dari beberapa modul tidak bertabrakan._ 

## **11. Risiko Desain dan Mitigasi** 

|**Risiko**|**Mengapa berbahaya**|**Mitigasi**|
|---|---|---|
|Player tidak paham harus merusak paket.|Insting pemain justru melindungi objek.|Instruksi awal eksplisit: “The receiver only<br>accepts a cracked artifact.” Gunakan impact<br>plate yang menonjol.|
|Damage terasa acak.|Pemain tidak merasa punya kendali.|Gunakan threshold impact yang konsisten,<br>meter numerik, dan feedback setiap benturan.|
|Visual terlalu rusak.|Pemain gagal karena tidak bisa membaca level.|Pertahankan HUD tajam, siluet dan kontras;<br>jangan glitch posisi collision.|
|Artefak terjebak / jatuh keluar level.|Level menjadi softlock.|Batasi arena, sediakan recovery/reset, dan cek<br>semua jalur jatuh.|
|Fisikanya terlalu sulit dituning.|Banyak waktu habis mengejar simulasi realistis.|Gunakan bentuk sederhana, batas kecepatan,<br>dan impact plate dengan hasil lebih konsisten.|
|Hook Low-Spec hanya kosmetik.|Tema dan mekanik terasa terpisah.|Hubungkan setiap damage tier ke perubahan<br>render yang jelas dan konsisten.|
|Level terlalu panjang.|Juri mungkin tidak sempat melihat variasi<br>mekanik.|Satu layar per level; sesi 5–8 menit; retry instan.|



### **Hal yang sebaiknya tidak dilakukan** 

- Jangan membuat artefak perlu dipukul berkali-kali tanpa indikator berapa banyak damage yang dibutuhkan. 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     11 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

- Jangan mengubah kontrol, memperlambat input, atau membuat lag sungguhan sebagai bagian dari Low-Spec. 

- Jangan menambah musuh atau combat sebelum puzzle fisika dan damage terasa menyenangkan. 

- Jangan membuat receiver hanya menerima kondisi tepat pada satu angka. Rentang 50–79 sengaja memberi toleransi. 

- Jangan menambahkan terlalu banyak jenis permukaan; tiga material utama sudah cukup untuk game jam. 

## **12. Kriteria Selesai dan Checklist Playtest** 

### **Definition of Done** 

- Pemain dapat memulai game dan memahami tujuan tanpa membaca tutorial panjang. 

- Pemain dapat bergerak, melompat, mengambil, membawa, dan menjatuhkan artefak. 

- Damage bertambah secara konsisten berdasarkan impact. 

- Kelima state artefak tampil dan terbaca dengan jelas. 

- Receiver menolak artefak yang terlalu utuh dan terlalu rusak, tetapi menerima rentang target. 

- Visual game berubah mengikuti damage tanpa mengubah collision atau kestabilan simulasi. 

- Pemain dapat restart level dengan cepat setelah gagal. 

- Tiga level utama dapat diselesaikan dan tidak memiliki softlock yang diketahui. 

- Build berjalan pada browser target dan audio dapat dimute. 

### **Pertanyaan playtest** 

- Tanpa penjelasan dari developer, apakah pemain tahu bahwa artefak harus retak? 

- Apakah pemain paham kapan damage bertambah dan berapa rentang targetnya? 

- Apakah pemain merasa bisa mengendalikan tingkat kerusakan, bukan sekadar beruntung? 

- Apakah perubahan Low-Spec terlihat jelas di setiap state? 

- Apakah visual yang rusak tetap memungkinkan pemain membaca platform, bahaya, dan receiver? 

- Apakah pemain bisa menyelesaikan level pertama dalam 1–3 percobaan? 

- Apakah ada momen lucu atau satisfying ketika artefak retak dan dunia ikut glitch? 

#### **FIRST PLAYABLE MILESTONE** 

Sebelum membuat tiga level, selesaikan satu ruangan kecil: player bisa mengambil artefak, menjatuhkannya dari platform, melihat damage naik, melihat render berubah, lalu meletakkannya ke receiver untuk menang. Jika satu ruangan ini belum terasa menyenangkan, jangan lanjut menambah konten. 

## **Lampiran A. Tuning Awal yang Perlu Diuji** 

|**Parameter**|**Nilai awal**|**Yang perlu diamati**|
|---|---|---|
|Canvas base|960×540|Apakah semua elemen terbaca pada ukuran<br>jendela target?|
|Render presets|960×540 / 640×360 / 480×270 / 320×180|Apakah penurunan resolusi terasa tanpa<br>mengganggu navigasi?|
|Damage target|50–79|Apakah rentangnya cukup mudah dicapai<br>tetapi tetap menegangkan?|
|Impact cooldown|0,3–0,4 detik|Apakah satu pantulan dihitung terlalu sering?|
|Scan duration|1 detik|Apakah pemain punya waktu memahami<br>hasil scan?|
|Level duration|45–90 detik|Apakah level cukup singkat untuk dicoba<br>ulang?|



FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     12 

**GAME DESIGN DOCUMENT  /  GAME JAM BUILD** 

|**Parameter**|**Nilai awal**|**Yang perlu diamati**|
|---|---|---|
|Retry time|Di bawah 2 detik|Apakah kegagalan terasa murah untuk<br>diulang?|



_Semua angka di dokumen ini adalah titik awal desain. Lakukan tuning melalui playtest; jangan menganggap nilai awal sebagai spesifikasi yang tidak boleh diubah._ 

## **Lampiran B. Pitch Singkat untuk Juri** 

#### **PITCH 20 DETIK** 

In Fragile Delivery, your package is not allowed to arrive safely. The receiver only accepts it when it is cracked—but if you damage it too much, it shatters. Every impact also degrades the game itself, turning your clean world into a low-spec mess. Break it just enough, then deliver it. 

Versi Indonesia: “Di Fragile Delivery, paketmu justru tidak boleh sampai dalam kondisi utuh. Mesin penerima hanya menerima artefak yang retak, tetapi kalau terlalu rusak, artefak akan hancur. Setiap benturan juga membuat tampilan game ikut turun kualitasnya. Rusak secukupnya, lalu antarkan.” 

FRAGILE DELIVERY  •  CONCEPT & PRODUCTION GDD     |     13 

