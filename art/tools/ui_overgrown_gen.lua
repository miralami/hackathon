--[[
ui_overgrown_gen.lua  (Aseprite 1.3, Lua 5.4)
---------------------------------------------
Generator prosedural 100% kode (tanpa menempel gambar AI) untuk seluruh aset UI
"Chaos But Proper" Fragile Delivery (512x329 px, latar transparan + 21 named Slices):
  - hud_bar (Relic Vessel berakar + bilah fraktur 4-notch), stage_plaque
  - bark_panel (9-slice batu berlumut + serat kayu gelap), scroll (perkamen + roller kayu)
  - socket_empty, socket_filled (mutiara ungu-es), ability_frame
  - keycap_stone, arrow_left, arrow_right, cursor_shard
  - root_border_h, hanging_moss
  - seal_gold, seal_rune, seal_stone, shrine_pedestal, thorn_corner
  - icon_double_jump, icon_dash, icon_warning (pengganti icons.png)

Jalankan di Aseprite: File > Scripts > ui_overgrown_gen
Atau mode batch:
  aseprite -b --script-param out=art/export/ui_overgrown.png --script-param ase=art/export/ui_overgrown.aseprite --script art/tools/ui_overgrown_gen.lua
]]

local floor, ceil, sqrt, sin, cos, abs, max, min, pi =
  math.floor, math.ceil, math.sqrt, math.sin, math.cos, math.abs, math.max, math.min, math.pi
local atan = math.atan

local W, H = 512, 329
local OUT = { 17, 19, 26 }

-- Palet ramp 5 warna (gelap -> terang), serasi dengan forest_sheet_ref.lua & crystal_relic.png
local R = {
  stone = { { 42, 48, 52 }, { 64, 74, 74 }, { 92, 108, 100 }, { 126, 144, 130 }, { 164, 180, 162 } },
  slate = { { 28, 36, 40 }, { 42, 54, 56 }, { 60, 76, 74 }, { 84, 102, 96 }, { 114, 132, 122 } },
  bark  = { { 28, 20, 18 }, { 46, 32, 24 }, { 68, 48, 34 }, { 96, 68, 46 }, { 128, 94, 62 } },
  wood  = { { 36, 24, 18 }, { 56, 38, 26 }, { 80, 56, 36 }, { 110, 78, 50 }, { 142, 106, 68 } },
  root  = { { 34, 22, 18 }, { 58, 38, 28 }, { 88, 58, 40 }, { 122, 82, 54 }, { 156, 112, 74 } },
  moss  = { { 20, 44, 24 }, { 36, 72, 32 }, { 60, 108, 38 }, { 96, 148, 48 }, { 146, 188, 72 } },
  leaf  = { { 16, 42, 30 }, { 28, 74, 42 }, { 46, 114, 52 }, { 80, 156, 62 }, { 134, 198, 86 } },
  gold  = { { 78, 48, 18 }, { 138, 92, 28 }, { 196, 144, 44 }, { 234, 196, 82 }, { 255, 240, 162 } },
  paper = { { 148, 114, 78 }, { 184, 148, 106 }, { 216, 186, 140 }, { 236, 212, 168 }, { 248, 232, 196 } },
  pearl = { { 66, 62, 106 }, { 108, 102, 162 }, { 154, 152, 214 }, { 200, 206, 244 }, { 238, 246, 255 } },
  red   = { { 70, 10, 26 }, { 132, 18, 42 }, { 196, 36, 58 }, { 240, 86, 98 }, { 255, 182, 182 } },
}

-- ---------------------------------------------------------------- kanvas (nil = transparan)
local canvas = {}
local function cget(x, y)
  if x < 0 or y < 0 or x >= W or y >= H then return nil end
  return canvas[y * W + x + 1]
end
local function cset(x, y, c)
  if x < 0 or y < 0 or x >= W or y >= H then return end
  canvas[y * W + x + 1] = c
end
local function cclear(x, y)
  if x < 0 or y < 0 or x >= W or y >= H then return end
  canvas[y * W + x + 1] = nil
end

-- ---------------------------------------------------------------- noise deterministik
local function hash(x, y, s)
  local n = floor(x) * 374761393 + floor(y) * 668265263 + floor(s or 0) * 982451653
  n = (n ~ (n >> 13)) * 1274126177
  n = n ~ (n >> 16)
  return (n & 0xffff) / 65535
end
local function vnoise(x, y, sc, s)
  local fx, fy = x / sc, y / sc
  local x0, y0 = floor(fx), floor(fy)
  local tx, ty = fx - x0, fy - y0
  tx = tx * tx * (3 - 2 * tx)
  ty = ty * ty * (3 - 2 * ty)
  local a, b = hash(x0, y0, s), hash(x0 + 1, y0, s)
  local c, d = hash(x0, y0 + 1, s), hash(x0 + 1, y0 + 1, s)
  local top, bot = a + (b - a) * tx, c + (d - c) * tx
  return top + (bot - top) * ty
end

-- ---------------------------------------------------------------- mask & primitif bentuk
local function K(x, y) return (y + 2048) * 8192 + (x + 2048) end
local Mask = {}
Mask.__index = Mask
local function M() return setmetatable({ s = {}, pts = {} }, Mask) end
function Mask:add(x, y, v)
  x = floor(x); y = floor(y)
  local k = K(x, y)
  if self.s[k] == nil then self.pts[#self.pts + 1] = { x, y } end
  if v == nil then v = true end
  self.s[k] = v
end
function Mask:del(x, y) local k = K(floor(x), floor(y)); if self.s[k] then self.s[k] = false end end
function Mask:has(x, y) local v = self.s[K(x, y)]; return v ~= nil and v ~= false end
function Mask:each(f)
  for i = 1, #self.pts do
    local p = self.pts[i]
    local v = self.s[K(p[1], p[2])]
    if v then f(p[1], p[2], v) end
  end
end
function Mask:merge(o) o:each(function(x, y, v) self:add(x, y, v) end); return self end
function Mask:cut(o) o:each(function(x, y) self:del(x, y) end); return self end
function Mask:bbox()
  local x0, y0, x1, y1 = 1e9, 1e9, -1e9, -1e9
  self:each(function(x, y) x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y) end)
  return x0, y0, x1, y1
