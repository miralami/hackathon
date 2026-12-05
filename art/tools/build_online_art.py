"""
Susun spritesheet game dari paket aset online (lihat art/CREDITS.md).

Paket asli TIDAK disimpan di repo (lisensi Magic Items melarang mengedarkan file aslinya).
Unduh sendiri, ekstrak, lalu jalankan dari root repo:

  python art/tools/build_online_art.py --hf "<folder 'Legacy-Fantasy - High Forest 2.3'>" \
      --items "<folder '32 Animated Fantasy Magic Items - 48x48 Pixel Art Pack'>"

Hasil (semua dalam piksel game 1:1, kecuali latar 480x270 yang digambar 2x) di art/export/:
  tiles.png      18 tile 30x30 (urutan sama dengan TILE di src/scenes/delivery/art.ts)
  relic.png      6 frame 24x24 (pristine 0-1, chipped 2, cracked 3, critical 4, shattered 5)
  relic_big.png  48x48 (layar judul)
  altar.png      4 frame 132x104 (idle, scan, accept, reject)
  bg_flat.png    480x270 (langit + pinus berlapis + pohon besar, warna asli)
  decor.png      11 dekorasi 64x64 (2x), rata bawah
  grass_front.png 4 x 30x14 ujung rumput (lapisan depan, menutupi kaki)
  socket.png     10 frame 48x48 ancient idol (0 kosong, 1-9 terisi beranimasi)
Butuh Pillow.
"""
import argparse
import colorsys
import os

from PIL import Image, ImageDraw, ImageEnhance

p = argparse.ArgumentParser()
p.add_argument("--hf", required=True)
p.add_argument("--items", required=True)
p.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "export"))
a = p.parse_args()
OUT = os.path.abspath(a.out)
os.makedirs(OUT, exist_ok=True)


def hf(rel):
    return Image.open(os.path.join(a.hf, rel)).convert("RGBA")


def item(name):
    return Image.open(os.path.join(a.items, name + ".png")).convert("RGBA")


TILES = hf("Assets/Tiles.png")
ROCKS = hf("Assets/Props-Rocks.png")
T = 30


def up2(im):
    """Skala 2x nearest: 1 px paket = 2 px game, sama seperti contoh peta High Forest."""
    return im.resize((im.width * 2, im.height * 2), Image.NEAREST)


def tile_at(x, y):
    """Satu tile game 30x30 = potongan 15x15 paket (koordinat piksel paket) diperbesar 2x."""
    return up2(TILES.crop((x, y, x + 15, y + 15)))


def fit(src, w, h, anchor="bottom"):
    """Tempel src (tanpa skala) di tengah kanvas w x h, rata bawah atau tengah."""
    src = src.crop(src.getbbox())
    im = Image.new("RGBA", (w, h))
    x = (w - src.width) // 2
    y = h - src.height if anchor == "bottom" else (h - src.height) // 2
    im.alpha_composite(src, (x, max(0, y)) if src.height <= h else (x, 0))
    return im


def hue_shift(im, target_h, sat_mul=1.25, val_mul=1.15):
    px = im.load()
    out = im.copy()
    o = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, al = px[x, y]
            if not al:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            r2, g2, b2 = colorsys.hsv_to_rgb(target_h, min(1, s * sat_mul + 0.15), min(1, v * val_mul))
            o[x, y] = (int(r2 * 255), int(g2 * 255), int(b2 * 255), al)
    return out


def alpha_mul(im, k):
    out = im.copy()
    r, g, b, al = out.split()
    al = al.point(lambda v: int(v * k))
    return Image.merge("RGBA", (r, g, b, al))


def recolor_bright(im, rgb, thresh=110):
    """Warnai ulang piksel terang/jenuh (rune bercahaya) ke warna lain, terang dipertahankan."""
    out = im.copy()
    o = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, al = o[x, y]
            if al and max(r, g, b) - min(r, g, b) > 50 and max(r, g, b) > thresh:
                k = max(r, g, b) / 255
                o[x, y] = (int(rgb[0] * k), int(rgb[1] * k), int(rgb[2] * k), al)
    return out


