--[[
art/tools/gen_forest_sheet.lua
------------------------------
Skrip Aseprite (Lua): menghasilkan sprite sheet gaya "High Forest" ala art/reference.jpg.

Isi sheet (grid 6 kolom x 4 baris, sel 64x64, padding 8):
  Baris 1 - Pahlawan: idle, lari, lari+kain, lompat, pegang kristal, jongkok/gali
  Baris 2 - Lingkungan: tanah berumput, akar pohon, jembatan papan, tiang runis,
            jamur biru, tali vegetation menggantung
  Baris 3 - Relik / Altar: gerbang kurung, bendera batu, pedestal, soket kristal,
            kristal merah, gerbang cahaya (portal)
  Baris 4 - UI frame: sudut tali, panel batu, panel kayu, perbatasan tali, (kosong), (kosong)

Jalankan di Aseprite: File > Script > Run Script ... -> pilih file ini.
Hasil: sprite baru (1 lapisan, 1 frame) + disimpan sebagai
       art/export/forest_sheet.png  dan  art/export/forest_sheet.aseprite

Catat direktori: E:\aseprite (source Aseprite; skrip dijalankan di Aseprite milik user).
--]]

local app = app

-- ============================================================================
-- Palet warna High Forest (index -> Color). Index 0 = skip (transparan).
-- ============================================================================
local C = {}
local function col(r, g, b, a)
  a = a or 255
  return Color { r = r, g = g, b = b, a = a }
end
-- Skin
C[1]  = col(240, 220, 190)   -- skin light
C[2]  = col(200, 170, 140)   -- skin mid
C[3]  = col(160, 130, 105)   -- skin shade
-- Hair (hijau kehijauan)
C[4]  = col(90, 200, 110)    -- hair light
C[5]  = col(50, 140, 60)     -- hair mid
C[6]  = col(30, 90, 35)      -- hair shade
-- Kain merah
C[7]  = col(210, 60, 50)     -- cape light
C[8]  = col(150, 40, 30)     -- cape mid
C[9]  = col(100, 25, 20)     -- cape shade
-- Tunic / baju hijau tua
C[10] = col(80, 140, 100)    -- tunic light
C[11] = col(50, 95, 70)      -- tunic mid
C[12] = col(30, 60, 45)      -- tunic shade
-- Celana biru tua
C[13] = col(100, 120, 150)   -- pants light
C[14] = col(65, 80, 105)     -- pants mid
C[15] = col(40, 50, 65)      -- pants shade
-- Sepatu coklat
C[16] = col(150, 110, 70)    -- boots light
C[17] = col(105, 70, 45)     -- boots mid
C[18] = col(70, 45, 25)      -- boots shade
-- Batu
C[19] = col(150, 150, 135)   -- stone light
C[20] = col(105, 105, 90)    -- stone mid
C[21] = col(75, 75, 60)      -- stone shade
-- Rumput / daun
C[22] = col(120, 180, 80)    -- grass light
C[23] = col(85, 130, 55)     -- grass mid
C[24] = col(55, 85, 35)      -- grass shade
-- Kayu
C[25] = col(180, 135, 85)    -- wood light
C[26] = col(130, 90, 55)     -- wood mid
C[27] = col(90, 60, 35)      -- wood shade
-- Tali / daun biru tua
C[28] = col(90, 150, 75)     -- vine light
C[29] = col(60, 105, 50)     -- vine mid
C[30] = col(40, 70, 35)      -- vine shade
-- Kristal biru
C[31] = col(180, 230, 255)   -- crystal blue light
C[32] = col(90, 180, 230)    -- crystal blue mid
C[33] = col(40, 120, 170)    -- crystal blue shade
-- Kristal merah
C[34] = col(255, 110, 140)   -- crystal red light
C[35] = col(220, 60, 90)     -- crystal red mid
C[36] = col(160, 30, 55)     -- crystal red shade
-- Glow / cahaya
C[37] = col(235, 245, 255)   -- glow white
C[38] = col(150, 200, 255)   -- glow blue
-- Emas / logam
C[39] = col(240, 210, 90)    -- gold light
C[40] = col(190, 150, 30)    -- gold mid
C[41] = col(130, 100, 15)    -- gold shade
-- Background gelap
C[42] = col(35, 40, 48)      -- bg
C[43] = col(25, 30, 36)      -- bg dark
-- Runis / rune biru muda
C[44] = col(140, 210, 255)   -- rune light
C[45] = col(80, 150, 210)    -- rune mid