end

local function mRect(x, y, w, h)
  local m = M()
  for j = floor(y), floor(y + h) - 1 do
    for i = floor(x), floor(x + w) - 1 do m:add(i, j) end
  end
  return m
end
local function mRoundRect(x, y, w, h, r)
  local m = M()
  for j = floor(y), floor(y + h) - 1 do
    for i = floor(x), floor(x + w) - 1 do
      local dx = max(0, max(x + r - (i + 0.5), (i + 0.5) - (x + w - r)))
      local dy = max(0, max(y + r - (j + 0.5), (j + 0.5) - (y + h - r)))
      if dx * dx + dy * dy <= r * r + 0.25 then m:add(i, j) end
    end
  end
  return m
end
local function mEllipse(cx, cy, rx, ry)
  local m = M()
  for y = floor(cy - ry) - 1, ceil(cy + ry) do
    for x = floor(cx - rx) - 1, ceil(cx + rx) do
      local dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
      if dx * dx + dy * dy <= 1 then m:add(x, y) end
    end
  end
  return m
end
local function mPoly(P)
  local m = M()
  local x0, y0, x1, y1 = 1e9, 1e9, -1e9, -1e9
  for _, p in ipairs(P) do x0 = min(x0, p[1]); y0 = min(y0, p[2]); x1 = max(x1, p[1]); y1 = max(y1, p[2]) end
  for y = floor(y0), ceil(y1) do
    for x = floor(x0), ceil(x1) do
      local px, py, inside, j = x + 0.5, y + 0.5, false, #P
      for i = 1, #P do
        local xi, yi, xj, yj = P[i][1], P[i][2], P[j][1], P[j][2]
        if ((yi > py) ~= (yj > py)) and (px < (xj - xi) * (py - yi) / (yj - yi) + xi) then inside = not inside end
        j = i
      end
      if inside then m:add(x, y) end
    end
  end
  return m
end
local function mDiamond(cx, cy, rx, ry)
  ry = ry or rx
  return mPoly({ { cx, cy - ry }, { cx + rx, cy }, { cx, cy + ry }, { cx - rx, cy } })
end
local function mCap(x0, y0, x1, y1, r0, r1, into)
  local m = into or M()
  r1 = r1 or r0
  local rm = max(r0, r1)
  local vx, vy = x1 - x0, y1 - y0
  local ll = vx * vx + vy * vy
  for y = floor(min(y0, y1) - rm) - 1, ceil(max(y0, y1) + rm) + 1 do
    for x = floor(min(x0, x1) - rm) - 1, ceil(max(x0, x1) + rm) + 1 do
      local px, py = x + 0.5 - x0, y + 0.5 - y0
      local t = ll > 0 and max(0, min(1, (px * vx + py * vy) / ll)) or 0
      local dx, dy = px - vx * t, py - vy * t
      local r = r0 + (r1 - r0) * t
      if dx * dx + dy * dy <= r * r + 0.05 then m:add(x, y) end
    end
  end
  return m
end
local function bez(p0, p1, p2, p3, t)
  local u = 1 - t
  local a, b, c, d = u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t
  return a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1], a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2]
end
local function mBez(p0, p1, p2, p3, r0, r1, steps)
  local m = M()
  steps = steps or 18
  local px, py = bez(p0, p1, p2, p3, 0)
  for i = 1, steps do
    local t = i / steps
    local x, y = bez(p0, p1, p2, p3, t)
    mCap(px, py, x, y, r0 + (r1 - r0) * (i - 1) / steps, r0 + (r1 - r0) * t, m)
    px, py = x, y
  end
  return m
end
local function line(o, x0, y0, x1, y1, c, onlyInside)
  x0, y0, x1, y1 = floor(x0), floor(y0), floor(x1), floor(y1)
  local dx, dy = abs(x1 - x0), -abs(y1 - y0)
  local sx, sy = x0 < x1 and 1 or -1, y0 < y1 and 1 or -1
  local err = dx + dy
  while true do
    if not onlyInside or o:has(x0, y0) then o:add(x0, y0, c) end
    if x0 == x1 and y0 == y1 then break end
    local e2 = 2 * err
    if e2 >= dy then err = err + dy; x0 = x0 + sx end
    if e2 <= dx then err = err + dx; y0 = y0 + sy end
  end
end

-- ---------------------------------------------------------------- shading & commit
local function shade(o, m, ramp, opt)
  opt = opt or {}
  local n = #ramp
  local base = opt.base or 3
  local hi, lo = opt.hi or 1, opt.lo or 1
  local nz, ns, sd = opt.noise or 0.2, opt.ns or 4, opt.seed or 1
  local x0, y0, x1, y1 = m:bbox()
  local cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
  local w, h = max(1, x1 - x0 + 1), max(1, y1 - y0 + 1)
  m:each(function(x, y)
    local l = base
    if not m:has(x, y - 1) then l = l + hi
    elseif opt.rim2 and not m:has(x, y - 2) then l = l + 1 end
    if opt.left and not m:has(x - 1, y) then l = l + 1 end
    if not m:has(x + 1, y) then l = l - lo end
    if not m:has(x, y + 1) then l = l - lo end
    if opt.grad then
      local v = (x - cx) / w * (opt.gx or 0.9) + (y - cy) / h * (opt.gy or 0.9)
      if v > 0.28 then l = l - 1 elseif v < -0.35 then l = l + 1 end
    end
    if nz > 0 then
      local v = vnoise(x, y, ns, sd)
      if v > 1 - nz then l = l + 1 elseif v < nz then l = l - 1 end
    end
    if opt.speck and hash(x, y, sd + 19) < opt.speck then l = l - 1 end
    if l < 1 then l = 1 elseif l > n then l = n end
    o:add(x, y, ramp[l])
  end)
end