def half(im):
    """Perkecil 2x untuk benda kecil (relik di punggung): rata-rata kotak + ambang alfa."""
    sm = im.resize((im.width // 2, im.height // 2), Image.BOX)
    r, g, b, al = sm.split()
    al = al.point(lambda v: 255 if v > 110 else 0)
    return Image.merge("RGBA", (r, g, b, al))


# Rune biru (13x15) dari Props-Rocks, untuk segel/batu altar.
RUNE = ROCKS.crop((145, 256, 160, 272))
RUNE = RUNE.crop(RUNE.getbbox())

# ---------------- tiles (1 tile paket 16px -> 1 tile game, skala 2x) ----------------
# Blok rumput kiri-atas Tiles.png: kolom 0 tepi kiri, 16-63 tengah, 64-79 tepi kanan;
# rumput mulai y=8 (ujung rumput tepat di tepi atas tile), isi gelap y 32-63, batu bawah y 64-79.
tiles = []
tiles.append(tile_at(20, 8))  # 0 grass_top
tiles.append(tile_at(0, 8))  # 1 grass_left
tiles.append(tile_at(65, 8))  # 2 grass_right
gs = Image.new("RGBA", (T, T))
gs.alpha_composite(tile_at(0, 8).crop((0, 0, 16, T)), (0, 0))
gs.alpha_composite(tile_at(65, 8).crop((16, 0, T, T)), (16, 0))
tiles.append(gs)  # 3 grass_single
tiles.append(tile_at(20, 36))  # 4 dirt
tiles.append(tile_at(0, 36))  # 5 dirt_left
tiles.append(tile_at(65, 36))  # 6 dirt_right
tiles.append(tile_at(24, 65))  # 7 dirt_bottom
tiles.append(tile_at(36, 44))  # 8 dirt_alt
# 9 altar_stone: bata reruntuhan diwarnai oranye (batu banting).
tiles.append(up2(hue_shift(TILES.crop((163, 194, 178, 209)), 0.07)))
# 10 foam: jamur merah kecil (tidak dipakai level sekarang).
tiles.append(fit(up2(TILES.crop((321, 250, 335, 272)).crop((0, 7, 14, 22))), T, T))
# 11 hazard: jamur merah kecil (memantulkan kurir), skala 2x.
tiles.append(fit(up2(TILES.crop((241, 241, 254, 256))), T, T))
# 12-13 soket: batu rune melayang (item); kosong = redup, terisi = terang + kristal.
stone = item("floating rune stone")
stone = stone.crop(stone.getbbox())
empty = fit(alpha_mul(stone, 0.85), T, T)
tiles.append(empty)
filled = fit(stone, T, T)
shard = half(item("magic crystal"))
filled.alpha_composite(shard.crop(shard.getbbox()), (T // 2 - 7, 0))
tiles.append(filled)
# 14-15 jembatan: papan kayu 2x; tertutup = bayangan transparan.
plank = up2(TILES.crop((81, 94, 96, 106)))
closed = Image.new("RGBA", (T, T))
closed.alpha_composite(alpha_mul(plank, 0.35), (0, 0))
tiles.append(closed)
op = Image.new("RGBA", (T, T))
op.alpha_composite(plank, (0, 0))
tiles.append(op)
# 16-17 segel: dinding bata reruntuhan berlumut 2x + rune biru; terbuka = sisa samar.
# 18 segel polos (bata tanpa rune), dipakai berselang-seling per baris supaya rune tidak berulang rapat.
brickwall = up2(ImageEnhance.Brightness(TILES.crop((161, 193, 176, 208))).enhance(1.6))  # diterangkan supaya penghalang jelas
seal = brickwall.copy()
seal.alpha_composite(recolor_bright(RUNE, (150, 230, 255)), ((T - RUNE.width) // 2, (T - RUNE.height) // 2))
tiles.append(seal)
tiles.append(alpha_mul(brickwall, 0.16))
tiles.append(brickwall)
sheet = Image.new("RGBA", (T * len(tiles), T))
for i, t in enumerate(tiles):
    sheet.alpha_composite(t, (i * T, 0))
sheet.save(os.path.join(OUT, "tiles.png"))
# Rumput depan (4 x 30x14): ujung rumput tile 0-3, digambar SETELAH kurir sedikit di atas
# permukaan tile, supaya kaki tertutup rumput sementara collider tetap di tepi tile (sejajar jembatan).
front = Image.new("RGBA", (T * 4, 14))
for i in range(4):
    front.alpha_composite(tiles[i].crop((0, 0, T, 14)), (i * T, 0))
front.save(os.path.join(OUT, "grass_front.png"))

# ---------------- soket: ancient idol (Magic Items), 48x48 ----------------
# Frame 0 = kosong (bola dan mata redup), frame 1-9 = terisi (animasi GIF asli, bola bercahaya).
idol = item("ancient idol")
dim = idol.copy()
dp = dim.load()
for yy in range(dim.height):
    for xx in range(dim.width):
        r_, g_, b_, a_ = dp[xx, yy]
        glow = min(r_, g_, b_) > 165 or (r_ > 215 and g_ > 190 and b_ < 170)  # bola putih / mata kuning
        if a_ and glow:
            v = int((r_ + g_ + b_) / 3 * 0.42)
            dp[xx, yy] = (v, v + 4, v + 14, a_)
gif = Image.open(os.path.join(a.items, "ancient idol.gif"))
idol_frames = [dim]
for k in range(getattr(gif, "n_frames", 1)):
    gif.seek(k)
    idol_frames.append(gif.convert("RGBA"))
sheet = Image.new("RGBA", (48 * len(idol_frames), 48))
for k, f in enumerate(idol_frames):
    sheet.alpha_composite(f, (k * 48, 0))
sheet.save(os.path.join(OUT, "socket.png"))

# ---------------- dekorasi (2x, sel 64x64, rata bawah) ----------------
# 0 lavender, 1 bunga biru tinggi, 2 bunga biru pendek, 3 ekor kucing, 4 ekor kucing rumpun,
# 5 pakis, 6 rumput, 7 jamur kecil, 8 jamur kecil 2, 9 batu lumut kecil, 10 batu lumut sedang
DECOR = [
    TILES.crop((272, 272, 288, 304)), TILES.crop((242, 272, 256, 304)), TILES.crop((258, 272, 272, 290)),
    TILES.crop((256, 293, 272, 320)), TILES.crop((256, 325, 272, 352)), TILES.crop((320, 355, 352, 386)),
    TILES.crop((352, 272, 368, 288)), TILES.crop((241, 241, 254, 256)), TILES.crop((320, 250, 336, 272)),
    ROCKS.crop((176, 105, 192, 128)), ROCKS.crop((193, 97, 223, 128)),
]
D = 64
sheet = Image.new("RGBA", (D * len(DECOR), D))
for i, d in enumerate(DECOR):
    sheet.alpha_composite(fit(up2(d), D, D), (i * D, 0))
sheet.save(os.path.join(OUT, "decor.png"))

# ---------------- kurir ----------------
# Kurir bertudung TIDAK dari paket ini: courier.png (16x16, dibuat tim di Aseprite) dipakai apa adanya.

# ---------------- relik ----------------
crystal = item("magic crystal")
crystal.save(os.path.join(OUT, "relic_big.png"))
small = half(crystal)
R = 24


def relic_frame(cracks, dim=False, sparkle=False):
    im = Image.new("RGBA", (R, R))
    im.alpha_composite(small, (0, 0))
    if dim:
        im = Image.blend(im, Image.new("RGBA", im.size, (40, 30, 70, 0)), 0.0)
        px = im.load()
        for y in range(R):
            for x in range(R):
                r, g, b, al = px[x, y]
                if al:
                    px[x, y] = (int(r * 0.75), int(g * 0.7), int(b * 0.85), al)
    d = ImageDraw.Draw(im)
    ink = (27, 16, 40, 255)
    for pts in cracks:
        d.line(pts, fill=ink, width=1)
    if sparkle:
        d.point([(9, 8), (10, 7), (8, 7), (9, 6)], fill=(255, 255, 255, 255))
    # potong retakan yang keluar dari siluet kristal
    mask = small.getchannel("A")
    im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", im.size, 0), mask))
    return im


C1 = [(13, 6), (12, 9), (14, 11)]
C2 = [(12, 9), (10, 13), (12, 16), (11, 19)]
C3 = [(14, 11), (17, 13)]
C4 = [(10, 13), (7, 14)]
C5 = [(12, 16), (15, 18)]
rel = [
    relic_frame([]),
    relic_frame([], sparkle=True),
    relic_frame([C1]),
    relic_frame([C1, C2, C3]),
    relic_frame([C1, C2, C3, C4, C5], dim=True),
]
shat = Image.new("RGBA", (R, R))
for (x0, y0, x1, y1), (dx, dy) in zip([(4, 2, 11, 9), (12, 3, 19, 10), (6, 11, 13, 18), (13, 12, 20, 20)], [(-3, -1), (3, -2), (-4, 4), (3, 3)]):
    piece = small.crop((x0, y0, x1, y1))
    shat.alpha_composite(piece, (max(0, x0 + dx), max(0, y0 + dy)))
rel.append(shat)
sheet = Image.new("RGBA", (R * len(rel), R))
for i, f in enumerate(rel):
    sheet.alpha_composite(f, (i * R, 0))
sheet.save(os.path.join(OUT, "relic.png"))

# ---------------- altar ----------------
AW, AH = 132, 104
LIGHT = {"idle": (180, 140, 240), "scan": (143, 211, 255), "accept": (155, 225, 93), "reject": (255, 107, 91)}
left = ROCKS.crop((71, 177, 111, 255))
left = left.crop(left.getbbox())
right = left.transpose(Image.FLIP_LEFT_RIGHT)
lintel = ROCKS.crop((243, 174, 285, 192))
tablet = item("mystic rune tablet")
tablet = tablet.crop(tablet.getbbox())
ball = item("crystal ball")
ball = half(ball.crop(ball.getbbox()))
alt = []
for k in ("idle", "scan", "accept", "reject"):
    im = Image.new("RGBA", (AW, AH))
    im.alpha_composite(recolor_bright(tablet, LIGHT[k], 90), ((AW - tablet.width) // 2, AH - tablet.height))
    im.alpha_composite(left, (0, AH - left.height))
    im.alpha_composite(right, (AW - right.width, AH - right.height))
    for i in range(3):
        im.alpha_composite(lintel, (4 + i * 41, AH - left.height - 12))
    rune = recolor_bright(RUNE, LIGHT[k])
    im.alpha_composite(rune, (13, AH - left.height + 22))
    im.alpha_composite(rune, (AW - 13 - rune.width, AH - left.height + 22))
    im.alpha_composite(ball, ((AW - ball.width) // 2, AH - left.height - 12 - ball.height + 4))
    alt.append(im)
sheet = Image.new("RGBA", (AW * len(alt), AH))
for i, f in enumerate(alt):
    sheet.alpha_composite(f, (i * AW, 0))
sheet.save(os.path.join(OUT, "altar.png"))

# ---------------- latar (480x270, digambar 2x; warna asli paket) ----------------
bg = hf("Background/Background.png").crop((0, 0, 480, 270))
trees = hf("Trees/Background.png")
light = [trees.crop((x0, 0, x1, 256)) for x0, x1 in [(352, 448), (464, 560), (576, 703)]]
dark = [trees.crop((x0, 0, x1, 256)) for x0, x1 in [(0, 96), (112, 208), (224, 351)]]


def strip(parts, y, x, step_off):
    i = 0
    while x < 480:
        bg.alpha_composite(parts[i % len(parts)], (x, y))
        x += parts[i % len(parts)].width - step_off
        i += 1


strip(light, 30, -20, 10)
strip(dark, 80, -50, 14)
# Pinus besar (Green-Tree) dan batang pohon raksasa (Tiles) di depan, terpotong tepi layar seperti contoh.
pine = hf("Trees/Green-Tree.png").crop((0, 0, 110, 370))
pine = pine.crop(pine.getbbox())
trunk = TILES.crop((160, 0, 192, 160))
trunk = trunk.crop(trunk.getbbox())
for px_ in (-30, 330):
    bg.alpha_composite(pine, (px_, 270 - pine.height + 40))
bg.alpha_composite(up2(trunk).crop((0, 0, up2(trunk).width, 270)), (200, 0))
# Semak (kolom kanan Tiles.png) di kaki latar, terlihat lewat lubang dan di belakang lantai.
bushes = [TILES.crop((273, y0, 400, y0 + 48)) for y0 in (0, 48, 96, 144)]
bushes = [b.crop(b.getbbox()) for b in bushes]
x = -30
i = 0
while x < 480:
    b = bushes[(i * 3) % len(bushes)]
    bg.alpha_composite(b, (x, 236 - b.height - (i % 2) * 8))
    x += b.width - 40
    i += 1
bg.save(os.path.join(OUT, "bg_flat.png"))
print("selesai ->", OUT)
