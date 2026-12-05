--[[
forest_sheet_ref.lua  (Aseprite 1.3, Lua 5.4)
---------------------------------------------
Menggambar ulang sprite sheet "Fragile Delivery" ala art/reference.jpg secara prosedural:
outline gelap 1px, ramp 5 warna per material (cahaya dari kiri atas), tekstur noise,
daun bertumpuk, lumut, rune bercahaya, dan glow berpita.

Kanvas 480x270 (6 kolom x 4 baris). Jalankan: File > Scripts > forest_sheet_ref
Mode batch (opsional):
  aseprite -b --script-param out=sheet.png --script-param preview=sheet_x3.png --script forest_sheet_ref.lua
Latar default transparan (untuk slicing); tambah --script-param bg=1 untuk latar gelap.
]]

local floor, ceil, sqrt, sin, cos, abs, max, min, pi = math.floor, math.ceil, math.sqrt, math.sin, math.cos, math.abs, math.max, math.min, math.pi
local atan = math.atan

local W, H = 480, 270
local BG  = {34, 37, 46}
local OUT = {17, 19, 26}

-- ---------------------------------------------------------------- palet (gelap -> terang)
local R = {
  stone  = {{40,44,54},{60,66,76},{86,94,100},{116,124,126},{150,158,154}},
  slate  = {{28,38,44},{40,54,60},{56,72,76},{76,94,96},{102,120,118}},
  warm   = {{50,40,36},{78,62,50},{108,88,68},{138,116,88},{170,148,114}},
  moss   = {{20,40,28},{34,66,34},{56,98,40},{90,138,50},{140,178,70}},
  leaf   = {{16,42,36},{26,70,46},{40,106,54},{74,150,62},{128,194,84}},
  wood   = {{44,30,26},{72,48,34},{104,72,46},{138,100,62},{172,134,86}},
  bark   = {{28,20,22},{50,34,30},{78,54,40},{108,78,54},{140,106,70}},
  dirt   = {{28,22,26},{44,34,34},{66,50,42},{92,70,52},{120,94,66}},
  blue   = {{22,50,120},{36,92,190},{70,146,236},{140,204,255},{226,246,255}},
  red    = {{70,10,28},{128,18,42},{190,36,58},{236,84,96},{255,176,176}},
  cyan   = {{12,58,66},{18,112,118},{38,186,184},{110,240,226},{214,255,250}},
  purple = {{36,26,74},{64,46,136},{104,76,200},{156,126,244},{222,206,255}},
  pstone = {{40,40,60},{58,58,86},{82,82,114},{112,110,146},{148,146,180}},
  gold   = {{78,48,20},{136,92,30},{194,144,46},{232,194,82},{255,238,156}},
  hair   = {{14,58,58},{22,100,86},{34,146,110},{70,194,138},{140,232,176}},
  skin   = {{112,58,48},{172,104,78},{224,154,112},{246,198,152},{255,228,194}},
  tunic  = {{20,46,36},{30,72,48},{46,104,60},{72,140,76},{112,174,96}},
  pants  = {{22,30,50},{32,46,74},{46,68,100},{66,94,130},{96,124,156}},
  boot   = {{38,24,18},{66,40,28},{100,64,40},{134,92,56},{166,122,78}},
  cape   = {{58,18,22},{96,28,28},{142,44,36},{184,68,46},{214,102,66}},
}

-- ---------------------------------------------------------------- kanvas
local canvas = {}
for i = 1, W * H do canvas[i] = BG end
local function cget(x, y) if x < 0 or y < 0 or x >= W or y >= H then return nil end return canvas[y * W + x + 1] end
local function cset(x, y, c) if x < 0 or y < 0 or x >= W or y >= H then return end canvas[y * W + x + 1] = c end

-- ---------------------------------------------------------------- acak & noise
local seed = 1337
local function rnd() seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 end
local function rr(a, b) return a + rnd() * (b - a) end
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
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
  local a, b = hash(x0, y0, s), hash(x0 + 1, y0, s)
  local c, d = hash(x0, y0 + 1, s), hash(x0 + 1, y0 + 1, s)
  local top, bot = a + (b - a) * tx, c + (d - c) * tx
  return top + (bot - top) * ty
end

-- ---------------------------------------------------------------- mask / objek
local function K(x, y) return (y + 2048) * 8192 + (x + 2048) end
local Mask = {}; Mask.__index = Mask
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
function Mask:get(x, y) local v = self.s[K(x, y)]; if v then return v end return nil end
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
function Mask:filter(f) local m = M(); self:each(function(x, y, v) if f(x, y) then m:add(x, y, v) end end); return m end

local function mRect(x, y, w, h)
  local m = M()
  for j = floor(y), floor(y + h) - 1 do for i = floor(x), floor(x + w) - 1 do m:add(i, j) end end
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
  steps = steps or 16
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
local function bezLine(o, p0, p1, p2, p3, c, steps)
  steps = steps or 20
  local px, py = bez(p0, p1, p2, p3, 0)
  for i = 1, steps do
    local x, y = bez(p0, p1, p2, p3, i / steps)
    line(o, px, py, x, y, c)
    px, py = x, y
  end
end