local D4 = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }
local function commit(o, ol)
  if ol ~= false then
    local oc = ol or OUT
    local e = M()
    o:each(function(x, y)
      for _, d in ipairs(D4) do
        local nx, ny = x + d[1], y + d[2]
        if not o:has(nx, ny) then e:add(nx, ny) end
      end
    end)
    e:each(function(x, y) cset(x, y, oc) end)
  end
  o:each(function(x, y, c) cset(x, y, c) end)
end

-- Daun piksel organik berlapis & rumpun lumut
local function leafAt(o, cx, cy, ang, len, wid, ramp, sd)
  ramp = ramp or R.leaf
  local m = M()
  local ca, sa = cos(ang), sin(ang)
  for t = 0, len, 0.45 do
    local u = t / len
    local r = wid * sin(u * pi)
    local lx, ly = cx + ca * t, cy + sa * t
    for s = -r, r, 0.5 do
      m:add(lx - sa * s, ly + ca * s)
    end
  end
  shade(o, m, ramp, { base = 3, hi = 1, lo = 1, noise = 0.25, ns = 3, seed = sd or 7 })
end

local function mossCluster(x0, y0, count, spreadX, spreadY, sd)
  local o = M()
  for i = 1, count do
    local lx = x0 + (hash(i, 1, sd) - 0.5) * spreadX
    local ly = y0 + (hash(i, 2, sd) - 0.5) * spreadY
    local ang = (hash(i, 3, sd) - 0.5) * pi * 1.8
    local len = 4 + hash(i, 4, sd) * 5
    local wid = 1.6 + hash(i, 5, sd) * 1.4
    leafAt(o, lx, ly, ang, len, wid, i % 2 == 0 and R.moss or R.leaf, sd + i * 7)
  end
  commit(o)
end

local function drawRoot(p0, p1, p2, p3, r0, r1, sd)
  local o = M()
  local m = mBez(p0, p1, p2, p3, r0, r1, 24)
  shade(o, m, R.root, { base = 3, hi = 1, lo = 1, left = true, noise = 0.24, ns = 3, seed = sd })
  commit(o)
end

-- ================================================================= 1. HUD BAR (4, 4, 309, 68)
local function drawHudBar(ox, oy)
  local vcx, vcy = ox + 36, oy + 36
  -- Bar batu runcing memanjang dengan 3 notch (membagi 4 segmen!)
  local bar = M()
  -- Rel atas & bawah + ujung tombak kanan
  local outer = mPoly({
    { ox + 58, oy + 21 }, { ox + 292, oy + 21 }, { ox + 308, oy + 36 },
    { ox + 292, oy + 52 }, { ox + 58, oy + 52 },
  })
  local hole = mPoly({
    { ox + 63, oy + 28 }, { ox + 287, oy + 28 }, { ox + 295, oy + 36 },
    { ox + 287, oy + 45 }, { ox + 63, oy + 45 },
  })
  outer:cut(hole)
  -- 3 gigi notch batu pada 25%, 50%, 75% (x = 63 + 226*{0.25,0.5,0.75})
  for _, frac in ipairs({ 0.25, 0.5, 0.75 }) do
    local nx = floor(ox + 63 + 226 * frac)
    outer:merge(mPoly({ { nx - 4, oy + 27 }, { nx + 4, oy + 27 }, { nx, oy + 32 } }))
    outer:merge(mPoly({ { nx - 4, oy + 46 }, { nx + 4, oy + 46 }, { nx, oy + 41 } }))
  end
  shade(bar, outer, R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.22, ns = 4, seed = 11 })
  -- Retakan kecil batu di rel
  for _, cx in ipairs({ ox + 98, ox + 158, ox + 236 }) do
    line(bar, cx, oy + 22, cx + 2, oy + 26, R.stone[1], true)
    line(bar, cx + 18, oy + 47, cx + 16, oy + 51, R.stone[1], true)
  end
  commit(bar)

  -- Cincin batu luar Vessel + cincin emas dalam + 4 segitiga kuningan N/S/E/W
  local ring = M()
  local sRing = mEllipse(vcx, vcy, 31, 31)
  sRing:cut(mEllipse(vcx, vcy, 23, 23))
  shade(ring, sRing, R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.26, ns = 4, seed = 17 })
  local gRing = mEllipse(vcx, vcy, 25, 25)
  gRing:cut(mEllipse(vcx, vcy, 22, 22))
  shade(ring, gRing, R.gold, { base = 3, hi = 2, lo = 1, left = true, noise = 0.14, seed = 23 })
  -- 4 aksen segitiga emas
  local tris = {
    { { vcx, vcy - 29 }, { vcx - 4, vcy - 24 }, { vcx + 4, vcy - 24 } },
    { { vcx, vcy + 29 }, { vcx - 4, vcy + 24 }, { vcx + 4, vcy + 24 } },
    { { vcx - 29, vcy }, { vcx - 24, vcy - 4 }, { vcx - 24, vcy + 4 } },
    { { vcx + 29, vcy }, { vcx + 24, vcy - 4 }, { vcx + 24, vcy + 4 } },
  }
  for _, tp in ipairs(tris) do shade(ring, mPoly(tp), R.gold, { base = 4, hi = 1, lo = 1, noise = 0 }) end
  commit(ring)

  -- Akar gelap melengkung organik melilit Vessel (kiri & kanan) + menyambung ke rel atas/bawah bar
  drawRoot({ ox + 6, oy + 48 }, { ox + 2, oy + 20 }, { ox + 16, oy + 4 }, { ox + 46, oy + 7 }, 2.3, 1.5, 31)
  drawRoot({ ox + 40, oy + 7 }, { ox + 64, oy + 12 }, { ox + 78, oy + 24 }, { ox + 118, oy + 22 }, 1.9, 1.1, 33)
  drawRoot({ ox + 10, oy + 54 }, { ox + 36, oy + 68 }, { ox + 66, oy + 54 }, { ox + 150, oy + 50 }, 2.4, 1.1, 37)
  drawRoot({ ox + 50, oy + 14 }, { ox + 64, oy + 32 }, { ox + 54, oy + 54 }, { ox + 88, oy + 55 }, 2.0, 1.2, 41)
  drawRoot({ ox + 252, oy + 52 }, { ox + 274, oy + 57 }, { ox + 286, oy + 48 }, { ox + 294, oy + 43 }, 1.6, 0.9, 43)

  -- Rumpun lumut & daun segar melapisi atas Vessel & ujung kanan bar
  mossCluster(ox + 36, oy + 8, 9, 24, 7, 51)
  mossCluster(ox + 266, oy + 22, 15, 42, 9, 57)
  mossCluster(ox + 84, oy + 20, 5, 16, 6, 61)
  mossCluster(ox + 16, oy + 58, 4, 10, 8, 63)

  -- Pastikan rongga Vessel benar-benar transparan bersih
  for y = vcy - 22, vcy + 22 do
    for x = vcx - 22, vcx + 22 do
      if (x - vcx) ^ 2 + (y - vcy) ^ 2 <= 21.5 ^ 2 then cclear(x, y) end
    end
  end
