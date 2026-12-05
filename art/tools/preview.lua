-- Mock-up layar level 1 (960x540) dari aset hasil build_art.lua, untuk cek gaya.
--   aseprite.exe -b --script-param root=. --script-param out=preview.png --script art/tools/preview.lua
local ROOT = app.params["root"] or "."
local OUT = app.params["out"] or (ROOT .. "/art/export/preview_mock.png")
local E = ROOT .. "/art/export/"
local function load(n) return Image { fromFile = E .. n } end

local LEVEL = {
  "################################",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "#........####..........o.......#",
  "#........####.......%%%%%......#",
  "#......##...........^^^^^......#",
  "#......##......................#",
  "#.............==...........RRRR#",
  "#....##.......##...~~......RRRR#",
  "#....##..|....##...##......RRRR#",
  "#.P......|....##...##......RRRR#",
  "################################",
  "################################",
}
local T = 15
local img = Image(480, 270, ColorMode.RGB)
img:drawImage(load("bg_flat.png"), Point(0, 0))
local tiles = load("tiles.png")
local NAMES = { "grass_top", "grass_left", "grass_right", "grass_single", "dirt", "dirt_left", "dirt_right",
  "dirt_bottom", "dirt_alt", "altar_stone", "foam", "hazard", "socket_empty", "socket_filled",
  "bridge_closed", "bridge_open", "seal_closed", "seal_open" }
local IDX = {}
for i, n in ipairs(NAMES) do IDX[n] = i - 1 end
local function ch(c, r)
  local row = LEVEL[r + 1]
  if not row or c < 0 or c >= #row then return "#" end
  return row:sub(c + 1, c + 1)
end
local function solid(c) return c == "#" end
local function tileFor(c, r)
  local k = ch(c, r)
  if k == "=" then return "altar_stone" elseif k == "~" then return "foam" elseif k == "^" then return "hazard"
  elseif k == "o" then return "socket_empty" elseif k == "%" then return "bridge_closed" elseif k == "|" then return "seal_closed" end
  if k ~= "#" then return nil end
  local up, l, rt, dn = not solid(ch(c, r - 1)), not solid(ch(c - 1, r)), not solid(ch(c + 1, r)), not solid(ch(c, r + 1))
  if up and l and rt then return "grass_single" elseif up and l then return "grass_left" elseif up and rt then return "grass_right"
  elseif up then return "grass_top" elseif l then return "dirt_left" elseif rt then return "dirt_right" elseif dn then return "dirt_bottom" end
  return ((c * 7 + r * 3) % 9 == 0) and "dirt_alt" or "dirt"
end
for r = 0, #LEVEL - 1 do
  for c = 0, 31 do
    local n = tileFor(c, r)
    if n then
      local t = Image(tiles, Rectangle(IDX[n] * T, 0, T, T))
      img:drawImage(t, Point(c * T, r * T))
    end
  end
end
-- altar: zona RRRR (kolom 27-30, baris 12-15) -> alas di baris 16
local altar = load("altar.png")
img:drawImage(Image(altar, Rectangle(0, 0, 64, 56)), Point(27 * T + 30 - 32, 16 * T - 56))
local courier = load("courier.png")
img:drawImage(Image(courier, Rectangle(16 * 4, 0, 16, 16)), Point(2 * T, 16 * T - 16))
local relic = load("relic.png")
img:drawImage(Image(relic, Rectangle(13 * 3, 0, 13, 13)), Point(2 * T - 8, 16 * T - 17))
img:resize(960, 540)
img:saveAs(OUT)

-- lembar sprite diperbesar 6x
local function sheet(name, scale)
  local s = load(name .. ".png")
  s:resize(s.width * scale, s.height * scale)
  local bg = Image(s.width, s.height, ColorMode.RGB)
  bg:clear(app.pixelColor.rgba(110, 170, 220, 255))
  bg:drawImage(s, Point(0, 0))
  bg:saveAs((app.params["sheets"] or (ROOT .. "/art/export/")) .. "zoom_" .. name .. ".png")
end
sheet("courier", 8); sheet("relic", 10); sheet("tiles", 6); sheet("altar", 5); sheet("shard_icon", 10)