-- ---------------------------------------------------------------- shading
-- Isi mask ke objek dengan ramp: tepi atas terang, tepi kanan/bawah gelap, noise untuk tekstur.
local function shade(o, m, ramp, opt)
  opt = opt or {}
  local n = #ramp
  local base = opt.base or 3
  local hi, lo = opt.hi or 1, opt.lo or 1
  local nz, ns, sd = opt.noise or 0, opt.ns or 3, opt.seed or 1
  local x0, y0, x1, y1 = m:bbox()
  local cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
  local w, h = max(1, x1 - x0 + 1), max(1, y1 - y0 + 1)
  m:each(function(x, y)
    local l = base
    if not m:has(x, y - 1) then l = l + hi
    elseif opt.rim2 and not m:has(x, y - 2) then l = l + 1 end
    if opt.left and not m:has(x - 1, y) then l = l + 1 end
    if not m:has(x + 1, y) then l = l - lo end
    if not m:has(x, y + 1) then l = l - lo
    elseif opt.soft and not m:has(x, y + 2) then l = l - 1 end
    if opt.grad then
      local v = (x - cx) / w * (opt.gx or 1) + (y - cy) / h * (opt.gy or 0.8)
      if v > (opt.gcut or 0.28) then l = l - 1 end
      if v < -0.42 then l = l + 1 end
    end
    if nz > 0 then
      local v = vnoise(x, y, ns, sd)
      if v > 1 - nz then l = l + 1 elseif v < nz then l = l - 1 end
    end
    if opt.speck and hash(x, y, sd + 7) < opt.speck then l = l - 1 end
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

-- glow berpita (lerp ke warna), ry opsional untuk elips
local function glow(cx, cy, r, col, a, ry)
  ry = ry or r
  for y = floor(cy - ry) - 1, ceil(cy + ry) + 1 do
    for x = floor(cx - r) - 1, ceil(cx + r) + 1 do
      local dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / ry
      local d = sqrt(dx * dx + dy * dy)
      if d < 1 then
        local t = (1 - d) ^ 2.2
        local al = floor(t * a * 12 + 0.5) / 12
        local c = cget(x, y)
        if c and al > 0 then
          local n = { c[1] + (col[1] - c[1]) * al, c[2] + (col[2] - c[2]) * al, c[3] + (col[3] - c[3]) * al }
          -- simpan alpha glow di atas latar agar ekspor transparan tetap bercahaya
          if c == BG then n.ga, n.gc = al, col
          elseif c.ga then
            local a2 = c.ga + (1 - c.ga) * al
            local k1, k2 = c.ga * (1 - al) / a2, al / a2
            n.ga = a2
            n.gc = { c.gc[1] * k1 + col[1] * k2, c.gc[2] * k1 + col[2] * k2, c.gc[3] * k1 + col[3] * k2 }
          end
          cset(x, y, n)
        end
      end
    end
  end
end

-- ---------------------------------------------------------------- detail
local function leaf(o, x, y, ang, len, wid, ramp, base)
  local dx, dy = cos(ang), sin(ang)
  local px, py = -dy, dx
  local mx, my = x + dx * len * 0.45, y + dy * len * 0.45
  local m = mPoly({ { x, y }, { mx + px * wid, my + py * wid }, { x + dx * len, y + dy * len }, { mx - px * wid, my - py * wid } })
  if #m.pts == 0 then m:add(x, y) end
  base = base or 3
  shade(o, m, ramp, { base = base, lo = base >= 3 and 2 or 1 })
  if len >= 6 then
    for t = 0.2, 0.6, 0.2 do
      local vx, vy = floor(x + dx * len * t), floor(y + dy * len * t)
      if m:has(vx, vy) then o:add(vx, vy, ramp[max(1, base - 1)]) end
    end
  end
  return m
end

-- rumpun daun: arah daun keluar dari pusat + condong ke `up`
local function bush(o, cx, cy, rx, ry, n, ramp, sd, upx, upy, lmin, lmax)
  local saved = seed; seed = sd or 7
  upx, upy = upx or 0, upy or -1
  lmin, lmax = lmin or 3, lmax or 7
  for i = 1, n do
    local a, r = rnd() * 2 * pi, sqrt(rnd())
    local x, y = cx + cos(a) * rx * r, cy + sin(a) * ry * r
    local vx, vy = (x - cx) / max(1, rx), (y - cy) / max(1, ry)
    vx, vy = vx + upx * 0.9 + rr(-0.5, 0.5), vy + upy * 0.9 + rr(-0.5, 0.5)
    local base = (i < n * 0.35) and 2 or ((i < n * 0.85) and 3 or 4)
    leaf(o, x, y, atan(vy, vx), rr(lmin, lmax), rr(1.1, 2.2), ramp, base)
  end
  seed = saved
end

-- lumut di permukaan atas sebuah mask
local function mossify(o, m, sd, thick, amount)
  thick, amount = thick or 3, amount or 0.45
  m:each(function(x, y)
    local depth = 0
    while depth < 6 and m:has(x, y - depth - 1) do depth = depth + 1 end
    local nv = vnoise(x, y, 3, sd)
    local lim = floor(vnoise(x, 0, 2.5, sd + 3) * thick + 0.5)
    if depth <= lim and nv > 1 - amount - 0.25 then
      local l = depth == 0 and 4 or (depth == 1 and 3 or 2)
      if hash(x, y, sd) < 0.15 then l = l + 1 end
      o:add(x, y, R.moss[min(5, l)])
    elseif vnoise(x, y, 2.5, sd + 9) > 1 - amount * 0.35 then
      o:add(x, y, R.moss[hash(x, y, sd + 2) < 0.5 and 2 or 3])
    end
  end)
end

local function crack(o, x, y, len, c, sd)
  local s = seed; seed = sd or 3
  for _ = 1, len do
    if o:has(x, y) then o:add(x, y, c) end
    if rnd() < 0.62 then y = y + 1 else x = x + (rnd() < 0.5 and -1 or 1) end
  end
  seed = s
end

local function tuft(o, x, y, n, ramp, sd)
  local s = seed; seed = sd or 5
  for i = 1, n do
    local bx = x + floor(rr(-n, n))
    local hgt = floor(rr(2, 5))
    local lean = rr(-0.6, 0.6)
    for k = 0, hgt do o:add(bx + floor(lean * k), y - k, ramp[min(5, 2 + floor(k / 2) + (i % 2))]) end
  end
  seed = s
end

local GLY = {
  { "x.x", "xx.", "x.x", "x..", "x.." },
  { "xxx", "x.x", "x.x", "x.x", "x.x" },
  { "x..", "xx.", "x.x", "xx.", "x.." },
  { "x.x", "xxx", "x.x", "x.x", "x.x" },
  { "x.x", ".x.", "x.x", ".x.", "x.x" },
  { "xxx", "..x", ".x.", "x..", "xxx" },
  { ".x.", "xxx", ".x.", "x.x", ".x." },
  { "x..", "x..", "x.x", "xx.", "x.." },
  { "xx.", "x.x", "xx.", "x.x", "x.x" },
}
local function rune(o, x, y, i, col, s, shadow)
  s = s or 1
  local g = GLY[(i - 1) % #GLY + 1]
  for pass = 1, 2 do
    for j, row in ipairs(g) do
      for k = 1, #row do
        if row:sub(k, k) == "x" then
          for a = 0, s - 1 do for b = 0, s - 1 do
            local px, py = x + (k - 1) * s + a, y + (j - 1) * s + b
            if pass == 1 and shadow then
              if o:has(px + 1, py + 1) then o:add(px + 1, py + 1, shadow) end
            elseif pass == 2 then o:add(px, py, col) end
          end end
        end
      end
    end
  end
end
-- rune menyala: dipanggil setelah commit objek induknya
local function glowRune(x, y, i, ramp, s)
  s = s or 1
  glow(x + 1.5 * s, y + 2.5 * s, 5 * s + 2, ramp[3], 0.55)
  local o = M()
  rune(o, x, y, i, ramp[4], s)
  local g = GLY[(i - 1) % #GLY + 1]
  o:add(x + floor(s / 2), y + floor(s / 2), ramp[5])
  commit(o, false)
end

local function stamp(o, x, y, rows, map)
  for j, row in ipairs(rows) do
    for i = 1, #row do
      local c = map[row:sub(i, i)]
      if c then o:add(x + i - 1, y + j - 1, c) end
    end
  end
end

-- ================================================================= KARAKTER
local HEAD = {
  ".....4...5......",
  "...3.44.554.4...",
  "..334444555433..",
  ".33444455554443.",
  "23344445554444..",
  "123344444444443.",
  "2233434444344434",
  "2233SS34433S343.",
  ".223sSSS3SSSSS3.",
  ".223sSkkSSSkkSa.",
  "..22aSewSSSewSa.",
  "..21aSSSSSSSSa..",
  "...1aaSSSSSmSa..",
  "....1aaSSSSSa...",
  "......aaaaa.....",
}
local HEADMAP = {
  ["1"] = R.hair[1], ["2"] = R.hair[2], ["3"] = R.hair[3], ["4"] = R.hair[4], ["5"] = R.hair[5],
  a = R.skin[2], s = R.skin[3], S = R.skin[4], L = R.skin[5],
  k = { 30, 26, 34 }, e = { 40, 176, 164 }, w = { 236, 250, 244 }, m = { 150, 72, 62 },
}

local function crystalShape(o, cx, cy, hgt, wid)
  local P = { { cx, cy - hgt / 2 }, { cx + wid, cy - hgt * 0.1 }, { cx, cy + hgt / 2 }, { cx - wid, cy - hgt * 0.1 } }
  local m = mPoly(P)
  m:each(function(x, y)
    local l = (x + 0.5 < cx) and 4 or 2
    if abs(x + 0.5 - cx) < 0.6 then l = 5 end
    if y + 0.5 < cy - hgt * 0.1 and x + 0.5 >= cx then l = 3 end
    if not m:has(x, y + 1) or not m:has(x + 1, y) then l = max(1, l - 1) end
    o:add(x, y, R.blue[l])
  end)
end

local function character(fx, fy, P)
  local o = M()
  local function pt(p) return fx + p[1], fy + p[2] end
  local function cap(a, b, r0, r1, ramp, opt)
    local ax, ay = pt(a); local bx, by = pt(b)
    local m = mCap(ax, ay, bx, by, r0, r1)
    shade(o, m, ramp, opt)
    return m
  end
  local function lerpP(a, b, t) return { a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t } end
  local function poly(list, ramp, opt)
    local pts = {}
    for _, p in ipairs(list) do pts[#pts + 1] = { fx + p[1], fy + p[2] } end
    local m = mPoly(pts); shade(o, m, ramp, opt); return m
  end
  local function limbLeg(hip, knee, foot, dark)
    local b = dark and 2 or 3
    cap(hip, knee, 2.2, 1.9, R.pants, { base = b })
    cap(knee, foot, 1.9, 1.7, R.pants, { base = b })
    local ank = lerpP(knee, foot, 0.45)
    cap(ank, foot, 1.9, 1.9, R.boot, { base = b })
    local toe = { foot[1] + (P.face or 1) * 2, foot[2] + 0.5 }
    cap(foot, toe, 1.7, 1.4, R.boot, { base = b })
  end
  local function limbArm(sh, el, hand, dark)
    local b = dark and 2 or 3
    cap(sh, el, 1.8, 1.6, R.tunic, { base = b })
    cap(el, hand, 1.6, 1.5, R.tunic, { base = b })
    cap(lerpP(el, hand, 0.35), lerpP(el, hand, 0.8), 1.7, 1.7, R.boot, { base = b })
    local hx, hy = pt(hand)
    shade(o, mEllipse(hx, hy, 1.7, 1.7), R.skin, { base = b })
  end

  -- jubah (paling belakang)
  if P.cape then
    local m = poly(P.cape, R.cape, { base = 3, grad = true, gx = -0.6, gy = 1 })
    -- lipatan jubah
    local x0, y0, x1, y1 = m:bbox()
    for k = 1, 3 do
      local lx = x0 + floor((x1 - x0) * k / 4)
      for y = y0 + 2, y1 do if m:has(lx, y) and hash(lx, y, 4) > 0.25 then o:add(lx, y, R.cape[2]) end end
    end
  end
  limbArm(P.sB, P.eB, P.hB, true)
  limbLeg(P.hipB, P.kB, P.fB, true)
  limbLeg(P.hipF, P.kF, P.fF, false)
  -- badan / tunik
  local nx, ny = P.neck[1], P.neck[2]
  local hx, hy = P.hip[1], P.hip[2]
  local torso = poly({ { nx - 4, ny + 1 }, { nx + 4, ny + 1 }, { hx + 4.5, hy }, { hx + 5, hy + 3 }, { hx - 5, hy + 3 }, { hx - 4.5, hy } },
    R.tunic, { base = 3, grad = true })
  -- sabuk + gesper
  for x = -5, 5 do
    for dy = 0, 1 do
      local px, py = fx + hx + x, fy + hy - 1 + dy
      if torso:has(px, py) then o:add(px, py, R.boot[dy == 0 and 3 or 2]) end
    end
  end
  o:add(fx + hx + 1, fy + hy - 1, R.gold[4]); o:add(fx + hx + 2, fy + hy - 1, R.gold[3])
  o:add(fx + hx + 1, fy + hy, R.gold[2]); o:add(fx + hx + 2, fy + hy, R.gold[2])
  -- syal
  local sx, sy = pt(P.neck)
  if P.scarf then poly(P.scarf, R.cape, { base = 3 }) end
  shade(o, mEllipse(sx, sy + 0.5, 4.6, 2.2), R.cape, { base = 4, lo = 2 })
  -- kepala
  local hd = P.head or P.neck
  stamp(o, fx + hd[1] - 8, fy + hd[2] - 14, HEAD, HEADMAP)
  -- lengan depan
  limbArm(P.sF, P.eF, P.hF, false)
  commit(o)

  if P.hold then
    local cx, cy = pt(P.hold)
    glow(cx, cy, 15, R.blue[3], 0.6)
    local c = M(); crystalShape(c, cx, cy, P.holdH or 14, P.holdW or 5); commit(c)
    -- jari depan di atas kristal
    local h2 = M(); local hx2, hy2 = pt(P.hF); shade(h2, mEllipse(hx2, hy2, 1.7, 1.7), R.skin, { base = 3 }); commit(h2)
  end
end

local POSES = {
  { -- idle
    hip = { 0, -15 }, neck = { 0, -26 },
    sB = { -3, -24 }, eB = { -4, -20 }, hB = { -4, -16 },
    sF = { 3, -24 }, eF = { 4, -20 }, hF = { 4, -16 },
    hipB = { -2, -14 }, kB = { -2, -8 }, fB = { -3, -2 },
    hipF = { 2, -14 }, kF = { 2, -8 }, fF = { 2, -2 },
    cape = { { -3, -26 }, { -6, -24 }, { -8, -14 }, { -10, -3 }, { -7, -4 }, { -5, -2 }, { -3, -12 }, { 0, -22 } },
    scarf = { { -2, -27 }, { -6, -25 }, { -7, -20 }, { -5, -21 }, { -2, -24 } },
  },
  { -- lari 1
    hip = { 0, -14 }, neck = { 2, -25 }, head = { 3, -25 },
    sB = { -1, -23 }, eB = { -4, -19 }, hB = { -6, -15 },
    sF = { 4, -23 }, eF = { 7, -20 }, hF = { 10, -21 },
    hipB = { -1, -13 }, kB = { -4, -8 }, fB = { -9, -5 },
    hipF = { 1, -13 }, kF = { 6, -9 }, fF = { 6, -2 },
    cape = { { 0, -26 }, { -4, -27 }, { -12, -27 }, { -19, -23 }, { -15, -22 }, { -17, -18 }, { -10, -19 }, { -3, -19 } },
    scarf = { { 0, -27 }, { -5, -28 }, { -11, -26 }, { -8, -24 }, { -2, -24 } },
  },
  { -- lari 2
    hip = { 0, -15 }, neck = { 2, -26 }, head = { 3, -26 },
    sB = { 0, -24 }, eB = { 4, -21 }, hB = { 7, -23 },
    sF = { 3, -24 }, eF = { 0, -20 }, hF = { -3, -17 },
    hipB = { 0, -14 }, kB = { 5, -11 }, fB = { 4, -4 },
    hipF = { 1, -14 }, kF = { -2, -8 }, fF = { -8, -4 },
    cape = { { 0, -27 }, { -4, -27 }, { -11, -25 }, { -17, -20 }, { -13, -20 }, { -14, -16 }, { -8, -18 }, { -2, -20 } },
    scarf = { { 0, -28 }, { -5, -28 }, { -10, -25 }, { -7, -24 }, { -2, -25 } },
  },
  { -- lompat
    hip = { 0, -20 }, neck = { 0, -31 },
    sB = { -3, -29 }, eB = { -7, -34 }, hB = { -8, -40 },
    sF = { 3, -29 }, eF = { 7, -34 }, hF = { 8, -40 },
    hipB = { -2, -19 }, kB = { -4, -13 }, fB = { -2, -7 },
    hipF = { 2, -19 }, kF = { 5, -14 }, fF = { 4, -8 },
    cape = { { -2, -31 }, { -6, -31 }, { -15, -33 }, { -20, -29 }, { -16, -27 }, { -15, -22 }, { -8, -23 }, { -2, -25 } },
    scarf = { { -1, -32 }, { -6, -32 }, { -11, -30 }, { -8, -29 }, { -3, -29 } },
  },
  { -- pegang kristal
    hip = { 0, -15 }, neck = { 0, -26 },
    sB = { -3, -24 }, eB = { -4, -20 }, hB = { -4, -16 },
    sF = { 3, -24 }, eF = { 5, -20 }, hF = { 7, -19 },
    hipB = { -2, -14 }, kB = { -2, -8 }, fB = { -3, -2 },
    hipF = { 2, -14 }, kF = { 2, -8 }, fF = { 2, -2 },
    cape = { { -3, -26 }, { -6, -24 }, { -8, -14 }, { -10, -3 }, { -7, -4 }, { -5, -2 }, { -3, -12 }, { 0, -22 } },
    scarf = { { -2, -27 }, { -6, -25 }, { -7, -20 }, { -5, -21 }, { -2, -24 } },
    hold = { 10, -23 }, holdH = 16, holdW = 5,
  },
  { -- jongkok, menaruh kristal
    hip = { -1, -8 }, neck = { 3, -18 }, head = { 4, -18 },
    sB = { 1, -16 }, eB = { -1, -12 }, hB = { 1, -9 },
    sF = { 5, -16 }, eF = { 8, -10 }, hF = { 11, -4 },
    hipB = { -2, -7 }, kB = { -3, -1 }, fB = { -9, -2 },
    hipF = { 0, -7 }, kF = { 5, -9 }, fF = { 5, -2 },
    cape = { { 1, -19 }, { -3, -18 }, { -9, -12 }, { -15, -3 }, { -11, -2 }, { -7, -4 }, { -3, -8 }, { 0, -12 } },
    scarf = { { 1, -19 }, { -3, -19 }, { -7, -16 }, { -5, -15 }, { -1, -17 } },
  },
}

-- ================================================================= LINGKUNGAN (baris 2)
local function groundBlock(x0, y0)
  local o = M()
  local w = 70
  shade(o, mRect(x0, y0 + 10, w, 52), R.dirt, { base = 2, noise = 0.25, ns = 3, seed = 11 })
  local top = M()
  for x = x0, x0 + w - 1 do
    local th = 7 + floor(vnoise(x, 0, 4, 3) * 5)
    for y = y0 + 10, y0 + 10 + th do top:add(x, y) end
  end
  shade(o, top, R.moss, { base = 3, noise = 0.3, ns = 2, seed = 5 })
  -- lempeng batu berukir
  local sx, sy = x0 + 15, y0 + 34
  local slab = mRect(sx, sy, 40, 17)
  shade(o, slab, R.stone, { base = 3, noise = 0.25, ns = 3, seed = 9, lo = 2 })
  local U = { "xxxxxx.", "x....x.", "x.xx.x.", "x.x..x.", "x.xxxx.", "x......", "xxxxxxx" }
  for u = 0, 4 do
    for j, row in ipairs(U) do for i = 1, #row do
      if row:sub(i, i) == "x" then
        local px, py = sx + 2 + u * 7 + i - 1, sy + 5 + j - 1
        if slab:has(px, py) then
          o:add(px, py, R.stone[1])
          if slab:has(px + 1, py + 1) and U[j + 1] and U[j + 1]:sub(i + 1, i + 1) ~= "x" then o:add(px + 1, py + 1, R.stone[4]) end
        end
      end
    end end
  end
  mossify(o, slab, 21, 2, 0.3)
  bush(o, x0 + w / 2, y0 + 8, w / 2, 7, 70, R.leaf, 31, 0, -1, 4, 8)
  bush(o, x0 + 5, y0 + 34, 8, 20, 30, R.leaf, 32, -0.6, -0.4)
  bush(o, x0 + w - 5, y0 + 36, 8, 20, 30, R.leaf, 33, 0.6, -0.4)
  bush(o, x0 + w / 2, y0 + 58, w / 2, 4, 40, R.leaf, 34, 0, -0.3, 3, 6)
  bush(o, x0 + 10, y0 + 14, 10, 4, 14, R.moss, 35, 0, -1)
  commit(o)
end

local function roots(x0, y0)
  local o = M()
  local back = mPoly({ { x0 + 2, y0 + 12 }, { x0 + 70, y0 + 6 }, { x0 + 72, y0 + 58 }, { x0 + 68, y0 + 62 }, { x0 + 4, y0 + 62 }, { x0, y0 + 56 } })
  shade(o, back, R.dirt, { base = 1, hi = 1, noise = 0.3, ns = 2, seed = 41 })
  bush(o, x0 + 50, y0 + 14, 18, 8, 22, R.leaf, 42, 0, -1)
  local s = seed; seed = 77
  local ends = {}
  for i = 1, 13 do
    local sxp, syp = x0 + rr(44, 66), y0 + rr(2, 10)
    local exp, eyp = x0 + rr(0, 68), y0 + rr(44, 62)
    local p1 = { sxp + rr(-10, 8), syp + rr(10, 22) }
    local p2 = { exp + rr(-16, 16), eyp - rr(12, 26) }
    local r0 = rr(2.5, 4.5)
    local m = mBez({ sxp, syp }, p1, p2, { exp, eyp }, r0, rr(0.6, 1.4), 22)
    shade(o, m, R.bark, { base = (i % 3 == 0) and 2 or 3, lo = 2, noise = 0.28, ns = 2, seed = 50 + i })
    if i % 2 == 0 then mossify(o, m, 60 + i, 1, 0.35) end
    ends[#ends + 1] = { exp, eyp }
  end
  -- akar besar di depan
  for i = 1, 4 do
    local sxp, syp = x0 + rr(40, 68), y0 + rr(4, 10)
    local m = mBez({ sxp, syp }, { sxp - rr(4, 16), syp + 18 }, { x0 + rr(8, 40), y0 + 30 }, { x0 + rr(0, 30), y0 + rr(50, 62) }, rr(5, 7), 1.4, 24)
    shade(o, m, R.bark, { base = 3, lo = 2, rim2 = true, noise = 0.3, ns = 2, seed = 90 + i })
    mossify(o, m, 95 + i, 2, 0.45)
  end
  seed = s
  commit(o)
end

local function bridge(x0, y0)
  -- tiang/tali di belakang
  local b = M()
  shade(b, mCap(x0, y0 + 28, x0 + 78, y0 + 36, 1.4, 1.2), R.bark, { base = 3 })
  shade(b, mCap(x0 + 2, y0 + 36, x0 + 76, y0 + 26, 1.4, 1.2), R.bark, { base = 2 })
  commit(b)
  local o = M()
  local s = seed; seed = 101
  for i = 0, 10 do
    local px = x0 + 1 + i * 7
    local py = y0 + 17 + floor(3 * sin(pi * i / 10) + 0.5)
    local tilt = rr(-2.5, 2.5)
    local m = mPoly({ { px + tilt, py }, { px + 6 + tilt, py + 1 }, { px + 6, py + 14 }, { px, py + 13 } })
    shade(o, m, R.wood, { base = 3, lo = 2, rim2 = true, noise = 0.2, ns = 2, seed = 110 + i })
    -- serat kayu
    for g = 1, 2 do
      local gx = px + 1 + floor(rr(0, 5))
      for y = py + 2, py + 11 do if m:has(gx, y) and hash(gx, y, i) > 0.3 then o:add(gx, y, R.wood[2]) end end
    end
    -- tepi bawah papan (tebal)
    for x = px, px + 7 do
      for y = py + 10, py + 15 do if m:has(x, y) and not m:has(x, y + 2) then o:add(x, y, R.wood[1]) end end
    end
    if hash(i, 0, 3) > 0.5 then mossify(o, m, 120 + i, 1, 0.2) end
    commit(o); o = M()
  end
  seed = s
  -- sulur menggantung
  local v = M()
  local loops = { { 6, 26 }, { 30, 52 }, { 56, 74 } }
  for k, lp in ipairs(loops) do
    local ax, bx = x0 + lp[1], x0 + lp[2]
    local yy = y0 + 31
    local m = mBez({ ax, yy }, { ax + 2, yy + 14 }, { bx - 2, yy + 14 }, { bx, yy }, 1.0, 1.0, 20)
    shade(v, m, R.moss, { base = 3 })
    local mx = (ax + bx) / 2
    local dm = mBez({ mx, yy + 9 }, { mx + 1, yy + 14 }, { mx - 1, yy + 18 }, { mx, yy + 22 + k }, 0.9, 0.6, 10)
    shade(v, dm, R.moss, { base = 2 })
    leaf(v, mx, yy + 21 + k, pi / 2, 4, 1.5, R.leaf, 3)
    leaf(v, ax + 3, yy + 6, 2.2, 4, 1.4, R.leaf, 3)
  end
  commit(v)
end

local function runePillar(cx, by)
  local o = M()
  local ty = by - 62
  local P = { { cx - 9, ty + 7 }, { cx - 6, ty + 1 }, { cx - 2, ty + 4 }, { cx + 1, ty }, { cx + 5, ty + 2 }, { cx + 8, ty + 6 },
    { cx + 10, by - 6 }, { cx + 11, by }, { cx - 12, by }, { cx - 11, by - 6 } }
  local m = mPoly(P)
  shade(o, m, R.warm, { base = 3, noise = 0.25, ns = 3, seed = 131, grad = true, gx = 1.4, gy = 0.3 })
  -- sisi kanan (bidang samping)
  m:each(function(x, y) if x >= cx + 6 and m:has(x - 1, y) then o:add(x, y, R.warm[hash(x, y, 2) > 0.8 and 3 or 2]) end end)
  for x = cx + 5, cx + 5 do for y = ty + 4, by do if m:has(x, y) then o:add(x, y, R.warm[1]) end end end
  crack(o, cx - 4, ty + 6, 14, R.warm[1], 132)
  crack(o, cx + 2, by - 24, 12, R.warm[1], 133)
  local beige = { 222, 196, 150 }
  local id = 1
  for r = 0, 3 do
    rune(o, cx - 8, ty + 12 + r * 11, id, beige, 1, R.warm[1]); id = id + 1
    rune(o, cx, ty + 14 + r * 11, id + 3, beige, 1, R.warm[1]); id = id + 1
  end
  mossify(o, m, 134, 3, 0.4)
  -- batu runtuh di kaki
  local s = seed; seed = 140
  for i = 1, 6 do
    local rx = cx + rr(-16, 14)
    local st = mEllipse(rx, by - rr(1, 3), rr(2.5, 5), rr(2, 3.2))
    shade(o, st, R.warm, { base = 3, lo = 2, seed = 140 + i, noise = 0.2 })
    mossify(o, st, 150 + i, 1, 0.4)
  end
  seed = s
  bush(o, cx - 12, by - 4, 6, 4, 14, R.leaf, 141, -0.4, -1)
  bush(o, cx + 12, by - 6, 6, 5, 16, R.moss, 142, 0.4, -1)
  tuft(o, cx - 4, by - 1, 4, R.moss, 143)
  commit(o)
end

local function mushrooms(cx, by)
  glow(cx - 6, by - 26, 36, R.cyan[3], 0.42, 30)
  -- pakis di belakang
  local f = M()
  local fronds = { { cx + 8, by - 2, cx + 34, by - 34, 1 }, { cx + 6, by - 2, cx + 20, by - 40, -1 }, { cx + 10, by, cx + 38, by - 14, 1 } }
  for k, fr in ipairs(fronds) do
    local p0, p3 = { fr[1], fr[2] }, { fr[3], fr[4] }
    local p1 = { fr[1] + 2, fr[2] - 14 }
    local p2 = { fr[3] - 8 * fr[5], fr[4] + 6 }
    bezLine(f, p0, p1, p2, p3, R.leaf[2], 20)
    for i = 2, 14 do
      local t = i / 15
      local x, y = bez(p0, p1, p2, p3, t)
      local x2, y2 = bez(p0, p1, p2, p3, t + 0.02)
      local a = atan(y2 - y, x2 - x)
      local L = 6 * (1 - t) + 2
      leaf(f, x, y, a - 1.2, L, 1.2, R.leaf, 3 + (i % 2))
      leaf(f, x, y, a + 1.2, L, 1.2, R.leaf, 2 + (i % 2))
    end
  end
  commit(f)
  local o = M()
  shade(o, mEllipse(cx - 6, by - 1, 26, 4), R.moss, { base = 2, noise = 0.3, seed = 160 })
  bush(o, cx - 6, by - 3, 22, 3, 20, R.leaf, 161, 0, -1, 2, 5)
  local list = { { cx - 6, 32, 10, 5.5 }, { cx - 19, 20, 6.5, 4 }, { cx + 5, 22, 6, 3.6 }, { cx - 28, 10, 3.6, 2.4 }, { cx + 13, 9, 3, 2 }, { cx - 12, 7, 2.6, 1.8 } }
  for i, mu in ipairs(list) do
    local mx, hgt, rx, ry = mu[1], mu[2], mu[3], mu[4]
    local top = by - 2 - hgt
    local stem = mBez({ mx, by - 2 }, { mx + 1, by - hgt * 0.4 }, { mx - 1, by - hgt * 0.7 }, { mx, top }, max(1, rx * 0.18), max(0.8, rx * 0.12), 10)
    shade(o, stem, R.cyan, { base = 3, lo = 1 })
    local cap = mEllipse(mx, top, rx, ry):filter(function(x, y) return y < top + 1 end)
    shade(o, cap, R.cyan, { base = 4, lo = 2, rim2 = rx > 5, noise = 0.2, seed = 170 + i })
    for x = mx - rx + 1, mx + rx - 1 do if cap:has(floor(x), top) then o:add(x, top + 1, R.cyan[2]) end end
    local s = seed; seed = 180 + i
    for _ = 1, floor(rx / 2) + 1 do
      local px, py = mx + rr(-rx * 0.6, rx * 0.6), top - rr(1, ry * 0.8)
      if cap:has(floor(px), floor(py)) then o:add(px, py, R.cyan[5]) end
    end
    seed = s
  end
  commit(o)
  for _, mu in ipairs(list) do glow(mu[1], by - 2 - mu[2] - 1, mu[3] * 1.4, R.cyan[4], 0.25) end
  local s = seed; seed = 190
  local sp = M()
  for _ = 1, 9 do
    local x, y = cx + rr(-32, 14), by - rr(4, 44)
    sp:add(x, y, R.cyan[5]); glow(x, y, 3, R.cyan[4], 0.5)
  end
  seed = s
  commit(sp, false)
end

local function hangingMoss(x0, y0)
  local o = M()
  local s = seed; seed = 201
  local strands = {}
  for i = 1, 16 do
    strands[i] = { x = x0 + 4 + (i - 1) * 4.4 + rr(-1.5, 1.5), len = rr(14, 58), w = rr(2.2, 4.2), ph = rr(0, 6), b = (i % 3 == 0) and 2 or 3 }
  end
  table.sort(strands, function(a, b) return a.b < b.b end)
  for i, st in ipairs(strands) do
    local m = M()
    local px, py = st.x, y0 + 6
    for k = 1, 14 do
      local t = k / 14
      local nx2 = st.x + sin(st.ph + t * 5) * 2.2 * t
      local ny2 = y0 + 6 + st.len * t
      mCap(px, py, nx2, ny2, st.w * (1 - t * 0.75), st.w * (1 - t * 0.8), m)
      px, py = nx2, ny2
    end
    shade(o, m, R.moss, { base = st.b, lo = 1, noise = 0.32, ns = 2, seed = 210 + i })
    -- untaian helai: garis gelap vertikal
    m:each(function(x, y) if hash(x, 0, i) > 0.72 and hash(x, y, i) > 0.3 then o:add(x, y, R.moss[max(1, st.b - 1)]) end end)
  end
  local top = M()
  for x = x0, x0 + 76 do
    local t0 = y0 + floor(vnoise(x, 0, 3, 7) * 5)
    for y = t0, y0 + 10 + floor(vnoise(x, 9, 2, 7) * 4) do top:add(x, y) end
  end
  shade(o, top, R.moss, { base = 3, noise = 0.35, ns = 2, seed = 220, rim2 = true })
  -- sulur tipis
  for k = 1, 3 do
    local vx = x0 + rr(8, 70)
    bezLine(o, { vx, y0 + 8 }, { vx - 4, y0 + 24 }, { vx + 5, y0 + 40 }, { vx + rr(-3, 3), y0 + rr(50, 66) }, R.leaf[2], 24)
  end
  seed = s
  commit(o)
end

-- ================================================================= RELIK (baris 3)
local function runeTablet(cx, ty, by)
  local o = M()
  local shape = mEllipse(cx, ty + 16, 24, 16):merge(mRect(cx - 24, ty + 16, 48, by - ty - 22))
  shade(o, shape, R.stone, { base = 3, noise = 0.22, ns = 3, seed = 301, grad = true })
  -- panel dalam (cekung: bayangan di atas/kiri)
  local inner = mEllipse(cx, ty + 26, 11, 9):merge(mRect(cx - 11, ty + 26, 22, by - ty - 36)):filter(function(x, y) return y >= ty + 19 end)
  inner:each(function(x, y)
    local l = 2
    if not inner:has(x, y - 1) or not inner:has(x - 1, y) then l = 1 end
    if not inner:has(x + 1, y) or not inner:has(x, y + 1) then l = 3 end
    if vnoise(x, y, 3, 302) > 0.78 then l = l + 1 end
    o:add(x, y, R.slate[min(5, l + 1)])
  end)
  -- sambungan blok
  for _, lx in ipairs({ cx - 14, cx + 13 }) do
    for y = ty + 12, by - 7 do if shape:has(lx, y) then o:add(lx, y, R.stone[1]) end end
  end
  for y = ty + 30, by - 10, 13 do
    for x = cx - 23, cx - 15 do if shape:has(x, y) then o:add(x, y, R.stone[1]); o:add(x, y + 1, R.stone[4]) end end
    for x = cx + 14, cx + 23 do if shape:has(x, y) then o:add(x, y, R.stone[1]); o:add(x, y + 1, R.stone[4]) end end
  end
  -- batu kunci
  local key = mRect(cx - 6, ty + 2, 13, 13)
  key:each(function(x, y) if not key:has(x, y - 1) or not key:has(x - 1, y) or not key:has(x + 1, y) or not key:has(x, y + 1) then o:add(x, y, R.stone[1]) end end)
  -- alas
  local base = mRect(cx - 27, by - 6, 55, 6)
  shade(o, base, R.stone, { base = 3, lo = 2, noise = 0.2, seed = 303 })
  mossify(o, shape, 304, 2, 0.35)
  bush(o, cx - 22, by - 6, 6, 3, 12, R.moss, 305, -0.3, -1, 2, 4)
  bush(o, cx + 23, by - 5, 6, 3, 12, R.moss, 306, 0.3, -1, 2, 4)
  bush(o, cx + 18, ty + 6, 6, 3, 8, R.moss, 307, 0.5, -0.5, 2, 4)
  commit(o)
  local id = 1
  for r = 0, 3 do
    glowRune(cx - 21, ty + 22 + r * 12, id, R.cyan); id = id + 1
    glowRune(cx + 17, ty + 22 + r * 12, id + 2, R.cyan); id = id + 1
  end
  glowRune(cx - 1, ty + 5, 7, R.cyan)
  glowRune(cx - 3, ty + 22, 1, R.cyan, 2)
  glowRune(cx - 3, ty + 36, 3, R.cyan, 2)
end

local function dolmen(cx, ty, by)
  local o = M()
  local legs = {
    mPoly({ { cx - 30, by }, { cx - 31, ty + 16 }, { cx - 28, ty + 11 }, { cx - 18, ty + 12 }, { cx - 15, ty + 18 }, { cx - 16, by } }),
    mPoly({ { cx + 16, by }, { cx + 15, ty + 18 }, { cx + 18, ty + 12 }, { cx + 28, ty + 11 }, { cx + 31, ty + 16 }, { cx + 30, by } }),
  }
  for i, m in ipairs(legs) do
    shade(o, m, R.warm, { base = 3, noise = 0.25, ns = 3, seed = 310 + i, grad = true, gx = 1.3, gy = 0.2 })
    crack(o, (i == 1) and (cx - 24) or (cx + 22), ty + 22, 18, R.warm[1], 312 + i)
    mossify(o, m, 314 + i, 2, 0.25)
  end
  local rocks = { { cx - 22, ty + 7, 12, 6 }, { cx, ty + 6, 12, 6.5 }, { cx + 22, ty + 7, 12, 6 } }
  for i, r in ipairs(rocks) do
    local m = mEllipse(r[1], r[2], r[3], r[4]):merge(mRect(r[1] - r[3] + 1, r[2], r[3] * 2 - 2, r[4]))
    shade(o, m, R.warm, { base = 3, lo = 2, rim2 = true, noise = 0.22, ns = 3, seed = 320 + i })
    mossify(o, m, 325 + i, 1, 0.3)
  end
  bush(o, cx - 23, by - 3, 9, 3, 16, R.moss, 330, 0, -1, 2, 5)
  bush(o, cx + 23, by - 3, 9, 3, 16, R.moss, 331, 0, -1, 2, 5)
  tuft(o, cx - 30, by - 1, 3, R.leaf, 332); tuft(o, cx + 30, by - 1, 3, R.leaf, 333)
  commit(o)
  glowRune(cx - 25, ty + 20, 1, R.purple)
  glowRune(cx + 21, ty + 20, 1, R.purple)
end

local function pedestal(cx, by, lit)
  local o = M()
  local slab = mRect(cx - 20, by - 9, 41, 9)
  shade(o, slab, R.stone, { base = 3, lo = 2, rim2 = true, noise = 0.25, ns = 2, seed = 341 })
  local body = mRect(cx - 15, by - 29, 31, 20)
  shade(o, body, R.stone, { base = 3, noise = 0.28, ns = 3, seed = 342, grad = true, gx = 1.2, gy = 0.4 })
  for _, lx in ipairs({ cx - 5, cx + 6 }) do for y = by - 28, by - 10 do o:add(lx, y, R.stone[1]) end end
  for x = cx - 15, cx + 15 do o:add(x, by - 19, R.stone[2]) end
  local rim = mRect(cx - 18, by - 37, 37, 8)
  shade(o, rim, R.stone, { base = 3, lo = 2, noise = 0.2, ns = 2, seed = 343 })
  local topf = mRect(cx - 17, by - 41, 35, 4)
  shade(o, topf, R.stone, { base = 4, lo = 0, noise = 0.2, seed = 344 })
  local hole = mEllipse(cx + 0.5, by - 38.5, 11, 2.6)
  hole:each(function(x, y) o:add(x, y, (y <= by - 40) and R.slate[1] or R.slate[2]) end)
  crack(o, cx - 11, by - 27, 8, R.stone[1], 345)
  crack(o, cx + 10, by - 8, 6, R.stone[1], 346)
  mossify(o, slab, 347, 2, 0.45); mossify(o, rim, 348, 2, 0.4); mossify(o, body, 349, 1, 0.25)
  bush(o, cx - 18, by - 3, 4, 2, 8, R.moss, 350, -0.5, -1, 2, 4)
  bush(o, cx + 19, by - 4, 4, 2, 8, R.moss, 351, 0.5, -1, 2, 4)
  if lit then
    for x = cx - 17, cx + 17 do o:add(x, by - 37, R.blue[4]); end
    for y = by - 37, by - 30 do o:add(cx - 18, y, R.blue[3]); o:add(cx + 18, y, R.blue[3]) end
  end
  commit(o)
  if lit then
    glow(cx, by - 37, 26, R.blue[3], 0.35, 8)
    glowRune(cx - 12, by - 26, 2, R.blue)
    glowRune(cx - 1, by - 26, 7, R.blue)
    glowRune(cx + 9, by - 26, 4, R.blue)
    glow(cx, by - 56, 20, R.blue[3], 0.55)
    local c = M(); crystalShape(c, cx + 0.5, by - 56, 22, 6.5); commit(c)
    glow(cx, by - 58, 6, R.blue[5], 0.35)
  end
end

local function shard(o, bx, by, hgt, a, w, ramp)
  local dx, dy = sin(a), -cos(a)
  local px, py = cos(a), sin(a)
  local sh = 0.72
  local P = { { bx - px * w, by - py * w }, { bx - px * w + dx * hgt * sh, by - py * w + dy * hgt * sh }, { bx + dx * hgt, by + dy * hgt },
    { bx + px * w + dx * hgt * sh, by + py * w + dy * hgt * sh }, { bx + px * w, by + py * w } }
  local m = mPoly(P)
  m:each(function(x, y)
    local rx, ry = x + 0.5 - bx, y + 0.5 - by
    local side, along = rx * px + ry * py, rx * dx + ry * dy
    local l
    if abs(side) < 0.6 then l = 5 elseif side < 0 then l = 4 else l = 2 end
    if along > hgt * sh then l = (side < 0) and 5 or 3 end
    if (not m:has(x + 1, y) or not m:has(x, y + 1)) and side > 0 then l = 1 end
    o:add(x, y, ramp[l])
  end)
end

local function redCrystals(cx, by)
  glow(cx, by - 18, 34, R.red[3], 0.4, 28)
  local o = M()
  local S = { { -24, 10, -0.95, 2.6 }, { 24, 12, 0.85, 2.6 }, { -17, 22, -0.55, 3.2 }, { 18, 24, 0.5, 3.2 }, { -9, 30, -0.3, 3.6 },
    { 10, 32, 0.25, 3.6 }, { 0, 44, 0.02, 4.4 }, { -5, 15, -0.12, 2.8 }, { 6, 13, 0.18, 2.8 } }
  for _, s in ipairs(S) do shard(o, cx + s[1], by - 6, s[2], s[3], s[4], R.red) end
  commit(o)
  local d = M()
  local mound = mEllipse(cx, by - 3, 28, 6)
  shade(d, mound, R.dirt, { base = 3, lo = 2, noise = 0.35, ns = 2, seed = 360 })
  local s = seed; seed = 361
  for _ = 1, 14 do
    local px, py = cx + rr(-24, 24), by - rr(1, 6)
    if mound:has(floor(px), floor(py)) then d:add(px, py, R.dirt[5]); d:add(px + 1, py + 1, R.dirt[1]) end
  end
  for _ = 1, 5 do
    local px = cx + rr(-22, 22)
    shard(d, px, by - 3, rr(4, 7), rr(-0.6, 0.6), 1.4, R.red)
  end
  seed = s
  commit(d)
  for _, s2 in ipairs(S) do
    if s2[2] > 20 then glow(cx + s2[1] + sin(s2[3]) * s2[2] * 0.7, by - 6 - cos(s2[3]) * s2[2] * 0.7, 4, R.red[5], 0.3) end
  end
end

local function portal(cx, by)
  local cy = by - 32
  glow(cx, cy, 34, R.purple[3], 0.45, 40)
  local o = M()
  local outer = mEllipse(cx, cy, 25, 33):filter(function(x, y) return y < by - 5 end)
  local innerM = mEllipse(cx, cy, 15, 24)
  local arch = M(); outer:each(function(x, y) if not innerM:has(x, y) then arch:add(x, y) end end)
  shade(o, arch, R.pstone, { base = 3, noise = 0.25, ns = 2, seed = 371, grad = true, gx = 1, gy = 0.3 })
  arch:each(function(x, y)
    local a = atan(y + 0.5 - cy, x + 0.5 - cx)
    local seg = (a + pi) / (pi / 7)
    if seg - floor(seg) < 0.11 then o:add(x, y, R.pstone[1]) end
  end)
  -- portal dalam: pita berputar
  innerM:filter(function(x, y) return y < by - 5 end):each(function(x, y)
    local dx, dy = (x + 0.5 - cx) / 15, (y + 0.5 - cy) / 24
    local d = sqrt(dx * dx + dy * dy)
    local a = atan(dy, dx)
    d = d + 0.07 * sin(a * 3 + d * 9)
    local l = d > 0.86 and 5 or (d > 0.7 and 4 or (d > 0.5 and 3 or (d > 0.28 and 2 or 1)))
    o:add(x, y, R.purple[l])
  end)
  -- tangga
  local st1 = mRect(cx - 22, by - 6, 45, 3)
  local st2 = mRect(cx - 26, by - 3, 53, 3)
  shade(o, st1, R.pstone, { base = 4, lo = 2, seed = 372, noise = 0.2 })
  shade(o, st2, R.pstone, { base = 3, lo = 2, seed = 373, noise = 0.2 })
  mossify(o, arch, 374, 1, 0.25)
  commit(o)
  local r = M()
  local s = seed; seed = 380
  for side = -1, 1, 2 do
    for k = 1, 3 do
      local sx2 = cx + side * rr(18, 26)
      local m = mBez({ cx + side * rr(26, 32), by - 1 }, { sx2 + side * 6, cy + 10 }, { cx + side * rr(10, 22), cy - 18 }, { cx + side * rr(2, 14), cy - rr(26, 36) }, rr(1.8, 2.6), 0.6, 26)
      shade(r, m, R.bark, { base = 3, lo = 2, noise = 0.25, seed = 381 + k })
    end
    leaf(r, cx + side * 26, cy - 6, side > 0 and -0.6 or (pi + 0.6), 5, 1.6, R.leaf, 3)
    leaf(r, cx + side * 28, by - 6, side > 0 and -0.3 or (pi + 0.3), 5, 1.6, R.leaf, 4)
  end
  seed = s
  commit(r)
  glow(cx, cy, 12, R.purple[5], 0.18, 18)
end

-- ================================================================= UI (baris 4)
local function cornerOrnament(x0, y0, x1, y1)
  local o = M()
  -- sulur tepi
  shade(o, mBez({ x1, y1 - 3 }, { x0 + 50, y1 - 6 }, { x0 + 18, y1 - 2 }, { x0 + 6, y1 - 6 }, 1.6, 2.6, 24), R.bark, { base = 3, lo = 2 })
  shade(o, mBez({ x0 + 5, y1 - 6 }, { x0 + 2, y0 + 40 }, { x0 + 10, y0 + 20 }, { x0 + 4, y0 }, 2.6, 1.2, 24), R.bark, { base = 3, lo = 2 })
  shade(o, mBez({ x0 + 8, y1 - 10 }, { x0 + 14, y0 + 30 }, { x0 + 4, y0 + 18 }, { x0 + 12, y0 + 6 }, 1.4, 0.8, 20), R.bark, { base = 4, lo = 2 })
  bezLine(o, { x0 + 30, y1 - 6 }, { x0 + 40, y1 - 14 }, { x0 + 48, y1 - 6 }, { x0 + 44, y1 - 10 }, R.bark[4], 16)
  bush(o, x0 + 10, y0 + 22, 6, 18, 26, R.leaf, 401, 0.6, -0.3, 4, 8)
  bush(o, x0 + 30, y1 - 10, 16, 5, 22, R.leaf, 402, 0, -1, 4, 8)
  -- filigri emas di sudut
  local gx, gy = x0 + 12, y1 - 14
  local g = mPoly({ { gx, gy - 10 }, { gx + 9, gy }, { gx, gy + 10 }, { gx - 9, gy } })
  shade(o, g, R.gold, { base = 3, lo = 2, rim2 = true })
  for _, c in ipairs({ { gx + 11, gy - 4 }, { gx - 4, gy - 11 }, { gx + 15, gy + 4 } }) do
    local ring = mEllipse(c[1], c[2], 3.2, 3.2)
    ring:cut(mEllipse(c[1], c[2], 1.6, 1.6))
    shade(o, ring, R.gold, { base = 3, lo = 1 })
  end
  shade(o, mCap(gx + 9, gy, gx + 30, gy + 6, 1.2, 0.8), R.gold, { base = 4 })
  shade(o, mCap(gx, gy - 10, gx + 2, gy - 28, 1.2, 0.8), R.gold, { base = 4 })
  local gem = mEllipse(gx + 0.5, gy + 0.5, 3.4, 3.4)
  gem:each(function(x, y) o:add(x, y, (x < gx and y < gy) and { 255, 224, 140 } or { 230, 150, 40 }) end)
  o:add(gx - 1, gy - 1, { 255, 250, 220 })
  commit(o)
  glow(gx, gy, 9, R.gold[4], 0.3)
end

local function scrollEnd(o, x, cy, dir)
  local outer = mEllipse(x, cy, 9, 10)
  shade(o, outer, R.warm, { base = 3, lo = 2, rim2 = true, noise = 0.2, seed = 410 + dir })
  -- spiral
  local px, py
  for t = 0, 14, 0.25 do
    local rad = 7.5 * (1 - t / 15)
    local a = t * 0.9 * dir
    local x2, y2 = x + cos(a) * rad, cy + sin(a) * rad * 1.05
    if px then line(o, px, py, x2, y2, R.warm[1], true) end
    px, py = x2, y2
  end
  -- "kepala" batu
  local head = mPoly({ { x + dir * 4, cy - 10 }, { x + dir * 2, cy - 16 }, { x - dir * 4, cy - 15 }, { x - dir * 6, cy - 9 } })
  shade(o, head, R.warm, { base = 3, lo = 2 })
  o:add(x - dir * 1, cy - 13, R.warm[1])
end

local function stonePanel(x0, y0, x1, y1)
  local o = M()
  local cy = floor((y0 + y1) / 2)
  local frame = mRect(x0 + 8, y0 + 2, x1 - x0 - 16, y1 - y0 - 4)
  shade(o, frame, R.stone, { base = 3, lo = 2, rim2 = true, noise = 0.2, seed = 420 })
  local inner = mRect(x0 + 12, y0 + 6, x1 - x0 - 24, y1 - y0 - 12)
  inner:each(function(x, y)
    local l = 3
    if not inner:has(x, y - 1) or not inner:has(x - 1, y) then l = 1 end
    if not inner:has(x, y + 1) or not inner:has(x + 1, y) then l = 4 end
    if vnoise(x, y, 4, 421) > 0.72 then l = l + 1 elseif vnoise(x, y, 4, 422) < 0.2 then l = l - 1 end
    o:add(x, y, R.slate[max(1, min(5, l))])
  end)
  crack(o, x0 + 40, y0 + 7, 10, R.slate[1], 423)
  crack(o, x1 - 34, y0 + 8, 9, R.slate[1], 424)
  scrollEnd(o, x0 + 9, cy + 2, 1)
  scrollEnd(o, x1 - 9, cy + 2, -1)
  bush(o, x0 + 16, y0 + 2, 8, 2, 12, R.leaf, 425, 0.3, -1, 3, 5)
  bush(o, x1 - 16, y0 + 2, 8, 2, 12, R.leaf, 426, -0.3, -1, 3, 5)
  bush(o, x0 + 20, y1 - 1, 6, 2, 8, R.moss, 427, 0, 1, 2, 4)
  commit(o)
end

local function woodPanel(x0, y0, x1, y1)
  local o = M()
  local frame = M()
  for x = x0 + 4, x1 - 4 do
    local t = floor(vnoise(x, 0, 3, 431) * 3)
    for y = y0 + t, y1 - 4 do frame:add(x, y) end
  end
  shade(o, frame, R.stone, { base = 4, lo = 2, noise = 0.25, ns = 3, seed = 432 })
  local gold = mRect(x0 + 10, y0 + 8, x1 - x0 - 19, y1 - y0 - 18)
  gold:each(function(x, y)
    local edge = not gold:has(x, y - 1) or not gold:has(x - 1, y) or not gold:has(x + 1, y) or not gold:has(x, y + 1)
    if edge then o:add(x, y, (y == y0 + 8 or x == x0 + 10) and R.gold[4] or R.gold[2]) end
  end)
  local inner = mRect(x0 + 11, y0 + 9, x1 - x0 - 21, y1 - y0 - 20)
  inner:each(function(x, y)
    local l = 3
    if not inner:has(x, y - 1) then l = 1 end
    local v = vnoise(x, y, 5, 433)
    if v > 0.7 then l = 4 elseif v < 0.3 then l = 2 end
    if hash(x, y, 434) < 0.06 then l = l - 1 end
    o:add(x, y, R.wood[max(1, min(5, l))])
  end)
  -- kaki
  shade(o, mRect(x0 + 8, y1 - 4, 6, 4), R.stone, { base = 3, lo = 2 })
  shade(o, mRect(x1 - 14, y1 - 4, 6, 4), R.stone, { base = 3, lo = 2 })
  mossify(o, frame, 435, 1, 0.2)
  commit(o)
  local cy = floor((y0 + y1) / 2) - 2
  for _, gx in ipairs({ x0 + 4, x1 - 4 }) do
    local d = M()
    shade(d, mPoly({ { gx, cy - 5 }, { gx + 4, cy }, { gx, cy + 5 }, { gx - 4, cy } }), R.gold, { base = 3, lo = 2, rim2 = true })
    commit(d)
  end
end

local function vineBorder(x0, x1, cy)
  local o = M()
  bush(o, (x0 + x1) / 2, cy - 4, (x1 - x0) / 2, 4, 60, R.leaf, 441, 0, -1, 4, 8)
  for k = 0, 1 do
    local m = M()
    local px, py
    for x = x0, x1, 2 do
      local y = cy + 2.6 * sin(x / 7 + k * pi)
      if px then mCap(px, py, x, y, 1.6, 1.6, m) end
      px, py = x, y
    end
    shade(o, m, R.bark, { base = 3 + k, lo = 2 })
  end
  bush(o, (x0 + x1) / 2, cy + 3, (x1 - x0) / 2, 2, 22, R.leaf, 442, 0, 1, 3, 5)
  commit(o)
  local gx = floor((x0 + x1) / 2) + 14
  glow(gx, cy, 9, R.gold[4], 0.3)
  local d = M()
  shade(d, mPoly({ { gx, cy - 6 }, { gx + 5, cy }, { gx, cy + 6 }, { gx - 5, cy } }), R.gold, { base = 3, lo = 2, rim2 = true })
  d:add(gx - 1, cy - 2, R.gold[5])
  commit(d)
end

-- ================================================================= SUSUN SHEET
local COLS = { 40, 120, 200, 280, 360, 440 }
for i, P in ipairs(POSES) do character(COLS[i], 66, P) end
if true then -- kristal kecil di depan pose jongkok
  local cx, cy = COLS[6] + 14, 63
  glow(cx, cy, 7, R.blue[3], 0.5)
  local c = M(); crystalShape(c, cx, cy, 6, 3); commit(c)
end

groundBlock(5, 78)
roots(84, 76)
bridge(161, 86)
runePillar(280, 138)
mushrooms(362, 138)
hangingMoss(402, 78)

runeTablet(40, 150, 214)
dolmen(120, 156, 214)
pedestal(200, 214, false)
pedestal(280, 214, true)
redCrystals(360, 214)
portal(440, 216)

cornerOrnament(2, 212, 82, 266)
stonePanel(92, 228, 198, 262)
woodPanel(214, 222, 334, 264)
vineBorder(344, 476, 248)

-- ================================================================= OUTPUT
local pc = app.pixelColor
local params = app.params or {}
-- default latar transparan (siap di-slice); --script-param bg=1 untuk latar gelap
local opaque = params.bg == "1"
local function toImage(scale)
  local img = Image(W * scale, H * scale, ColorMode.RGB)
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      local c = canvas[y * W + x + 1]
      local v
      if opaque or (c ~= BG and not c.ga) then
        v = pc.rgba(floor(c[1] + 0.5), floor(c[2] + 0.5), floor(c[3] + 0.5), 255)
      elseif c.ga then
        v = pc.rgba(floor(c.gc[1] + 0.5), floor(c.gc[2] + 0.5), floor(c.gc[3] + 0.5), floor(c.ga * 255 + 0.5))
      else
        v = pc.rgba(0, 0, 0, 0)
      end
      for b = 0, scale - 1 do for a = 0, scale - 1 do img:drawPixel(x * scale + a, y * scale + b, v) end end
    end
  end
  return img
end

local spr = Sprite(W, H, ColorMode.RGB)
spr.cels[1].image = toImage(1)
spr.layers[1].name = "forest_sheet"
if params.out and params.out ~= "" then spr:saveCopyAs(params.out) end
if params.preview and params.preview ~= "" then
  local big = Sprite(W * 3, H * 3, ColorMode.RGB)
  big.cels[1].image = toImage(3)
  big:saveCopyAs(params.preview)
  big:close()
end
app.refresh()