end

-- ================================================================= 2. STAGE PLAQUE (317, 4, 107, 43)
local function drawStagePlaque(ox, oy)
  local o = M()
  local outer = mRoundRect(ox + 4, oy + 5, 99, 33, 5)
  shade(o, outer, R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.22, ns = 4, seed = 71 })
  local goldB = mRoundRect(ox + 9, oy + 9, 89, 25, 3)
  shade(o, goldB, R.gold, { base = 3, hi = 1, lo = 1, noise = 0.12, seed = 73 })
  local wood = mRect(ox + 12, oy + 12, 83, 19)
  -- Serat kayu horizontal gelap
  wood:each(function(x, y)
    local w = sin((y - oy) * 0.7 + vnoise(x, y, 7, 79) * 3)
    local l = w > 0.45 and 3 or (w < -0.45 and 1 or 2)
    o:add(x, y, R.bark[l])
  end)
  -- Paku emas sudut
  for _, p in ipairs({ { ox + 12, oy + 12 }, { ox + 94, oy + 12 }, { ox + 12, oy + 30 }, { ox + 94, oy + 30 } }) do
    shade(o, mDiamond(p[1], p[2], 3, 3), R.gold, { base = 4, noise = 0 })
  end
  commit(o)
  -- Sulur & lumut memeluk pinggir plakat
  drawRoot({ ox + 18, oy + 6 }, { ox + 32, oy + 1 }, { ox + 40, oy + 9 }, { ox + 46, oy + 13 }, 1.2, 0.8, 83)
  drawRoot({ ox + 64, oy + 36 }, { ox + 82, oy + 42 }, { ox + 96, oy + 33 }, { ox + 104, oy + 26 }, 1.2, 0.8, 89)
  mossCluster(ox + 82, oy + 6, 6, 22, 6, 97)
  mossCluster(ox + 26, oy + 36, 4, 14, 5, 101)
end

-- ================================================================= 3. BARK PANEL 9-SLICE (4, 76, 101, 100)
local function drawBarkPanel(ox, oy)
  local o = M()
  local outer = mRoundRect(ox + 5, oy + 5, 91, 90, 5)
  shade(o, outer, R.stone, { base = 3, hi = 1, lo = 1, left = true, rim2 = true, noise = 0.22, ns = 5, seed = 107 })
  -- Garis sambungan batu halus di tepi
  for _, sx in ipairs({ ox + 30, ox + 68 }) do
    line(o, sx, oy + 6, sx, oy + 14, R.stone[1], true)
    line(o, sx + 4, oy + 85, sx + 4, oy + 94, R.stone[1], true)
  end
  -- Garis celah gelap memisahkan batu dan lis emas dalam
  shade(o, mRoundRect(ox + 14, oy + 14, 73, 72, 2), { OUT }, { base = 1, hi = 0, lo = 0, noise = 0 })
  -- Lis emas dalam
  local gRect = mRoundRect(ox + 15, oy + 15, 71, 70, 2)
  shade(o, gRect, R.gold, { base = 3, hi = 1, lo = 1, left = true, noise = 0.1, seed = 109 })
  -- Interior kayu gelap berurat halus mengalir vertikal (tajam & kaya saat di-tile!)
  local inner = mRect(ox + 18, oy + 18, 65, 64)
  inner:each(function(x, y)
    local lx, ly = x - (ox + 18), y - (oy + 18)
    local warp = vnoise(lx, ly, 9, 113) * 3.8 + sin(ly * 0.14) * 1.4
    local grain = sin((lx * 0.95 + warp) * 1.1)
    local ring = sin(sqrt(((lx - 33) * 1.6) ^ 2 + ((ly - 30) * 0.38) ^ 2) * 0.65 + warp * 0.3)
    local v = grain * 0.65 + ring * 0.35
    local l = 2
    if v > 0.62 then l = 3 elseif v < -0.52 then l = 1 end
    if lx < 2 or ly < 2 then l = max(1, l - 1) end
    o:add(x, y, R.bark[l])
  end)
  -- Permata emas di sisi kiri & kanan bingkai batu
  shade(o, mDiamond(ox + 9, oy + 50, 4, 5), R.gold, { base = 4, hi = 1, lo = 1, noise = 0 })
  shade(o, mDiamond(ox + 91, oy + 50, 4, 5), R.gold, { base = 4, hi = 1, lo = 1, noise = 0 })
  commit(o)
  -- Rumpun lumut rimbun di sudut kanan-atas & kiri-bawah (persis referensi!)
  mossCluster(ox + 88, oy + 14, 14, 24, 24, 127)
  mossCluster(ox + 12, oy + 86, 13, 22, 24, 131)
end