-- ============================================================================
-- Helper gambar piksel
-- ============================================================================

local function put(img, x, y, ci)
  if ci == 0 then return end
  local c = C[ci]
  if not c then return end
  img:putPixel(x, y, c)
end

local function drawGrid(img, ox, oy, rows, charToIdx)
  charToIdx = charToIdx or {}
  for ry, row in ipairs(rows) do
    for rx = 1, #row do
      local ch = row:sub(rx, rx)
      local ci = charToIdx[ch]
      if ci then put(img, ox + rx - 1, oy + ry - 1, ci) end
    end
  end
end

local function circ(img, cx, cy, r, ci)
  local r2 = r * r
  for dy = -r, r do
    for dx = -r, r do
      if dx * dx + dy * dy <= r2 then
        put(img, cx + dx, cy + dy, ci)
      end
    end
  end
end

local function rect(img, x, y, w, h, ci)
  for dy = 0, h - 1 do
    for dx = 0, w - 1 do
      put(img, x + dx, y + dy, ci)
    end
  end
end

local function line(img, x0, y0, x1, y1, ci)
  local dx = math.abs(x1 - x0)
  local dy = math.abs(y1 - y0)
  local sx = (x0 < x1) and 1 or -1
  local sy = (y0 < y1) and 1 or -1
  local err = dx - dy
  local x, y = x0, y0
  while true do
    put(img, x, y, ci)
    if x == x1 and y == y1 then break end
    local e2 = 2 * err
    if e2 > -dy then err = err - dy; x = x + sx end
    if e2 < dx then err = err + dx; y = y + sy end
  end
end

local function hline(img, y, x1, x2, ci)
  if x1 > x2 then x1, x2 = x2, x1 end
  for x = x1, x2 do put(img, x, y, ci) end
end

