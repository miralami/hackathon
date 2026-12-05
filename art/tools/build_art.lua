-- Fragile Delivery: generator aset pixel-art (gaya hutan cerah ala "Sunny Land").
-- Jalankan dari root repo:
--   G:\aseprite\build\bin\aseprite.exe -b --script art/tools/build_art.lua
-- Hasil: art/src/*.aseprite (bisa diedit manual) dan art/export/*.png + *.json.
-- Skala art: 1 px art = 2 px game (tile game 30 = tile art 15).

local ROOT = app.params["root"] or "."
local SRC = ROOT .. "/art/src/"
local OUT = ROOT .. "/art/export/"
app.fs.makeAllDirectories(SRC)
app.fs.makeAllDirectories(OUT)

local pc = app.pixelColor
local function hex(s)
  return pc.rgba(tonumber(s:sub(2, 3), 16), tonumber(s:sub(4, 5), 16), tonumber(s:sub(6, 7), 16), 255)
end

-- ===== Palet bersama =====
local P = {
  ink = "#1b1028", ink2 = "#3a2440",
  g0 = "#24452a", g1 = "#2f6a2e", g2 = "#4f9a2f", g3 = "#7cc641", g4 = "#c2ee62",
  d0 = "#3b2018", d1 = "#5a3222", d2 = "#8a5434", d3 = "#b8763f", d4 = "#dfa35a",
  o0 = "#6a2a16", o1 = "#a8461f", o2 = "#e0782c", o3 = "#f8aa44", o4 = "#ffe08a",
  r0 = "#4a1020", r1 = "#8e1c30", r2 = "#d02e3e", r3 = "#ff6b5b", r4 = "#ffc2a8",
  m0 = "#1c4a44", m1 = "#2c7a6a", m2 = "#48a888", m3 = "#7be0c3", m4 = "#d0f7e8",
  c0 = "#1d3f78", c1 = "#2f6fc0", c2 = "#4ea0e8", c3 = "#8fd3ff", c4 = "#eafaff",
  v0 = "#2a1f45", v1 = "#4a3488", v2 = "#7a56c8", v3 = "#b48cf0", v4 = "#ead8ff",
  s0 = "#3a3a58", s1 = "#5a5c80", s2 = "#8a8eb0", s3 = "#bfc3da", s4 = "#eceef8",
  k0 = "#3e6fb8", k1 = "#5592d0", k2 = "#76b6e2", k3 = "#a6dcef", k4 = "#d6f2f6", wh = "#ffffff",
  n0 = "#140e30", n1 = "#24185a", n2 = "#43267a", n3 = "#7a3a8c", n4 = "#c4588a", n5 = "#f08a84", n6 = "#ffc48a",
  moon = "#fff2cc", moon2 = "#e8cfa0", star = "#fff8e0",
  f0 = "#2a1c50", f1 = "#3c2a6c", f2 = "#56408e", f3 = "#7a5eb0",
  t0 = "#0f1a30", t1 = "#18304a", t2 = "#22485a", t3 = "#34686a",
  pk0 = "#8a2a5a", pk1 = "#d8487e", pk2 = "#ff8ab4", pk3 = "#ffd6e6",
  fly = "#fff59a", glow = "#7ff5dc",
  skin = "#f6c792", skin2 = "#cf8d5c", hair = "#6b3a26",
  cap0 = "#156a66", cap1 = "#22a892", cap2 = "#5ff0cf",
  jk0 = "#6e1e34", jk1 = "#b83a4a", jk2 = "#f5c84a",
  sc0 = "#9a2430", sc1 = "#e0433e",
  pa0 = "#28305c", pa1 = "#3e4a8a", boot = "#8a4a2a",
}
local COL = {}
for k, v in pairs(P) do COL[k] = hex(v) end
local CLEAR = pc.rgba(0, 0, 0, 0)

local function palette(spr)
  local keys = {}
  for k in pairs(P) do keys[#keys + 1] = k end
  table.sort(keys)
  local pal = Palette(#keys + 1)
  pal:setColor(0, Color { r = 0, g = 0, b = 0, a = 0 })
  for i, k in ipairs(keys) do
    local v = P[k]
    pal:setColor(i, Color { r = tonumber(v:sub(2, 3), 16), g = tonumber(v:sub(4, 5), 16), b = tonumber(v:sub(6, 7), 16), a = 255 })
  end
  spr:setPalette(pal)
end

-- ===== Helper gambar =====
local function hash(x, y, s)
  local n = (x * 374761393 + y * 668265263 + (s or 0) * 982451653) & 0x7fffffff
  n = ((n ~ (n >> 13)) * 1274126177) & 0x7fffffff
  return (n ~ (n >> 16)) % 1000 / 1000
end
local BAYER = { { 0, 8, 2, 10 }, { 12, 4, 14, 6 }, { 3, 11, 1, 9 }, { 15, 7, 13, 5 } }
local function bayer(x, y) return (BAYER[y % 4 + 1][x % 4 + 1] + 0.5) / 16 end

local function put(img, x, y, c)
  if x >= 0 and y >= 0 and x < img.width and y < img.height then img:drawPixel(x, y, type(c) == "string" and COL[c] or c) end
end
local function get(img, x, y)
  if x < 0 or y < 0 or x >= img.width or y >= img.height then return CLEAR end
  return img:getPixel(x, y)
end
local function opaque(img, x, y) return pc.rgbaA(get(img, x, y)) > 0 end
local function rect(img, x, y, w, h, c)
  for j = y, y + h - 1 do for i = x, x + w - 1 do put(img, i, j, c) end end
end
local function disc(img, cx, cy, r, c)
  for j = math.floor(cy - r), math.ceil(cy + r) do
    for i = math.floor(cx - r), math.ceil(cx + r) do
      if (i - cx) ^ 2 + (j - cy) ^ 2 <= r * r then put(img, i, j, c) end
    end
  end
end
local function line(img, x0, y0, x1, y1, c)
  local dx, dy = math.abs(x1 - x0), -math.abs(y1 - y0)
  local sx, sy = x0 < x1 and 1 or -1, y0 < y1 and 1 or -1
  local err = dx + dy
  while true do
    put(img, x0, y0, c)
    if x0 == x1 and y0 == y1 then break end
    local e2 = 2 * err
    if e2 >= dy then err = err + dy; x0 = x0 + sx end
    if e2 <= dx then err = err + dx; y0 = y0 + sy end
  end
end
-- Gambar grid string; map: huruf -> kunci palet. '.' / spasi = lewati.
local function grid(img, ox, oy, rows, map, flip)
  for j, row in ipairs(rows) do
    local w = #row
    for i = 1, w do
      local ch = row:sub(i, i)
      local key = map[ch]
      if key then
        local x = flip and (ox + w - i) or (ox + i - 1)
        put(img, x, oy + j - 1, key)
      end
    end
  end
end
-- Outline gelap gaya Sunny Land: piksel transparan yang bersebelahan dengan isi.
local function outline(img, c)
  local pts = {}
  for y = 0, img.height - 1 do
    for x = 0, img.width - 1 do
      if not opaque(img, x, y) and (opaque(img, x - 1, y) or opaque(img, x + 1, y) or opaque(img, x, y - 1) or opaque(img, x, y + 1)) then
        pts[#pts + 1] = { x, y }
      end
    end
  end
  for _, p in ipairs(pts) do put(img, p[1], p[2], c or "ink") end
end

-- ===== Sprite / ekspor =====
local function newSprite(w, h, name)
  local spr = Sprite(w, h, ColorMode.RGB)
  palette(spr)
  spr.layers[1].name = name or "art"
  return spr
end
local function setFrames(spr, imgs, dur)
  local layer = spr.layers[1]
  for i, img in ipairs(imgs) do
    if i > #spr.frames then spr:newEmptyFrame() end
    spr:newCel(layer, i, img, Point(0, 0))
    spr.frames[i].duration = (type(dur) == "table" and dur[i]) or dur or 0.1
  end
end
local function tag(spr, from, to, name)
  local t = spr:newTag(from, to)
  t.name = name
end
local function export(spr, name, sheetType)
  spr:saveAs(SRC .. name .. ".aseprite")
  app.sprite = spr
  app.command.ExportSpriteSheet {
    ui = false, askOverwrite = false,
    type = sheetType or SpriteSheetType.HORIZONTAL,
    textureFilename = OUT .. name .. ".png",
    dataFilename = OUT .. name .. ".json",
    dataFormat = SpriteSheetDataFormat.JSON_ARRAY,
    filenameFormat = "{tag}#{tagframe}",
    listTags = true, listLayers = false, listSlices = false,
    trim = false, ignoreEmpty = false,
  }
  spr:close()
end

-- =====================================================================
-- 1. KURIR (16x16 per frame, hadap kanan)
-- =====================================================================
local CM = {
  L = "cap2", T = "cap1", t = "cap0", S = "skin", s = "skin2", E = "ink", W = "wh",
  G = "jk2", Y = "jk2", C = "jk1", c = "jk0", B = "d1", b = "d3",
  P = "pa1", p = "pa0", D = "boot",
}
-- Tudung runcing (ujung menjuntai ke belakang), wajah di bukaan kanan.
local HEAD = {
  "................",
  "......TTTL......",
  "....tTTTTTLL....",
  "...ttTTTTTTTL...",
  "..tt.tTTSSSTT...",
  ".t...tTSSWESt...",
  ".....tTSSSESt...",
  "......tsSSSs....",
}
local TORSO_A = { -- tangan depan
  "....tTTGTTTt....",
  "....tBCCCCSS....",
  "....tCBCCCSs....",
  "....YYYBYYYY....",
  "....tccccBct....",
}
local TORSO_B = { -- tangan ayun ke belakang
  "....tTTGTTTt....",
  "...StBCCCCCt....",
  "...stCBCCCCt....",
  "....YYYBYYYY....",
  "....tccccBct....",
}
local TORSO_UP = { -- lengan terangkat (lompat)
  "....tTTGTTTtSS..",
  "....tBCCCCCts...",
  "....tCBCCCCt....",
  "....YYYBYYYY....",
  "....tccccBct....",
}
local LEGS = {
  stand = { "....pPPPPPp.....", "....PP...PP.....", "....DDD..DDD...." },
  run1 = { "....pPPPPPp.....", "...PP.....PP....", "..DD.......DDD.." },
  run2 = { "....pPPPPPp.....", "....PP...PP.....", "...DDD...DDD...." },
  run3 = { ".....pPPPPp.....", ".....PPPPP......", "......DDDD......" },
  tuck = { "....pPPPPPp.....", "....PPPPPPP.....", ".....DD..DD....." },
  fall = { "....pPPPPPp.....", "...PP.....PP....", "...D.......D...." },
}
-- Jubah berkibar di belakang (relatif ke baris bahu).
local TAILS = {
  { { 3, 0, "t" }, { 3, 1, "T" }, { 3, 2, "t" }, { 3, 3, "t" }, { 3, 4, "t" }, { 2, 4, "t" } },
  { { 3, 0, "t" }, { 3, 1, "T" }, { 2, 2, "t" }, { 2, 3, "t" }, { 1, 3, "t" } },
  { { 3, 0, "T" }, { 2, 1, "T" }, { 1, 1, "t" }, { 1, 2, "t" }, { 0, 2, "t" } },
  { { 3, 0, "T" }, { 2, 0, "t" }, { 1, -1, "t" }, { 0, -1, "t" } },
}

local function courierFrame(o)
  local img = Image(16, 16, ColorMode.RGB)
  local by = o.bob or 0
  grid(img, 0, 13, LEGS[o.legs], CM)
  grid(img, 0, 8 + by, o.torso or TORSO_A, CM)
  grid(img, 0, by, HEAD, CM)
  if o.blink then put(img, 9, 5 + by, "skin"); put(img, 10, 5 + by, "skin"); put(img, 10, 6 + by, "ink") end
  for _, p in ipairs(TAILS[o.tail or 1]) do put(img, p[1], 8 + by + p[2], CM[p[3]]) end
  outline(img)
  return img
end

do
  local frames, dur = {}, {}
  local function add(o, d) frames[#frames + 1] = courierFrame(o); dur[#dur + 1] = d end
  -- idle 1-4
  add({ legs = "stand", tail = 1 }, 0.22)
  add({ legs = "stand", tail = 2 }, 0.22)
  add({ legs = "stand", tail = 2, bob = 1 }, 0.22)
  add({ legs = "stand", tail = 1, bob = 1, blink = true }, 0.12)
  -- run 5-10
  add({ legs = "run1", torso = TORSO_A, tail = 3 }, 0.08)
  add({ legs = "run2", torso = TORSO_A, tail = 2, bob = 1 }, 0.08)
  add({ legs = "run3", torso = TORSO_B, tail = 3, bob = 1 }, 0.08)
  add({ legs = "run1", torso = TORSO_B, tail = 4 }, 0.08)
  add({ legs = "run2", torso = TORSO_B, tail = 2, bob = 1 }, 0.08)
  add({ legs = "run3", torso = TORSO_A, tail = 3, bob = 1 }, 0.08)
  -- jump 11, fall 12
  add({ legs = "tuck", torso = TORSO_UP, tail = 1, bob = -1 }, 0.1)
  add({ legs = "fall", torso = TORSO_UP, tail = 4 }, 0.1)
  -- land 13 (jongkok)
  add({ legs = "stand", torso = TORSO_A, tail = 2, bob = 2 }, 0.08)
  -- hurt 14-15
  add({ legs = "fall", torso = TORSO_UP, tail = 4, blink = true }, 0.1)
  add({ legs = "stand", torso = TORSO_B, tail = 1, bob = 1, blink = true }, 0.1)
  local spr = newSprite(16, 16, "courier")
  setFrames(spr, frames, dur)
  tag(spr, 1, 4, "idle"); tag(spr, 5, 10, "run"); tag(spr, 11, 11, "jump")
  tag(spr, 12, 12, "fall"); tag(spr, 13, 13, "land"); tag(spr, 14, 15, "hurt")
  export(spr, "courier")
end

-- =====================================================================
-- 2. RELIK (13x13, 5 state + kilau)
-- =====================================================================
local RM = { W = "c4", L = "c3", M = "c2", D = "c1", d = "c0" }
local CRYSTAL = {
  "....W....",
  "...WLM...",
  "..WLLMM..",
  ".WLLLMMD.",
  "WWLLLMMDD",
  "WLLLLMMDd",
  ".LLLLMMD.",
  "..LLMMDd.",
  "...LMDd..",
  "....D....",
}
local function relicBase(dim)
  local img = Image(13, 13, ColorMode.RGB)
  grid(img, 2, 1, CRYSTAL, dim and { W = "c3", L = "c2", M = "c1", D = "c0", d = "c0" } or RM)
  return img
end
local function crack(img, pts, c)
  for i = 1, #pts - 1 do line(img, pts[i][1], pts[i][2], pts[i + 1][1], pts[i + 1][2], c or "ink2") end
end

do
  local frames = {}
  -- pristine (2 frame kilau)
  local a = relicBase(); put(a, 4, 6, "wh"); put(a, 5, 4, "wh"); outline(a); frames[1] = a
  local b = relicBase(); put(b, 4, 6, "wh"); put(b, 5, 4, "wh"); put(b, 3, 4, "wh"); put(b, 6, 2, "wh"); outline(b); frames[2] = b
  -- chipped: sudut kanan atas gompal + retak pendek
  local c = relicBase(); put(c, 8, 3, CLEAR); put(c, 9, 4, CLEAR); put(c, 8, 4, CLEAR)
  crack(c, { { 6, 3 }, { 6, 5 }, { 7, 6 } }); put(c, 4, 6, "wh"); outline(c); frames[3] = c
  -- cracked: retak zigzag atas ke tengah + cabang
  local d = relicBase(); put(d, 8, 3, CLEAR); put(d, 9, 4, CLEAR); put(d, 8, 4, CLEAR)
  crack(d, { { 6, 1 }, { 5, 3 }, { 7, 5 }, { 5, 7 }, { 6, 9 } }); crack(d, { { 7, 5 }, { 9, 6 } })
  put(d, 4, 5, "wh"); outline(d); frames[4] = d
  -- critical: retak menyebar, potongan hilang, warna meredup
  local e = relicBase(true); put(e, 8, 3, CLEAR); put(e, 9, 4, CLEAR); put(e, 8, 4, CLEAR)
  put(e, 2, 5, CLEAR); put(e, 3, 5, CLEAR); put(e, 2, 6, CLEAR)
  crack(e, { { 6, 1 }, { 5, 3 }, { 7, 5 }, { 5, 7 }, { 6, 9 }, { 6, 10 } })
  crack(e, { { 7, 5 }, { 10, 6 } }); crack(e, { { 5, 3 }, { 3, 4 } }); crack(e, { { 5, 7 }, { 3, 8 } })
  put(e, 6, 6, "r3"); put(e, 5, 5, "r3"); outline(e); frames[5] = e
  -- shattered: serpihan berserakan
  local f = Image(13, 13, ColorMode.RGB)
  grid(f, 1, 1, { ".W.", "WLM", ".M." }, RM); grid(f, 8, 0, { "WL", "LMD" }, RM)
  grid(f, 4, 5, { ".L.", "LMM", "MD." }, RM); grid(f, 0, 9, { "LM", ".D" }, RM)
  grid(f, 9, 8, { "WL.", "LMD" }, RM); put(f, 6, 10, "c3"); put(f, 3, 4, "c4")
  outline(f); frames[6] = f
  local spr = newSprite(13, 13, "relic")
  setFrames(spr, frames, { 0.6, 0.15, 0.2, 0.2, 0.2, 0.2 })
  tag(spr, 1, 2, "pristine"); tag(spr, 3, 3, "chipped"); tag(spr, 4, 4, "cracked")
  tag(spr, 5, 5, "critical"); tag(spr, 6, 6, "shattered")
  export(spr, "relic")
end

-- Ikon kepingan untuk HUD (7x9) + kosong
do
  local f2 = Image(7, 9, ColorMode.RGB)
  grid(f2, 1, 1, { "..W..", ".WLM.", "WLLMD", ".LMD.", "..D.." }, RM); put(f2, 2, 3, "wh")
  outline(f2)
  local empty = Image(7, 9, ColorMode.RGB)
  grid(empty, 1, 1, { "..s..", ".s.s.", "s...s", ".s.s.", "..s.." }, { s = "s1" })
  local spr = newSprite(7, 9, "shard")
  setFrames(spr, { f2, empty }, 0.2)
  tag(spr, 1, 1, "full"); tag(spr, 2, 2, "empty")
  export(spr, "shard_icon")
end

-- =====================================================================
-- 3. TILESET (tile 15x15, 1 baris). Urutan ada di art/README.md
-- =====================================================================
local T = 15
local TILE_NAMES = {
  "grass_top", "grass_left", "grass_right", "grass_single", "dirt", "dirt_left", "dirt_right",
  "dirt_bottom", "dirt_alt", "altar_stone", "foam", "hazard", "socket_empty", "socket_filled",
  "bridge_closed", "bridge_open", "seal_closed", "seal_open",
}
local function dirt(img, ox, seed)
  for y = 0, T - 1 do
    for x = 0, T - 1 do
      local n = hash(x, y, seed)
      local c = "d2"
      if n < 0.10 then c = "d1" elseif n > 0.93 then c = "d3" end
      put(img, ox + x, y, c)
    end
  end
  -- kerikil
  local px, py = 3 + math.floor(hash(seed, 1, 7) * 8), 4 + math.floor(hash(seed, 2, 7) * 8)
  put(img, ox + px, py, "d3"); put(img, ox + px + 1, py, "d4"); put(img, ox + px, py + 1, "d1"); put(img, ox + px + 1, py + 1, "d1")
  local qx, qy = 2 + math.floor(hash(seed, 3, 9) * 10), 2 + math.floor(hash(seed, 4, 9) * 10)
  put(img, ox + qx, qy, "d1"); put(img, ox + qx + 1, qy, "d1")
end
local function grassTop(img, ox, seed)
  for x = 0, T - 1 do
    local tuft = hash(x, 0, seed) > 0.55
    put(img, ox + x, 0, tuft and "g4" or "g3")
    put(img, ox + x, 1, "g3"); put(img, ox + x, 2, hash(x, 2, seed) > 0.7 and "g3" or "g2")
    put(img, ox + x, 3, "g2"); put(img, ox + x, 4, "g1")
    local drip = 5 + math.floor(hash(x, 5, seed) * 3)
    for y = 5, drip - 1 do put(img, ox + x, y, "g1") end
    put(img, ox + x, drip, "g0")
  end
  for _, x in ipairs({ 2, 7, 11 }) do put(img, ox + x, 1, "g4") end
  -- bunga kecil (pink/kuning) dan jamur bercahaya
  local fx = 1 + math.floor(hash(seed, 9, 3) * 12)
  put(img, ox + fx, 0, hash(seed, 8, 3) > 0.5 and "pk2" or "o4"); put(img, ox + fx, 1, "g2")
  if hash(seed, 7, 5) > 0.5 then local mx = 2 + math.floor(hash(seed, 6, 5) * 10); put(img, ox + mx, 1, "glow"); put(img, ox + mx + 1, 1, "m3"); put(img, ox + mx, 2, "m4") end
end
local function edgeLeft(img, ox, y0) for y = y0 or 0, T - 1 do put(img, ox, y, "ink2"); if y % 3 ~= 0 then put(img, ox + 1, y, "d1") end end end
local function edgeRight(img, ox, y0) for y = y0 or 0, T - 1 do put(img, ox + T - 1, y, "ink2"); if y % 3 ~= 1 then put(img, ox + T - 2, y, "d1") end end end
local function bevel(img, ox, light, mid, dark, deep)
  rect(img, ox, 0, T, T, mid)
  for i = 0, T - 1 do put(img, ox + i, 0, light); put(img, ox, i, light); put(img, ox + i, T - 1, deep); put(img, ox + T - 1, i, deep) end
  for i = 1, T - 2 do put(img, ox + i, T - 2, dark); put(img, ox + T - 2, i, dark) end
end

do
  local img = Image(T * #TILE_NAMES, T, ColorMode.RGB)
  local function at(name) for i, n in ipairs(TILE_NAMES) do if n == name then return (i - 1) * T end end end
  -- tanah + rumput
  for _, n in ipairs({ "grass_top", "grass_left", "grass_right", "grass_single" }) do
    local ox = at(n); dirt(img, ox, ox + 3); grassTop(img, ox, ox)
  end
  edgeLeft(img, at("grass_left"), 2); edgeRight(img, at("grass_right"), 2)
  edgeLeft(img, at("grass_single"), 2); edgeRight(img, at("grass_single"), 2)
  for _, n in ipairs({ "grass_left", "grass_single" }) do local ox = at(n); put(img, ox, 0, CLEAR); put(img, ox, 1, "g2"); put(img, ox + 1, 0, "g3") end
  for _, n in ipairs({ "grass_right", "grass_single" }) do local ox = at(n); put(img, ox + T - 1, 0, CLEAR); put(img, ox + T - 1, 1, "g2") end
  dirt(img, at("dirt"), 11); dirt(img, at("dirt_left"), 12); edgeLeft(img, at("dirt_left"))
  dirt(img, at("dirt_right"), 13); edgeRight(img, at("dirt_right"))
  do local ox = at("dirt_bottom"); dirt(img, ox, 14)
    for x = 0, T - 1 do put(img, ox + x, T - 1, "ink2"); put(img, ox + x, T - 2, "d1"); if hash(x, 1, 4) > 0.6 then put(img, ox + x, T - 3, "d1") end end
    put(img, ox + 4, T - 1, "g1"); put(img, ox + 10, T - 1, "g1") end
  do local ox = at("dirt_alt"); dirt(img, ox, 15) -- batu terkubur + akar
    -- gugus kristal terkubur
    grid(img, ox + 3, 5, { "..W....", ".WLM.W.", ".LMD.LM", "LLMDLMD", "dDDdDDd" }, { W = "v4", L = "v3", M = "v2", D = "v1", d = "v0" })
    put(img, ox + 4, 6, "wh")
    line(img, ox + 10, 0, ox + 12, 5, "d1"); line(img, ox + 12, 5, ox + 11, 9, "d1") end
  -- batu altar '=' (oranye, berukir rune)
  do local ox = at("altar_stone")
    bevel(img, ox, "o4", "o2", "o1", "o0")
    for i = 1, T - 3 do put(img, ox + i, 1, "o3"); put(img, ox + 1, i, "o3") end
    for x = 2, 12 do for y = 2, 12 do if hash(x, y, 21) < 0.08 then put(img, ox + x, y, "o3") end end end
    -- rune: lingkaran + garis
    grid(img, ox + 4, 4, { ".RRR.", "R...R", "R.R.R", "R...R", ".RRR." }, { R = "o4" })
    put(img, ox + 6, 3, "o4"); put(img, ox + 6, 9, "o4")
    put(img, ox + 3, 12, "o0"); put(img, ox + 9, 11, "o1") end
  -- foam '~' (jamur empuk berbintik)
  do local ox = at("foam")
    rect(img, ox + 5, 9, 5, 6, "pk3"); rect(img, ox + 5, 9, 1, 6, "s3"); rect(img, ox + 9, 9, 1, 6, "s2")
    for y = 0, 9 do
      local half = math.floor(7.5 * math.sqrt(math.max(0, 1 - ((9 - y) / 9.5) ^ 2)) + 0.5)
      for x = 7 - half, 7 + half do put(img, ox + x, y + 1, y < 3 and "pk2" or (y > 7 and "pk0" or "pk1")) end
    end
    grid(img, ox + 2, 4, { "WW....W..", "W....WWW.", ".......W." }, { W = "pk3" })
    put(img, ox + 10, 3, "pk3"); put(img, ox + 4, 2, "pk3"); put(img, ox + 6, 2, "wh")
    for x = 0, T - 1 do if x < 5 or x > 9 then put(img, ox + x, T - 1, "g2"); if hash(x, 1, 34) > 0.5 then put(img, ox + x, T - 2, "g3") end end end end
  -- hazard '^' (semak duri merah)
  do local ox = at("hazard")
    rect(img, ox, 9, T, 6, "r0")
    for x = 0, T - 1 do if hash(x, 9, 41) > 0.4 then put(img, ox + x, 9, "r1") end end
    for _, sx in ipairs({ 1, 5, 9, 13 }) do
      local h = 6 + math.floor(hash(sx, 0, 42) * 3)
      for k = 0, h do
        local y = 9 - k
        local half = math.max(0, math.floor((h - k) / 3))
        for dx = -half, half do put(img, ox + sx + dx, y, k > h - 2 and "r3" or "r2") end
      end
      put(img, ox + sx, 9 - h, "r4"); put(img, ox + sx - 1, 9, "r1")
    end
    for x = 0, T - 1 do if hash(x, 12, 43) > 0.75 then put(img, ox + x, 12, "r1") end end
    for x = 0, T - 1 do put(img, ox + x, T - 1, "ink2") end end
  -- soket kosong / terisi
  for _, n in ipairs({ "socket_empty", "socket_filled" }) do
    local ox = at(n)
    rect(img, ox + 1, 10, 13, 5, "s1"); rect(img, ox + 1, 10, 13, 1, "s3"); rect(img, ox + 1, 14, 13, 1, "s0")
    rect(img, ox + 3, 6, 9, 4, "s2"); rect(img, ox + 3, 6, 9, 1, "s4")
    disc(img, ox + 7, 5, 3.5, "v1"); disc(img, ox + 7, 5, 2.5, "v0")
    put(img, ox + 4, 12, "v3"); put(img, ox + 10, 12, "v3"); put(img, ox + 7, 12, "v2")
    if n == "socket_filled" then
      grid(img, ox + 5, 0, { "..W..", ".WLM.", "WLLMD", ".LMD.", "..D.." }, RM)
      put(img, ox + 6, 1, "wh"); put(img, ox + 4, 12, "c3"); put(img, ox + 10, 12, "c3"); put(img, ox + 7, 12, "c4")
    end
  end
  -- jembatan glitch: tertutup = garis putus-putus, terbuka = papan kristal ungu
  do local ox = at("bridge_closed")
    for x = 0, T - 1 do if x % 4 < 2 then put(img, ox + x, 2, "v4"); put(img, ox + x, 3, "v2"); put(img, ox + x, 8, "v3") end end
    for y = 2, 8 do if y % 3 == 0 then put(img, ox, y, "v4"); put(img, ox + T - 1, y, "v4") end end
    put(img, ox + 7, 5, "v3") end
  do local ox = at("bridge_open")
    rect(img, ox, 2, T, 7, "v2"); rect(img, ox, 2, T, 1, "v4"); rect(img, ox, 3, T, 1, "v3"); rect(img, ox, 8, T, 1, "v0"); rect(img, ox, 7, T, 1, "v1")
    for x = 0, T - 1, 5 do put(img, ox + x, 4, "v4"); put(img, ox + x + 1, 5, "v3") end
    for x = 0, T - 1 do if hash(x, 6, 51) > 0.8 then put(img, ox + x, 6, "c3") end end end
  -- segel: tertutup = tirai energi berrune; terbuka = sisa titik
  do local ox = at("seal_closed")
    rect(img, ox + 3, 0, 9, T, "v1"); rect(img, ox + 4, 0, 7, T, "v2")
    for y = 0, T - 1 do put(img, ox + 3, y, "v0"); put(img, ox + 11, y, "v0"); if y % 4 == 0 then put(img, ox + 5, y, "v4") end; if y % 4 == 2 then put(img, ox + 9, y, "v3") end end
    grid(img, ox + 5, 5, { ".V.", "VVV", ".V." }, { V = "v4" }) end
  do local ox = at("seal_open")
    for y = 0, T - 1, 3 do put(img, ox + 7, y, "v1") end
    put(img, ox + 3, T - 1, "v1"); put(img, ox + 11, T - 1, "v1") end
  local spr = newSprite(img.width, T, "tiles")
  setFrames(spr, { img }, 1)
  export(spr, "tiles")
end

-- =====================================================================
-- 4. ALTAR / RECEIVER (64x56, cahaya per keadaan)
-- =====================================================================
local LIGHT = {
  idle = { "v1", "v2", "v3" }, scan = { "c1", "c2", "c3" },
  accept = { "g2", "g3", "g4" }, reject = { "r1", "r2", "r3" },
}
local function stoneBlock(img, x, y, w, h, seed)
  rect(img, x, y, w, h, "s2")
  for j = y, y + h - 1 do for i = x, x + w - 1 do
    local n = hash(i, j, seed)
    if n < 0.08 then put(img, i, j, "s1") elseif n > 0.95 then put(img, i, j, "s3") end
  end end
  rect(img, x, y, w, 1, "s3"); rect(img, x, y + h - 1, w, 1, "s0"); rect(img, x + w - 1, y, 1, h, "s1")
end
local function altarFrame(light, phase)
  local img = Image(64, 56, ColorMode.RGB)
  local L = LIGHT[light]
  -- dinding dalam (gelap, semi transparan terasa)
  rect(img, 7, 12, 50, 40, "v0")
  for y = 12, 51 do for x = 7, 56 do if bayer(x, y) < (y - 12) / 80 then put(img, x, y, "ink2") end end end
  -- lingkaran rune di dinding dalam
  local cx, cy = 32, 30
  for a = 0, 47 do
    local t = a / 48 * math.pi * 2
    put(img, math.floor(cx + math.cos(t) * 11 + 0.5), math.floor(cy + math.sin(t) * 11 + 0.5), (a + phase) % 6 < 3 and L[2] or L[1])
  end
  for a = 0, 5 do
    local t = a / 6 * math.pi * 2 + phase * 0.2
    put(img, math.floor(cx + math.cos(t) * 7 + 0.5), math.floor(cy + math.sin(t) * 7 + 0.5), L[3])
  end
  disc(img, cx, cy, 2.2, L[2]); put(img, cx, cy, L[3])
  -- sorot scan turun
  if light == "scan" then
    local sy = 14 + (phase * 9) % 36
    for x = 9, 54 do if (x + phase) % 3 ~= 0 then put(img, x, sy, "c3") end; put(img, x, sy + 1, "c1") end
  end
  if light == "accept" or light == "reject" then
    for y = 14, 49 do for x = 9, 54 do if bayer(x, y) < 0.12 + 0.08 * (phase % 2) then put(img, x, y, L[1]) end end end
  end
  -- pilar kiri/kanan (blok batu)
  for i = 0, 4 do stoneBlock(img, 0, 12 + i * 8, 8, 8, i); stoneBlock(img, 56, 12 + i * 8, 8, 8, i + 9) end
  -- alas
  stoneBlock(img, 0, 52, 64, 4, 30)
  -- ambang atas + atap segitiga
  stoneBlock(img, 0, 6, 64, 7, 40)
  for k = 0, 5 do rect(img, 10 + k * 4, 5 - k, 44 - k * 8, 1, k == 5 and "s4" or "s3") end
  -- lampu rune di ambang
  for i = 0, 4 do
    local lx = 8 + i * 11
    rect(img, lx + 1, 8, 4, 3, "s0")
    put(img, lx + 2, 9, L[3]); put(img, lx + 3, 9, L[2]); put(img, lx + 2, 8, L[2])
  end
  -- kristal puncak
  for i = 0, 4 do
    local ry = 15 + i * 8
    put(img, 3, ry, L[2]); put(img, 4, ry + 1, L[3]); put(img, 3, ry + 2, L[2])
    put(img, 60, ry, L[2]); put(img, 59, ry + 1, L[3]); put(img, 60, ry + 2, L[2])
  end
  -- motes melayang
  for k = 0, 5 do
    local mx = 12 + math.floor(hash(k, 1, 90) * 40)
    local my = 46 - ((math.floor(hash(k, 2, 90) * 30) + phase * 3) % 32)
    put(img, mx, my, L[3])
  end
  grid(img, 28, 0, { "...W...", "..WLM..", ".WLLMD.", "WWLLMMD" }, { W = L[3], L = L[2], M = L[1], D = "ink2" })
  -- lumut + sulur menggantung (khas hutan)
  for x = 0, 63 do if hash(x, 6, 60) > 0.35 then put(img, x, 6, "g3") end; if hash(x, 7, 60) > 0.7 then put(img, x, 7, "g2") end end
  for _, vx in ipairs({ 3, 14, 47, 60 }) do
    local len = 4 + math.floor(hash(vx, 0, 61) * 9)
    for y = 13, 13 + len do put(img, vx, y, y % 3 == 0 and "g3" or "g1") end
    put(img, vx + 1, 13 + len - 1, "g2")
  end
  for x = 0, 63 do if hash(x, 52, 62) > 0.6 then put(img, x, 51, "g2") end end
  outline(img)
  return img
end

do
  local frames, dur = {}, {}
  local function add(l, p, d) frames[#frames + 1] = altarFrame(l, p); dur[#dur + 1] = d end
  add("idle", 0, 0.3); add("idle", 3, 0.3)
  for p = 0, 3 do add("scan", p, 0.09) end
  add("accept", 0, 0.15); add("accept", 1, 0.15)
  add("reject", 0, 0.12); add("reject", 1, 0.12)
  local spr = newSprite(64, 56, "altar")
  setFrames(spr, frames, dur)
  tag(spr, 1, 2, "idle"); tag(spr, 3, 6, "scan"); tag(spr, 7, 8, "accept"); tag(spr, 9, 10, "reject")
  export(spr, "altar")
end

-- =====================================================================
-- 5. LATAR (480x270 art = 960x540 game), 3 layer parallax
-- =====================================================================
local BW, BH = 480, 270
local function sky()
  local img = Image(BW, BH, ColorMode.RGB)
  local bands = { "n0", "n1", "n2", "n3", "n4", "n5", "n6" }
  for y = 0, BH - 1 do
    local t = y / (BH * 0.8) * (#bands - 1)
    local i = math.min(#bands - 1, math.floor(t))
    local f = math.max(0, (t - i - 0.55) / 0.45)
    for x = 0, BW - 1 do
      local c = bands[i + 1]
      if i + 2 <= #bands and bayer(x, y) < f then c = bands[i + 2] end
      put(img, x, y, c)
    end
  end
  -- bintang (lebih rapat di atas)
  for k = 0, 260 do
    local x = math.floor(hash(k, 1, 80) * BW)
    local y = math.floor(hash(k, 2, 80) ^ 1.8 * 150)
    put(img, x, y, hash(k, 3, 80) > 0.7 and "star" or "v3")
    if hash(k, 4, 80) > 0.95 then put(img, x - 1, y, "v3"); put(img, x + 1, y, "v3"); put(img, x, y - 1, "v3"); put(img, x, y + 1, "v3") end
  end
  -- bulan besar + halo dither
  local mx, my, mr = 370, 62, 26
  for j = my - mr - 14, my + mr + 14 do for i = mx - mr - 14, mx + mr + 14 do
    local d = math.sqrt((i - mx) ^ 2 + (j - my) ^ 2)
    if d > mr and d < mr + 14 and bayer(i, j) < (1 - (d - mr) / 14) * 0.5 then put(img, i, j, "n3") end
  end end
  disc(img, mx, my, mr, "moon")
  for _, c in ipairs({ { -8, -6, 5 }, { 9, 4, 7 }, { -5, 12, 3 }, { 12, -12, 3 } }) do disc(img, mx + c[1], my + c[2], c[3], "moon2") end
  for j = my - mr, my + mr do for i = mx, mx + mr do
    if (i - mx) ^ 2 + (j - my) ^ 2 <= mr * mr and (i - mx - 10) ^ 2 + (j - my + 4) ^ 2 > (mr + 2) ^ 2 and bayer(i, j) < 0.5 then put(img, i, j, "moon2") end
  end end
  -- awan tipis pink/ungu
  for _, cl in ipairs({ { 70, 120, 90 }, { 230, 98, 70 }, { 420, 140, 80 }, { 150, 160, 60 } }) do
    for j = 0, 5 do for i = 0, cl[3] do
      local x = cl[1] + i - cl[3] // 2 + j * 3
      local edge = math.abs(i - cl[3] / 2) / (cl[3] / 2)
      if bayer(x, cl[2] + j) < (1 - edge) * (j < 2 and 0.9 or 0.5) then put(img, x, cl[2] + j, j < 2 and "n5" or "n4") end
    end end
  end
  return img
end
local function ridge(img, base, amp, seed, c, cTop, f1, f2)
  for x = 0, BW - 1 do
    local h = base - amp * (0.55 * math.sin(x * f1 + seed) + 0.3 * math.sin(x * f2 + seed * 2.3) + 0.15 * math.sin(x * 0.11 + seed))
    h = math.floor(h)
    for y = h, BH - 1 do put(img, x, y, c) end
    put(img, x, h, cTop); if hash(x, 0, seed) > 0.5 then put(img, x, h + 1, cTop) end
  end
end
local function island(img, cx, cy, w, seed)
  for i = -w, w do
    local depth = math.floor((1 - (i / w) ^ 2) * w * 0.9 * (0.7 + 0.3 * hash(i, 0, seed)))
    for j = 0, depth do put(img, cx + i, cy + j, j < 2 and "f3" or "f1") end
    put(img, cx + i, cy - 1, "f2")
  end
  -- air terjun kecil
  local wx = cx + math.floor(w * 0.4)
  for j = 1, w * 2 do if bayer(wx, cy + j) < 0.8 - j / (w * 3) then put(img, wx, cy + j, "k3") end end
  -- pohon mungil
  disc(img, cx - w * 0.3, cy - 4, 3.5, "f2"); disc(img, cx + w * 0.1, cy - 3, 2.5, "f2")
end
local function farLayer()
  local img = Image(BW, BH, ColorMode.RGB)
  ridge(img, 158, 44, 1.7, "f2", "f3", 0.018, 0.047)
  -- kastil di puncak jauh
  local kx, ky = 118, 120
  rect(img, kx, ky, 22, 40, "f1"); rect(img, kx - 6, ky + 10, 6, 30, "f1"); rect(img, kx + 22, ky + 6, 6, 34, "f1")
  for i = 0, 6 do rect(img, kx + 2 * i - (i % 2) * 2 + 4, ky - 18 + i, 1, 1, "f1") end
  for k = 0, 8 do rect(img, kx + 11 - k, ky - 10 + k, 2 * k + 1, 1, "f1") end
  for k = 0, 5 do rect(img, kx - 3 - k, ky + 4 + k, 2 * k + 1, 1, "f1"); rect(img, kx + 25 - k, ky + k, 2 * k + 1, 1, "f1") end
  rect(img, kx + 10, ky - 18, 1, 8, "f1"); put(img, kx + 11, ky - 18, "pk2"); put(img, kx + 12, ky - 17, "pk2")
  for _, w in ipairs({ { kx + 6, ky + 8 }, { kx + 14, ky + 14 }, { kx - 4, ky + 18 }, { kx + 24, ky + 14 } }) do put(img, w[1], w[2], "fly"); put(img, w[1], w[2] + 1, "o3") end
  island(img, 250, 96, 18, 3); island(img, 330, 150, 11, 5); island(img, 440, 108, 14, 7)
  ridge(img, 188, 26, 4.1, "f1", "f2", 0.026, 0.061)
  ridge(img, 210, 14, 7.3, "f0", "f1", 0.034, 0.09)
  return img
end
local function midLayer()
  local img = Image(BW, BH, ColorMode.RGB)
  -- barisan pohon (mahkota bulat bertumpuk)
  local x = -6
  local i = 0
  while x < BW + 10 do
    local r = 10 + math.floor(hash(i, 1, 70) * 9)
    local base = 200 + math.floor(hash(i, 2, 70) * 18)
    rect(img, x - 1, base, 3, BH - base, "t0")
    disc(img, x, base - r * 0.6, r, "t1")
    disc(img, x - r * 0.3, base - r * 0.9, r * 0.6, "t2")
    put(img, math.floor(x - r * 0.4), math.floor(base - r * 1.2), "t3")
    x = x + r + 4 + math.floor(hash(i, 3, 70) * 8)
    i = i + 1
  end
  -- tepi atas mahkota yang lebih terang (dither)
  for yy = 0, BH - 1 do for xx = 0, BW - 1 do
    if pc.rgbaA(get(img, xx, yy)) > 0 and pc.rgbaA(get(img, xx, yy - 2)) == 0 and get(img, xx, yy) == COL.t1 and bayer(xx, yy) < 0.5 then put(img, xx, yy, "t2") end
  end end
  rect(img, 0, 228, BW, BH - 228, "t0")
  for xx = 0, BW - 1 do if hash(xx, 228, 71) > 0.5 then put(img, xx, 227, "t0") end end
  -- jamur bercahaya di dasar hutan
  for k = 0, 22 do
    local mx = math.floor(hash(k, 1, 72) * BW)
    local my = 226 + math.floor(hash(k, 2, 72) * 30)
    local c = hash(k, 3, 72) > 0.5 and "glow" or "pk2"
    put(img, mx, my, "m4"); put(img, mx - 1, my - 1, c); put(img, mx, my - 1, c); put(img, mx + 1, my - 1, c); put(img, mx, my - 2, c)
    for j = -3, 1 do for i = -3, 3 do if bayer(mx + i, my + j) < 0.18 and pc.rgbaA(get(img, mx + i, my + j)) > 0 and get(img, mx + i, my + j) == COL.t0 then put(img, mx + i, my + j, "t2") end end end
  end
  -- kunang-kunang
  for k = 0, 40 do
    local fx, fy = math.floor(hash(k, 5, 73) * BW), 150 + math.floor(hash(k, 6, 73) * 110)
    put(img, fx, fy, "fly")
    if hash(k, 7, 73) > 0.6 then put(img, fx + 1, fy, "o3") end
  end
  return img
end

do
  local spr = Sprite(BW, BH, ColorMode.RGB)
  palette(spr)
  local layers = { { "sky", sky() }, { "far", farLayer() }, { "mid", midLayer() } }
  spr.layers[1].name = "sky"
  spr:newCel(spr.layers[1], 1, layers[1][2], Point(0, 0))
  for k = 2, 3 do
    local l = spr:newLayer(); l.name = layers[k][1]
    spr:newCel(l, 1, layers[k][2], Point(0, 0))
  end
  spr:saveAs(SRC .. "background.aseprite")
  for _, l in ipairs(layers) do l[2]:saveAs(OUT .. "bg_" .. l[1] .. ".png") end
  local flat = Image(BW, BH, ColorMode.RGB)
  for _, l in ipairs(layers) do flat:drawImage(l[2], Point(0, 0)) end
  flat:saveAs(OUT .. "bg_flat.png")
  spr:close()
end

print("Fragile Delivery art: selesai -> " .. OUT)