-- ================================================================= 4. ANCIENT SCROLL (109, 76, 174, 93)
local function drawScroll(ox, oy)
  -- Badan kertas perkamen tua dengan tepi sedikit robek piksel
  local p = M()
  local body = mRect(ox + 18, oy + 15, 138, 63)
  -- Coakan kecil di tepi atas & bawah biar terasa kertas kuno
  for _, notch in ipairs({ { ox + 46, oy + 15 }, { ox + 88, oy + 15 }, { ox + 126, oy + 15 }, { ox + 64, oy + 77 }, { ox + 112, oy + 77 } }) do
    body:del(notch[1], notch[2]); body:del(notch[1] + 1, notch[2])
  end
  body:each(function(x, y)
    local lx, ly = x - (ox + 18), y - (oy + 15)
    local n = vnoise(lx, ly, 11, 149)
    local edgeDist = min(min(ly, 62 - ly), min(lx, 137 - lx) * 0.5)
    local l = 4
    if edgeDist < 5 then
      l = n < 0.55 and 3 or 4
      if ly <= 1 or ly >= 61 or lx <= 3 or lx >= 134 then l = 2 end
    elseif n < 0.14 then
      l = 3
    elseif n > 0.84 then
      l = 5
    end
    p:add(x, y, R.paper[l])
  end)
  commit(p)

  -- 2 Penggulung kayu berlumut + kenop emas di kiri & kanan
  for _, rx in ipairs({ ox + 6, ox + 154 }) do
    local r = M()
    local rod = mRoundRect(rx, oy + 10, 14, 73, 3)
    rod:each(function(x, y)
      local dx = (x - rx) / 13
      local l = dx < 0.25 and 4 or (dx < 0.55 and 3 or (dx < 0.8 and 2 or 1))
      if vnoise(x, y, 4, 157) < 0.3 then l = max(1, l - 1) end
      r:add(x, y, R.wood[l])
    end)
    -- Tutup kuningan atas & bawah
    shade(r, mRoundRect(rx - 1, oy + 6, 16, 6, 2), R.gold, { base = 3, hi = 2, lo = 1, noise = 0.1 })
    shade(r, mEllipse(rx + 7, oy + 4, 4, 3), R.gold, { base = 4, hi = 1, lo = 1, noise = 0 })
    shade(r, mRoundRect(rx - 1, oy + 81, 16, 6, 2), R.gold, { base = 3, hi = 1, lo = 1, noise = 0.1 })
    shade(r, mEllipse(rx + 7, oy + 88, 4, 3), R.gold, { base = 3, hi = 1, lo = 1, noise = 0 })
    commit(r)
  end
  -- Lumut & sulur kecil melilit kayu penggulung
  mossCluster(ox + 12, oy + 26, 5, 10, 14, 163)
  mossCluster(ox + 160, oy + 66, 6, 10, 18, 167)
  mossCluster(ox + 34, oy + 76, 4, 12, 8, 173)
  mossCluster(ox + 144, oy + 17, 4, 12, 8, 179)
end

-- ================================================================= 5. SOCKETS (mini altar/pedestal batu!), ABILITY FRAME, KEYCAPS, ARROWS, CURSOR
local function drawSocket(ox, oy, filled)
  local cx = ox + 14
  local o = M()
  -- Alas & badan patung soket batu mini (mirip stone_socket.png di dunia, bukan belah ketupat)
  shade(o, mRoundRect(cx - 10, oy + 20, 20, 6, 2), R.stone, { base = 2, hi = 1, lo = 1, left = true, noise = 0.2, seed = 181 })
  shade(o, mRoundRect(cx - 8, oy + 12, 16, 10, 2), R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.22, seed = 183 })
  -- Ceruk bundar gelap di tengah batu soket
  shade(o, mEllipse(cx, oy + 16, 4, 4), R.slate, { base = 1, hi = 0, lo = 1, noise = 0 })
  if filled then
    -- Kristal mutiara menyala terpasang di puncak & ceruk soket
    shade(o, mEllipse(cx, oy + 16, 3, 3), R.pearl, { base = 4, hi = 1, lo = 0, noise = 0 })
    local cry = mPoly({
      { cx, oy + 1 }, { cx + 5, oy + 7 }, { cx + 3, oy + 13 }, { cx - 3, oy + 13 }, { cx - 5, oy + 7 },
    })
    shade(o, cry, R.pearl, { base = 3, hi = 2, lo = 1, left = true, grad = true, noise = 0.08, seed = 191 })
    shade(o, mPoly({ { cx, oy + 2 }, { cx - 4, oy + 7 }, { cx, oy + 8 } }), R.pearl, { base = 5, hi = 0, lo = 0, noise = 0 })
  else
    -- Bibir atas batu cekung kosong (menunggu kepingan)
    shade(o, mRect(cx - 5, oy + 10, 10, 2), R.slate, { base = 1, hi = 0, lo = 0, noise = 0 })
  end
  commit(o)
end

local function drawAbilityFrame(ox, oy)
  local cx, cy = ox + 14, oy + 14
  local o = M()
  shade(o, mEllipse(cx, cy, 13, 13), R.gold, { base = 3, hi = 2, lo = 1, left = true, noise = 0.12, seed = 197 })
  local hole = mEllipse(cx, cy, 10, 10)
  shade(o, hole, R.bark, { base = 2, hi = 0, lo = 1, noise = 0.22, ns = 4, seed = 199 })
  commit(o)
end

local function drawSquareKey(ox, oy, dir)
  local o = M()
  local outer = mRoundRect(ox + 1, oy + 1, 20, 21, 3)
  shade(o, outer, R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.22, ns = 4, seed = 211 + (dir or 0) })
  local inner = mRoundRect(ox + 4, oy + 4, 14, 15, 2)
  shade(o, inner, R.stone, { base = 2, hi = 1, lo = 1, noise = 0.18, seed = 223 })
  if dir == -1 then
    shade(o, mPoly({ { ox + 7, oy + 11 }, { ox + 15, oy + 6 }, { ox + 15, oy + 16 } }), R.slate, { base = 1, hi = 0, lo = 0, noise = 0 })
  elseif dir == 1 then
    shade(o, mPoly({ { ox + 15, oy + 11 }, { ox + 7, oy + 6 }, { ox + 7, oy + 16 } }), R.slate, { base = 1, hi = 0, lo = 0, noise = 0 })
  else
    mossCluster(ox + 17, oy + 4, 2, 6, 4, 227)
  end
  commit(o)