local function clearCell(img, cx, cy, size, ci)
  ci = ci or 42
  rect(img, cx - size // 2, cy - size // 2, size, size, ci)
end

-- ============================================================================
-- BARIS 1: PAHLAWAN (6 pose, sel 64x64, karakter di sekitar pusat, tinggi ~44)
-- ============================================================================

-- Badan dasar: kepala, rambut, kain leher, tunic, celana, sepeda kaki
-- dir = 1 (hadap kanan) atau -1 (hadap kiri)
local function heroBase(img, cx, cy, dir, cape)
  dir = dir or 1
  -- kepala
  circ(img, cx, cy - 16, 8, 1)        -- kulit wajah
  -- rambut hijau
  circ(img, cx, cy - 19, 10, 4)
  rect(img, cx - 9, cy - 17, 18, 5, 4)
  -- rambut bayang di sisi belakang
  if dir > 0 then
    rect(img, cx - 10, cy - 21, 4, 8, 5)
  else
    rect(img, cx + 6, cy - 21, 4, 8, 5)
  end
  -- mata kecil
  if dir > 0 then put(img, cx + 3, cy - 16, 43) else put(img, cx - 3, cy - 16, 43) end
  -- kain leher merah
  rect(img, cx - 6, cy - 11, 12, 6, 7)
  -- tunic hijau
  rect(img, cx - 9, cy - 6, 18, 12, 10)
  rect(img, cx - 9, cy + 2, 18, 6, 11)
  -- kain merah (jika ada)
  if cape then
    local cx0 = (dir > 0) and (cx + 8) or (cx - 8)
    rect(img, cx0, cy - 13, 2, 6, 7) -- tali pundak
    for yy = cy - 8, cy + 8 do
      local w = 14 - math.abs(yy - cy)
      if w > 0 then
        local x0 = (dir > 0) and cx0 or (cx0 - w + 2)
        hline(img, yy, x0, x0 + w - 1, 7)
        if dir > 0 then put(img, x0 + w - 1, yy, 8) else put(img, x0, yy, 8) end
      end
    end
    -- ujung kain runtah
    local ux = (dir > 0) and cx0 or (cx0 - 8)
    for i = 0, 7 do
      put(img, ux + i, cy + 7 - i, 8)
    end
  end
  -- lengan
  if dir > 0 then
    rect(img, cx + 9, cy - 5, 5, 7, 10)
    rect(img, cx + 13, cy - 3, 4, 4, 10)
  else
    rect(img, cx - 14, cy - 5, 5, 7, 10)
    rect(img, cx - 17, cy - 3, 4, 4, 10)
  end
  -- celana
  rect(img, cx - 5, cy + 6, 5, 8, 13)
  rect(img, cx + 1, cy + 6, 5, 8, 13)
  rect(img, cx - 5, cy + 13, 5, 3, 14)
  rect(img, cx + 1, cy + 13, 5, 3, 14)
  -- sepatu
  rect(img, cx - 5, cy + 15, 5, 4, 16)
  rect(img, cx + 1, cy + 15, 5, 4, 16)
  rect(img, cx - 5, cy + 18, 5, 2, 17)
  rect(img, cx + 1, cy + 18, 5, 2, 17)
end

-- Pose 1: idle (hadap depan, tanpa kain)
local function heroIdle(img, cx, cy)
  heroBase(img, cx, cy, 1, false)
end

-- Pose 2: lari (kaki bergantian, tanpa kain)
local function heroRun(img, cx, cy)
  heroBase(img, cx, cy, 1, false)
  -- kaki kanan maju
  rect(img, cx + 4, cy + 6, 5, 8, 13)
  rect(img, cx + 4, cy + 13, 5, 3, 14)
  rect(img, cx + 4, cy + 15, 5, 4, 16)
  rect(img, cx + 4, cy + 18, 5, 2, 17)
  -- tangan ayun ke depan
  rect(img, cx + 9, cy - 4, 4, 6, 10)
  rect(img, cx + 12, cy - 2, 3, 3, 10)
end

-- Pose 3: lari dengan kain terbentang
local function heroRunCape(img, cx, cy)
  heroBase(img, cx, cy, 1, true)
end

-- Pose 4: lompat (kain terbentang lebar, satu kaki tegak)
local function heroJump(img, cx, cy)
  heroBase(img, cx, cy, 1, true)
  -- kaki kiri tegak
  rect(img, cx - 4, cy + 5, 5, 9, 13)
  rect(img, cx - 4, cy + 13, 5, 3, 14)
  rect(img, cx - 4, cy + 15, 5, 4, 16)
  rect(img, cx - 4, cy + 18, 5, 2, 17)
  -- kaki kanan lipat
  rect(img, cx + 3, cy + 9, 5, 6, 13)
  rect(img, cx + 3, cy + 14, 5, 2, 14)
  rect(img, cx + 3, cy + 15, 5, 3, 16)
  rect(img, cx + 3, cy + 17, 5, 1, 17)
end

-- Pose 5: pegang kristal (tangan depan memegang kristal biru bersinar)
local function heroHoldCrystal(img, cx, cy)
  heroBase(img, cx, cy, 1, true)
  -- kristal di depan dada
  line(img, cx + 4, cy - 3, cx + 7, cy + 1, 31)
  line(img, cx + 7, cy + 1, cx + 4, cy + 5, 31)
  line(img, cx + 4, cy + 5, cx + 1, cy + 1, 31)
  line(img, cx + 1, cy + 1, cx + 4, cy - 3, 31)
  rect(img, cx + 2, cy - 1, 3, 3, 32)
  put(img, cx + 3, cy, 37)
  -- tangan pegang
  rect(img, cx + 8, cy - 1, 4, 4, 10)
  rect(img, cx + 11, cy, 3, 3, 10)
end

-- Pose 6: jongkok / gali (tangan ke tanah, tubuh lebih rendah)
local function heroCrouch(img, cx, cy)
  heroBase(img, cx, cy + 5, 1, false)
  -- tangan ke depan bawah
  rect(img, cx + 9, cy + 6, 5, 6, 10)
  rect(img, cx + 13, cy + 6, 3, 3, 10)
end

-- ============================================================================
-- BARIS 2: LINGKUNGAN (6 aset, sel 64x64)
-- ============================================================================

-- Tanah berumput (rumput di atas, tanah di bawah)
local function envGrass(img, cx, cy, s)
  -- tanah dasar
  rect(img, cx - s // 2, cy, s, s // 2, 21)
  rect(img, cx - s // 2, cy + s // 2, s, s // 2, 20)
  -- lapis atas rumput (gelombang)
  for x = cx - s // 2, cx + s // 2 - 1 do
    local h = 2 + math.floor(math.sin(x * 0.4) * 2)
    hline(img, cy - 3 + h, x, x, 22)
  end
  hline(img, cy - 2, cx - s // 2, cx + s // 2 - 1, 22)
  hline(img, cy - 1, cx - s // 2, cx + s // 2 - 1, 23)
  -- detail rumput kuncup
  for _, dx in ipairs({-12, -6, 0, 6, 12}) do
    rect(img, cx + dx, cy - 6, 3, 4, 22)
    rect(img, cx + dx, cy - 4, 3, 2, 24)
  end
  -- tepi tanah
  hline(img, cy, cx - s // 2, cx + s // 2 - 1, 21)
end

-- Akar pohon besar (bentuk awan gelap + garis akar)
local function envRoots(img, cx, cy, s)
  -- bentuk akar besar (elips mengelong)
  for dy = -s // 4, s // 4 do
    local w = math.floor(s // 2 * (1 - math.abs(dy) / (s // 4)))
    hline(img, cy + dy, cx - w, cx + w, 21)
  end
  -- garis akar melingkar
  for _, dy in ipairs({-8, -4, 0, 4, 8}) do
    line(img, cx - 20, cy + dy, cx + 20, cy + dy, 20)
  end
  -- daun di atas akar
  for _, dx in ipairs({-16, -8, 8, 16}) do
    circ(img, cx + dx, cy - 12, 5, 22)
    circ(img, cx + dx, cy - 14, 3, 24)
  end
end

-- Jembatan papan kayu (papan horizontal + tali di bawah)
local function envBridge(img, cx, cy, s)
  rect(img, cx - s // 2, cy - 5, s, 10, 26)
  for i = 0, 5 do
    local x = cx - s // 2 + 2 + i * 10
    rect(img, x, cy - 4, 8, 8, 26)
    rect(img, x, cy - 4, 8, 1, 27) -- tepi papan
  end
  -- tali di bawah
  for _, dx in ipairs({-16, 0, 16}) do
    line(img, cx + dx, cy + 3, cx + dx + 4, cy + 9, 30)
    line(img, cx + dx + 2, cy + 3, cx + dx - 2, cy + 9, 30)
  end
end

-- Tiang runis (batu berjenjang + runis di tengah)
local function envPillar(img, cx, cy, s)
  rect(img, cx - 7, cy - s // 2, 14, s, 19)
  rect(img, cx - 7, cy - s // 2, 14, 3, 20) -- atap
  rect(img, cx - 7, cy + s // 2 - 3, 14, 3, 20) -- dasar
  -- runis berlian di tengah
  local ry = cy
  line(img, cx, ry - 8, cx + 5, ry, 44)
  line(img, cx + 5, ry, cx, ry + 8, 44)
  line(img, cx, ry + 8, cx - 5, ry, 44)
  line(img, cx - 5, ry, cx, ry - 8, 44)
  put(img, cx, ry, 37)
end

-- Jamur biru (topi kancil + tonggak)
local function envMushroom(img, cx, cy, s)
  -- tonggak
  rect(img, cx - 3, cy + 3, 6, 8, 19)
  rect(img, cx - 3, cy + 3, 6, 2, 20)
  -- topi jamur biru
  circ(img, cx, cy - 1, 9, 31)
  circ(img, cx, cy - 3, 7, 31)
  hline(img, cy - 2, cx - 8, cx + 8, 31)
  -- titik terang di topi
  put(img, cx - 5, cy - 4, 37)
  put(img, cx + 3, cy - 3, 37)
  put(img, cx - 2, cy - 2, 37)
end

-- Tali vegetation menggantung (akar tali dari atas sel ke bawah)
local function envVine(img, cx, cy, s)
  for _, dx in ipairs({-10, 0, 10}) do
    line(img, cx + dx, cy - s // 2, cx + dx + 3, cy + s // 2, 29)
    line(img, cx + dx + 1, cy - s // 2 + 1, cx + dx - 1, cy + s // 2 - 1, 30)
    put(img, cx + dx, cy - s // 2, 22)
  end
  -- daun kecil
  for _, dy in ipairs({-16, -8, 0, 8, 16}) do
    rect(img, cx - 5, cy + dy, 5, 2, 22)
    rect(img, cx + 1, cy + dy, 5, 2, 22)
    rect(img, cx - 4, cy + dy + 1, 3, 1, 24)
    rect(img, cx + 2, cy + dy + 1, 3, 1, 24)
  end
end

-- ============================================================================
-- BARIS 3: RELIK / ALTAR (6 aset, sel 64x64)
-- ============================================================================

-- Gerbang kurung (dua tiang batu + atas terbuka)
local function itemGate(img, cx, cy, s)
  local w = 12
  rect(img, cx - w, cy - s // 2, w, s, 19)
  rect(img, cx, cy - s // 2, w, s, 19)
  -- runis di atas tiang
  put(img, cx - w + 4, cy - s // 2 + 3, 44)
  put(img, cx + w - 4, cy - s // 2 + 3, 44)
  -- dasar rumput
  rect(img, cx - w - 3, cy + s // 2 - 3, 2 * w + 6, 3, 22)
end

-- Bendera batu (tiang kecil + kain bendera)
local function itemFlag(img, cx, cy, s)
  rect(img, cx - 1, cy - s // 2, 2, s, 19)
  rect(img, cx + 2, cy - s // 2 + 3, 10, 8, 25)
  rect(img, cx + 2, cy - s // 2 + 3, 10, 1, 27)
  put(img, cx + 6, cy - s // 2 + 6, 39)
end

-- Pedestal (batu ketempat dengan kristal di atas)
local function itemPedestal(img, cx, cy, s)
  rect(img, cx - 9, cy - 5, 18, 10, 19)
  rect(img, cx - 7, cy + 5, 14, 5, 20)
  rect(img, cx - 9, cy + 10, 18, 3, 20)
  -- kristal berlian di atas
  line(img, cx, cy - 10, cx + 4, cy - 4, 31)
  line(img, cx + 4, cy - 4, cx, cy + 2, 31)
  line(img, cx, cy + 2, cx - 4, cy - 4, 31)
  line(img, cx - 4, cy - 4, cx, cy - 10, 31)
  rect(img, cx - 1, cy - 7, 2, 3, 32)
  put(img, cx, cy - 6, 37)
end

-- Soket kristal (batu runis + kristal melayang di tengah)
local function itemSocket(img, cx, cy, s)
  rect(img, cx - 10, cy - 5, 20, 10, 19)
  rect(img, cx - 8, cy + 5, 16, 5, 20)
  -- runis di sudut
  for _, px in ipairs({cx - 7, cx + 7}) do
    for _, py in ipairs({cy - 4, cy + 3}) do
      put(img, px, py, 44)
      put(img, px + 1, py, 44)
    end
  end
  -- kristal melayang
  line(img, cx, cy - 7, cx + 3, cy - 2, 31)
  line(img, cx + 3, cy - 2, cx, cy + 3, 31)
  line(img, cx, cy + 3, cx - 3, cy - 2, 31)
  line(img, cx - 3, cy - 2, cx, cy - 7, 31)
  put(img, cx, cy - 2, 37)
end

-- Kristal merah (kelompok berlian)
local function itemCrystals(img, cx, cy, s)
  local function shard(x, y, h, ci)
    line(img, x, y, x + 3, y + h, ci)
    line(img, x + 3, y + h, x + 6, y, ci)
    line(img, x + 6, y, x, y, ci)
    put(img, x + 3, y + h // 2, 37)
  end
  shard(cx - 12, cy + 2, 9, 34)
  shard(cx - 6, cy - 3, 11, 34)
  shard(cx, cy + 1, 8, 34)
  shard(cx + 9, cy - 2, 10, 35)
  shard(cx - 2, cy + 5, 6, 34)
  -- tanah dasar
  rect(img, cx - 13, cy + 11, 26, 4, 19)
end

-- Gerbang cahaya / portal (lingkaran cahaya di kerangka batu)
local function itemPortal(img, cx, cy, s)
  -- kerangka batu melengkung
  rect(img, cx - 11, cy - s // 2, 2, s, 19)
  rect(img, cx + 9, cy - s // 2, 2, s, 19)
  rect(img, cx - 12, cy - s // 2, 13, 2, 19)
  rect(img, cx - 12, cy + s // 2 - 2, 13, 2, 19)
  -- cahaya portal
  for dy = -s // 2 + 5, s // 2 - 5 do
    local d = math.abs(dy)
    local w = 8 - math.floor(d * 8 / (s // 2 - 5))
    if w > 0 then
      hline(img, cy + dy, cx - w, cx + w - 1, 37)
      hline(img, cy + dy, cx - w + 1, cx + w - 2, 38)
      hline(img, cy + dy, cx - w + 2, cx + w - 3, 44)
    end
  end
end

-- ============================================================================
-- BARIS 4: UI FRAME (6 slot, 4 diisi, 2 kosong)
-- ============================================================================

-- Sudut tali (daun di sudut kiri atas sel)
local function uiVineCorner(img, cx, cy, s)
  -- batang tali melingkar di sudut
  line(img, cx - s // 2 + 3, cy - s // 2 + 3, cx + 3, cy - s // 2 + 3, 29)
  line(img, cx - s // 2 + 3, cy - s // 2 + 3, cx - s // 2 + 3, cy + 3, 29)
  line(img, cx - s // 2 + 3, cy - s // 2 + 3, cx - s // 2 + 1, cy - s // 2 + 1, 30)
  -- daun
  rect(img, cx - s // 2 + 5, cy - s // 2 + 5, 5, 2, 22)
  rect(img, cx - s // 2 + 5, cy + 2, 5, 2, 22)
  rect(img, cx - s // 2 + 4, cy - s // 2 + 6, 3, 1, 24)
  rect(img, cx - s // 2 + 4, cy + 3, 3, 1, 24)
  -- perhiasan emas di tengah bawah tali
  rect(img, cx + 2, cy + 4, 3, 2, 39)
end

-- Panel batu (kotak tebal berkeliling)
local function uiStonePanel(img, cx, cy, s)
  rect(img, cx - s // 2, cy - s // 2, s, s, 19)
  rect(img, cx - s // 2 + 3, cy - s // 2 + 3, s - 6, s - 6, 42) -- lubang tengah
  -- batas tebal di tepi
  rect(img, cx - s // 2, cy - s // 2, s, 3, 20)
  rect(img, cx - s // 2, cy + s // 2 - 3, s, 3, 20)
  rect(img, cx - s // 2, cy - s // 2, 3, s, 20)
  rect(img, cx + s // 2 - 3, cy - s // 2, 3, s, 20)
  -- highlight tepi dalam
  rect(img, cx - s // 2 + 3, cy - s // 2 + 3, s - 6, 1, 19)
end

-- Panel kayu (batas kayu dengan perhiasan di sudut)
local function uiWoodPanel(img, cx, cy, s)
  rect(img, cx - s // 2, cy - s // 2, s, s, 26)
  rect(img, cx - s // 2 + 3, cy - s // 2 + 3, s - 6, s - 6, 42)
  -- bingkai kayu
  rect(img, cx - s // 2, cy - s // 2, s, 3, 27)
  rect(img, cx - s // 2, cy + s // 2 - 3, s, 3, 27)
  rect(img, cx - s // 2, cy - s // 2, 3, s, 27)
  rect(img, cx + s // 2 - 3, cy - s // 2, 3, s, 27)
  -- perhiasan di sudut
  for _, px in ipairs({cx - s // 2 + 2, cx + s // 2 - 5}) do
    for _, py in ipairs({cy - s // 2 + 2, cy + s // 2 - 5}) do
      rect(img, px, py, 3, 3, 39)
      put(img, px + 1, py + 1, 40)
    end
  end
end

-- Perbatasan tali (daun melingkar di tepi sel)
local function uiVineBorder(img, cx, cy, s)
  -- tali horizontal atas/bawah
  hline(img, cy - s // 2 + 3, cx - s // 2 + 3, cx + s // 2 - 3, 29)
  hline(img, cy + s // 2 - 3, cx - s // 2 + 3, cx + s // 2 - 3, 29)
  -- tali vertikal kiri/kanan
  for y = cy - s // 2 + 3, cy + s // 2 - 3 do
    put(img, cx - s // 2 + 3, y, 29)
    put(img, cx + s // 2 - 3, y, 29)
    if y % 3 == 0 then
      put(img, cx - s // 2 + 4, y, 30)
      put(img, cx + s // 2 - 4, y, 30)
    end
  end
  -- daun di titik tengah tepi
  rect(img, cx - 3, cy - s // 2 + 4, 6, 2, 22)
  rect(img, cx - 3, cy + s // 2 - 5, 6, 2, 22)
  rect(img, cx - 2, cy - s // 2 + 5, 4, 1, 24)
  rect(img, cx - 2, cy + s // 2 - 4, 4, 1, 24)
  -- permata di tengah bawah
  rect(img, cx - 1, cy + s // 2 - 3, 2, 2, 39)
end

-- ============================================================================
-- Main: buat sprite + gambar grid
-- ============================================================================

local CELL = 64
local PAD = 8
local COLS = 6
local ROWS = 4
local W = PAD * (COLS + 1) + CELL * COLS
local H = PAD * (ROWS + 1) + CELL * ROWS

local sprite = Sprite(W, H, ColorMode.RGB)
local layer = sprite:newLayer()
layer.name = "Sheet"
local frame = sprite.frames[1]

local img = Image(W, H, ColorMode.RGB)

-- Isi bg seluruh canvas
rect(img, 0, 0, W, H, 42)

local function cellOrigin(col, row)
  local x = PAD + col * (CELL + PAD) + CELL // 2
  local y = PAD + row * (CELL + PAD) + CELL // 2
  return x, y
end

local heroes = { heroIdle, heroRun, heroRunCape, heroJump, heroHoldCrystal, heroCrouch }
local envs   = { envGrass, envRoots, envBridge, envPillar, envMushroom, envVine }
local items  = { itemGate, itemFlag, itemPedestal, itemSocket, itemCrystals, itemPortal }
local uis    = { uiVineCorner, uiStonePanel, uiWoodPanel, uiVineBorder }

-- Baris 1: pahlawan
for col, fn in ipairs(heroes) do
  local cx, cy = cellOrigin(col - 1, 0)
  clearCell(img, cx, cy, CELL, 42)
  fn(img, cx, cy)
end
-- Baris 2: lingkungan
for col, fn in ipairs(envs) do
  local cx, cy = cellOrigin(col - 1, 1)
  clearCell(img, cx, cy, CELL, 42)
  fn(img, cx, cy, CELL)
end
-- Baris 3: relik/altar
for col, fn in ipairs(items) do
  local cx, cy = cellOrigin(col - 1, 2)
  clearCell(img, cx, cy, CELL, 42)
  fn(img, cx, cy, CELL)
end
-- Baris 4: UI (4 diisi, 2 terakhir kosong)
for col, fn in ipairs(uis) do
  local cx, cy = cellOrigin(col - 1, 3)
  clearCell(img, cx, cy, CELL, 42)
  fn(img, cx, cy, CELL)
end

sprite:newCel(layer, frame, img, 0, 0)

-- Simpan
local base = "C:/Users/Sena/Documents/GitHub/hackathon/art/export"
local pngPath = base .. "/forest_sheet.png"
local asePath = base .. "/forest_sheet.aseprite"

os.execute("mkdir \"" .. base .. "\" 2>nul")

sprite:saveAs(pngPath)
sprite:saveAs(asePath)

print("Selesai: " .. pngPath)
print("Selesai: " .. asePath)