end

local function drawCursorShard(ox, oy)
  local o = M()
  local shape = mPoly({ { ox + 1, oy + 1 }, { ox + 13, oy + 7 }, { ox + 9, oy + 10 }, { ox + 12, oy + 15 }, { ox + 8, oy + 12 }, { ox + 5, oy + 14 } })
  shade(o, shape, R.pearl, { base = 4, hi = 1, lo = 1, left = true, grad = true, noise = 0.08, seed = 229 })
  commit(o)
end

-- ================================================================= 6. ROOT BORDER & HANGING MOSS
local function drawRootBorder(ox, oy)
  -- Pita dasar akar & garis kuningan
  local band = M()
  shade(band, mRect(ox + 1, oy + 9, 133, 13), R.bark, { base = 1, hi = 0, lo = 0, noise = 0.2, seed = 239 })
  shade(band, mRect(ox + 1, oy + 9, 133, 2), R.gold, { base = 3, hi = 1, lo = 0, noise = 0 })
  shade(band, mRect(ox + 1, oy + 20, 133, 2), R.gold, { base = 2, hi = 0, lo = 1, noise = 0 })
  commit(band)

  -- Daun rapat bertumpuk menyatu langsung dengan tepi atas akar (tanpa celah!)
  local leaves = M()
  for x = ox + 3, ox + 131, 4 do
    local s = hash(x, oy, 233)
    leafAt(leaves, x, oy + 10, -pi * 0.5 + (s - 0.5) * 1.7, 6 + s * 3.5, 2.4, x % 8 < 4 and R.leaf or R.moss, x)
  end
  commit(leaves)

  for k = 0, 5 do
    local x0 = ox + 2 + k * 22
    drawRoot({ x0, oy + 11 }, { x0 + 7, oy + 20 }, { x0 + 15, oy + 20 }, { x0 + 22, oy + 11 }, 1.8, 1.8, 241 + k)
    drawRoot({ x0, oy + 19 }, { x0 + 7, oy + 10 }, { x0 + 15, oy + 10 }, { x0 + 22, oy + 19 }, 1.6, 1.6, 251 + k)
  end

  -- Permata emas di tengah
  local gem = M()
  shade(gem, mDiamond(ox + 67, oy + 15, 8, 8), R.gold, { base = 3, hi = 2, lo = 1, left = true, noise = 0 })
  shade(gem, mDiamond(ox + 67, oy + 15, 4, 4), R.gold, { base = 5, hi = 0, lo = 0, noise = 0 })
  commit(gem)
end

local function drawHangingMoss(ox, oy)
  local o = M()
  -- Kanopi atas rapat
  shade(o, mRect(ox + 1, oy + 1, 134, 6), R.moss, { base = 3, hi = 1, lo = 1, noise = 0.3, ns = 4, seed = 263 })
  -- Untaian lumut bervariasi panjangnya (celah antar untaian tetap transparan!)
  for x = ox + 3, ox + 132, 4 do
    local h = 7 + floor(hash(x, 1, 269) * 23)
    local w = hash(x, 2, 269) > 0.55 and 2 or 1
    for y = oy + 5, oy + h do
      local sway = floor(sin((y - oy) * 0.35 + x * 0.2) * 1.1)
      for dx = 0, w - 1 do
        local l = y > oy + h - 3 and 2 or (hash(x + dx, y, 271) > 0.65 and 4 or 3)
        o:add(x + dx + sway, y, (x % 8 == 3) and R.leaf[l] or R.moss[l])
      end
    end
  end
  commit(o)
end

-- ================================================================= 7. RITUAL SEALS, PEDESTAL, THORN CORNER
local function drawSealGold(ox, oy)
  local cx, cy = ox + 25, oy + 26
  local o = M()
  shade(o, mEllipse(cx, cy, 22, 22), R.gold, { base = 3, hi = 2, lo = 1, left = true, noise = 0.14, seed = 277 })
  -- 4 ujung cardinal
  for _, p in ipairs({ { cx, cy - 25 }, { cx, cy + 25 }, { cx - 25, cy }, { cx + 25, cy } }) do
    shade(o, mDiamond(p[1], p[2], 4, 4), R.gold, { base = 4, noise = 0 })
  end
  shade(o, mEllipse(cx, cy, 16, 16), R.bark, { base = 2, hi = 0, lo = 1, noise = 0.2, seed = 281 })
  -- Sinar matahari bergelombang 8 arah
  for i = 0, 7 do
    local a = i * pi / 4
    local ray = mCap(cx + cos(a) * 6, cy + sin(a) * 6, cx + cos(a) * 14, cy + sin(a) * 14, 2.2, 0.7)
    shade(o, ray, R.gold, { base = 4, hi = 1, lo = 1, noise = 0 })
  end
  shade(o, mEllipse(cx, cy, 7, 7), R.gold, { base = 4, hi = 1, lo = 1, left = true, noise = 0 })
  -- 2 daun zamrud di pangkal bawah
  leafAt(o, cx - 2, cy + 12, -2.4, 8, 2.5, R.leaf, 283)
  leafAt(o, cx + 2, cy + 12, -0.7, 8, 2.5, R.leaf, 293)
  commit(o)
end

local function drawSealRune(ox, oy)
  local cx, cy = ox + 23, oy + 23
  local o = M()
  shade(o, mEllipse(cx, cy, 22, 22), R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.22, seed = 307 })
  shade(o, mEllipse(cx, cy, 15, 15), R.slate, { base = 2, hi = 0, lo = 1, noise = 0.18, seed = 311 })
  -- Titik rune bercahaya melingkar
  for i = 0, 11 do
    local a = i * pi / 6
    o:add(floor(cx + cos(a) * 18.5), floor(cy + sin(a) * 18.5), R.pearl[3])
  end
  -- Huruf rune bercahaya mutiara di pusat
  local rune = M()
  mCap(cx - 5, cy - 9, cx - 5, cy + 9, 1.5, 1.5, rune)
  mCap(cx - 5, cy - 9, cx + 5, cy - 3, 1.4, 1.4, rune)
  mCap(cx + 5, cy - 3, cx - 4, cy + 1, 1.4, 1.4, rune)
  mCap(cx - 2, cy + 1, cx + 6, cy + 9, 1.4, 1.4, rune)
  shade(o, rune, R.pearl, { base = 4, hi = 1, lo = 0, noise = 0 })
  commit(o)
end

local function drawSealStone(ox, oy)
  local cx, cy = ox + 23, oy + 23
  local o = M()
  local disc = mEllipse(cx, cy, 21, 21)
  disc:cut(mEllipse(cx + 15, cy - 15, 4, 4)) -- cuilan tepi
  shade(o, disc, R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.26, ns = 4, seed = 317 })
  -- Retakan menyilang
  line(o, cx - 12, cy - 10, cx + 10, cy + 12, R.stone[1], true)
  line(o, cx + 11, cy - 9, cx - 9, cy + 11, R.stone[1], true)
  line(o, cx, cy - 2, cx + 14, cy + 2, R.stone[1], true)
  commit(o)
  mossCluster(cx + 10, cy + 12, 4, 10, 8, 331)
end

local function drawShrinePedestal(ox, oy)
  local cx = ox + 27
  local o = M()
  -- Alas bawah bertingkat
  shade(o, mEllipse(cx, oy + 54, 21, 7), R.stone, { base = 2, hi = 1, lo = 1, noise = 0.24, seed = 337 })
  -- Batang tiang batu
  local shaft = mRect(cx - 14, oy + 18, 28, 36)
  shade(o, shaft, R.stone, { base = 3, hi = 0, lo = 1, left = true, grad = true, noise = 0.24, ns = 4, seed = 347 })
  -- Ukiran spiral sederhana di depan tiang
  line(o, cx - 6, oy + 26, cx + 6, oy + 26, R.stone[1], true)
  line(o, cx + 6, oy + 26, cx + 6, oy + 42, R.stone[1], true)
  line(o, cx - 6, oy + 42, cx + 6, oy + 42, R.stone[1], true)
  line(o, cx - 6, oy + 32, cx + 2, oy + 32, R.stone[1], true)
  -- Mahkota meja altar atas
  shade(o, mRoundRect(cx - 20, oy + 8, 40, 12, 3), R.stone, { base = 3, hi = 1, lo = 1, left = true, noise = 0.2, seed = 353 })
  shade(o, mEllipse(cx, oy + 9, 19, 6), R.stone, { base = 4, hi = 1, lo = 1, noise = 0.22, seed = 359 })
  commit(o)
  -- Akar gelap melilit batang pedestal & lumut di bibir atas
  drawRoot({ cx - 22, oy + 56 }, { cx - 18, oy + 36 }, { cx - 4, oy + 42 }, { cx + 2, oy + 24 }, 2.2, 1.3, 367)
  drawRoot({ cx + 22, oy + 54 }, { cx + 18, oy + 34 }, { cx + 8, oy + 26 }, { cx + 16, oy + 16 }, 2.0, 1.2, 373)
  mossCluster(cx - 10, oy + 11, 7, 18, 6, 379)
  mossCluster(cx + 12, oy + 50, 5, 14, 6, 383)
end

local function drawThornCorner(ox, oy)
  -- Akar berduri gelap melengkung membentuk sudut kanan-bawah
  drawRoot({ ox + 4, oy + 72 }, { ox + 34, oy + 74 }, { ox + 58, oy + 62 }, { ox + 63, oy + 6 }, 3.4, 1.2, 389)
  drawRoot({ ox + 16, oy + 66 }, { ox + 46, oy + 60 }, { ox + 56, oy + 38 }, { ox + 67, oy + 24 }, 2.4, 1.0, 397)
  -- Gugus kristal merah runcing berfaset tajam mencuat dari akar
  local cr = M()
  local spikes = {
    { { ox + 42, oy + 64 }, { ox + 35, oy + 42 }, { ox + 41, oy + 22 }, { ox + 51, oy + 38 }, { ox + 54, oy + 63 } },
    { { ox + 50, oy + 66 }, { ox + 52, oy + 44 }, { ox + 61, oy + 30 }, { ox + 65, oy + 44 }, { ox + 62, oy + 66 } },
    { { ox + 28, oy + 67 }, { ox + 22, oy + 52 }, { ox + 28, oy + 42 }, { ox + 37, oy + 50 }, { ox + 41, oy + 66 } },
    { { ox + 53, oy + 28 }, { ox + 50, oy + 14 }, { ox + 56, oy + 7 },  { ox + 60, oy + 16 }, { ox + 59, oy + 28 } },
    { { ox + 14, oy + 70 }, { ox + 12, oy + 61 }, { ox + 19, oy + 58 }, { ox + 24, oy + 69 } },
  }
  for idx, sp in ipairs(spikes) do
    local poly = mPoly(sp)
    shade(cr, poly, R.red, { base = 3, hi = 2, lo = 1, left = true, grad = true, noise = 0.08, seed = 400 + idx })
    -- Garis faset kilau terang dari puncak kristal
    line(cr, sp[3][1], sp[3][2] + 1, floor((sp[1][1] + sp[#sp][1]) / 2), sp[1][2] - 4, R.red[5], true)
  end
  commit(cr)
end

-- ================================================================= 8. 3 IKON HUD PROSEDURAL (pengganti icons.png)
local function drawIconDoubleJump(ox, oy)
  local o = M()
  local cx = ox + 12
  for i = 0, 2 do
    local y = oy + 6 + i * 5
    local chev = M()
    mCap(cx - 6, y + 3, cx, y - 2, 1.3, 1.3, chev)
    mCap(cx, y - 2, cx + 6, y + 3, 1.3, 1.3, chev)
    shade(o, chev, i == 0 and R.pearl or R.gold, { base = 4, hi = 1, lo = 1, noise = 0 })
  end
  commit(o)
end

local function drawIconDash(ox, oy)
  local o = M()
  -- Garis angin mutiara di kiri + sepatu/panah melesat ke kanan
  local streaks = M()
  mCap(ox + 2, oy + 8, ox + 9, oy + 8, 1.0, 1.0, streaks)
  mCap(ox + 4, oy + 13, ox + 10, oy + 13, 1.0, 1.0, streaks)
  shade(o, streaks, R.pearl, { base = 4, hi = 1, lo = 0, noise = 0 })
  local arrow = mPoly({
    { ox + 10, oy + 6 }, { ox + 21, oy + 12 }, { ox + 10, oy + 18 }, { ox + 13, oy + 12 },
  })
  shade(o, arrow, R.gold, { base = 4, hi = 1, lo = 1, left = true, noise = 0 })
  commit(o)
end

local function drawIconWarning(ox, oy)
  local o = M()
  local cx = ox + 12
  shade(o, mPoly({ { cx, oy + 2 }, { ox + 21, oy + 20 }, { ox + 3, oy + 20 } }), R.red, { base = 3, hi = 1, lo = 1, left = true, noise = 0.1 })
  shade(o, mRect(cx - 1, oy + 8, 3, 6), R.gold, { base = 5, noise = 0 })
  shade(o, mRect(cx - 1, oy + 16, 3, 2), R.gold, { base = 5, noise = 0 })
  commit(o)
end

-- Kepingan kristal vertikal runcing (murni bentuk shard relik, bukan panah kursor!)
local function drawIconShard(ox, oy)
  local cx, cy = ox + 10, oy + 12
  local o = M()
  local prism = mPoly({
    { cx, oy + 2 }, { cx + 6, cy - 2 }, { cx + 4, oy + 18 }, { cx, oy + 22 }, { cx - 4, oy + 18 }, { cx - 6, cy - 2 },
  })
  shade(o, prism, R.pearl, { base = 3, hi = 2, lo = 1, left = true, grad = true, noise = 0.06, seed = 421 })
  -- Faset kilau putih-es kiri atas & tulang tengah
  shade(o, mPoly({ { cx, oy + 3 }, { cx - 5, cy - 2 }, { cx, cy + 2 } }), R.pearl, { base = 5, hi = 0, lo = 0, noise = 0 })
  line(o, cx, oy + 4, cx, oy + 20, R.pearl[4], true)
  commit(o)
end

-- ================================================================= SUSUN SHEET (512 x 329)
drawHudBar(4, 4)
drawStagePlaque(317, 4)
drawBarkPanel(4, 76)
drawScroll(109, 76)
drawSocket(287, 76, false)
drawSocket(319, 76, true)
drawAbilityFrame(351, 76)
drawSquareKey(383, 76, 0)
drawSquareKey(409, 76, -1)
drawSquareKey(434, 76, 1)
drawCursorShard(460, 76)
drawRootBorder(4, 180)
drawHangingMoss(143, 180)
drawSealGold(283, 180)
drawSealRune(338, 180)
drawSealStone(389, 180)
drawShrinePedestal(439, 180)
drawThornCorner(4, 247)
drawIconDoubleJump(84, 256)
drawIconDash(114, 256)
drawIconWarning(144, 256)
drawIconShard(174, 256)

-- ================================================================= OUTPUT ASEPRITE (+ 21 NAMED SLICES)
local pc = app.pixelColor
local params = app.params or {}
local img = Image(W, H, ColorMode.RGB)
for y = 0, H - 1 do
  for x = 0, W - 1 do
    local c = canvas[y * W + x + 1]
    if c then
      img:drawPixel(x, y, pc.rgba(floor(c[1] + 0.5), floor(c[2] + 0.5), floor(c[3] + 0.5), 255))
    else
      img:drawPixel(x, y, pc.rgba(0, 0, 0, 0))
    end
  end
end

local spr = Sprite(W, H, ColorMode.RGB)
spr.cels[1].image = img
spr.layers[1].name = "ui_overgrown"

local SLICES = {
  { "hud_bar",           4,   4, 309,  68, nil },
  { "stage_plaque",    317,   4, 107,  43, { 22,  0, 63, 43 } },
  { "bark_panel",        4,  76, 101, 100, { 22, 22, 57, 56 } },
  { "scroll",          109,  76, 174,  93, { 38, 22, 98, 49 } },
  { "socket_empty",    287,  76,  28,  27, nil },
  { "socket_filled",   319,  76,  28,  29, nil },
  { "ability_frame",   351,  76,  28,  27, nil },
  { "keycap_stone",    383,  76,  22,  23, nil },
  { "arrow_left",      409,  76,  21,  23, nil },
  { "arrow_right",     434,  76,  22,  23, nil },
  { "cursor_shard",    460,  76,  15,  17, nil },
  { "root_border_h",     4, 180, 135,  24, nil },
  { "hanging_moss",    143, 180, 136,  33, nil },
  { "seal_gold",       283, 180,  51,  52, nil },
  { "seal_rune",       338, 180,  47,  47, nil },
  { "seal_stone",      389, 180,  46,  47, nil },
  { "shrine_pedestal", 439, 180,  54,  63, nil },
  { "thorn_corner",      4, 247,  71,  78, nil },
  { "icon_double_jump", 84, 256,  24,  24, nil },
  { "icon_dash",       114, 256,  24,  24, nil },
  { "icon_warning",    144, 256,  24,  24, nil },
  { "icon_shard",      174, 256,  20,  24, nil },
}
for _, s in ipairs(SLICES) do
  local sl = spr:newSlice(Rectangle(s[2], s[3], s[4], s[5]))
  sl.name = s[1]
  if s[6] then sl.center = Rectangle(s[6][1], s[6][2], s[6][3], s[6][4]) end
end

local polish = spr:newLayer()
polish.name = "hand_polish"

if params.out and params.out ~= "" then spr:saveCopyAs(params.out) end
if params.ase and params.ase ~= "" then spr:saveCopyAs(params.ase) end
app.refresh()
