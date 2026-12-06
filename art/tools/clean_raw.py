"""
Bersihkan hasil mentah Gemini (art/raw/raw (1..6).jpg) menjadi sprite pixel-art rapi di art/export/.
Alat saja (Python + Pillow + numpy), bukan dependency game. Jalankan dari root repo:

    python art/tools/clean_raw.py            # tulis semua sheet + atlas + lembar kontak
    python art/tools/clean_raw.py --measure  # hanya ukur pitch tiap raw (untuk mengisi cuts.json)

Daftar potong ditulis tangan di art/raw/cuts.json. Langkah per sel:
1. pitch (piksel gambar per art pixel) + offset grid diukur dari tepi warna, dicatat di cuts.json;
2. downsample per blok dengan warna MODUS (bukan rata-rata);
3. latar magenta (dua nada) -> transparan, sisa pinggiran kemerahan-ungu dibuang (despill);
4. glow lembut di sekitar objek ikut terbuang oleh langkah 3; game menggambar glow sendiri;
5. palet dikunci ke forest_sheet.png + maks. 16 warna tambahan (artefak JPG hilang, semua serasi);
6. outline 1 px #11131A di tepi terang, lubang 1 px diisi;
7. animasi: kaki frame darat sejajar baseline yang sama, x di tengah titik kaki.
Keluaran deterministik (tanpa acak).
"""
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW = os.path.join(ROOT, "art", "raw")
OUT = os.path.join(ROOT, "art", "export")
OUTLINE = np.array([0x11, 0x13, 0x1A], dtype=np.int16)


def load_raw(name):
    return np.asarray(Image.open(os.path.join(RAW, name)).convert("RGB"), dtype=np.int16)


def magenta_mask(a):
    """Latar: magenta terang (#FF00FF) dan nada gelapnya (garis grid / kotak catur raw 4)."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (g < 0.42 * np.minimum(r, b) + 8) & (r > 110) & (b > 100) & (np.abs(r - b) < 90)


# ---------------------------------------------------------------- pitch
def edges_1d(a, axis, thr=150):
    # hanya tepi warna kuat; tepi lemah kebanyakan artefak blur JPG
    d = np.abs(np.diff(a, axis=axis)).sum(axis=2)
    return d > thr


def grid_offset(a, p, axis):
    """Offset grid terbaik untuk pitch p yang sudah diketahui (tepi kuat jatuh di garis grid)."""
    e = edges_1d(a if axis == 1 else np.transpose(a, (1, 0, 2)), 1)
    lines = np.linspace(0, e.shape[0] - 1, min(200, e.shape[0])).astype(int)
    pos = np.concatenate([np.nonzero(e[y])[0] + 0.5 for y in lines])
    if len(pos) < 20:
        return 0.0
    hist, _ = np.histogram((pos % p) / p, bins=64, range=(0, 1))
    k = max(1, int(round(64 / p)))
    sums = np.convolve(np.concatenate([hist, hist[:k]]), np.ones(k + 1), "valid")[:64]
    return float((np.argmax(sums) + k / 2) / 64 * p) % p


def measure_pitch(a):
    """Cari pitch p dan offset o terbaik sehingga tepi warna jatuh di garis grid o + k*p."""
    ex = edges_1d(a, 1)
    ys = np.linspace(0, ex.shape[0] - 1, min(160, ex.shape[0])).astype(int)
    pos = np.concatenate([np.nonzero(ex[y])[0] + 0.5 for y in ys])
    if len(pos) < 50:
        return None
    best = []
    for p in np.arange(4.5, 20.01, 0.05):
        ph = (pos % p) / p
        # skor: fraksi tepi dalam 1 px dari garis grid, untuk offset terbaik
        hist, _ = np.histogram(ph, bins=48, range=(0, 1))
        k = max(1, int(round(48 / p)))  # lebar toleransi ~1 px
        circ = np.concatenate([hist, hist[:k]])
        sums = np.convolve(circ, np.ones(k + 1), "valid")[:48]
        i = int(np.argmax(sums))
        best.append((sums[i] / len(pos), p, (i + k / 2) / 48 * p))
    top = max(s for s, _, _ in best)
    # harmonik: p/2 juga cocok; ambil p terbesar yang skornya hampir sama dengan yang terbaik
    cand = [b for b in best if b[0] >= top * 0.93]
    s, p, o = max(cand, key=lambda b: b[1])
    return round(float(p), 2), round(float(o % p), 2), round(float(s), 3)


# ---------------------------------------------------------------- downsample
def downsample(a, pitch, ox, oy):
    """Modus warna per blok pitch x pitch (bagian tengah blok saja, tepi blok diabaikan)."""
    h, w, _ = a.shape
    nx = int((w - ox) // pitch)
    ny = int((h - oy) // pitch)
    out = np.zeros((ny, nx, 3), dtype=np.int16)
    bg = np.zeros((ny, nx), dtype=bool)
    m = magenta_mask(a)
    q = (a >> 3)  # kuantisasi 5 bit untuk mencari modus
    key = (q[..., 0] << 10) | (q[..., 1] << 5) | q[..., 2]
    inset = pitch * 0.2
    for j in range(ny):
        y0 = int(round(oy + j * pitch + inset))
        y1 = max(y0 + 1, int(round(oy + (j + 1) * pitch - inset)))
        for i in range(nx):
            x0 = int(round(ox + i * pitch + inset))
            x1 = max(x0 + 1, int(round(ox + (i + 1) * pitch - inset)))
            mb = m[y0:y1, x0:x1]
            if mb.mean() > 0.5:
                bg[j, i] = True
                continue
            kb = key[y0:y1, x0:x1][~mb]
            vals, cnt = np.unique(kb, return_counts=True)
            mode = vals[np.argmax(cnt)]
            sel = a[y0:y1, x0:x1][~mb][kb == mode]
            out[j, i] = sel.mean(axis=0)
    return out, bg


# ---------------------------------------------------------------- pembersihan
def hue_sat(c):
    r, g, b = c[..., 0] / 255, c[..., 1] / 255, c[..., 2] / 255
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    d = mx - mn + 1e-6
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, d / (mx + 1e-6)


def despill(rgb, bg):
    """Pinggiran pink: piksel di tepi transparan dengan hue magenta (285-330) dibuang."""
    hue, sat = hue_sat(rgb)
    pink = (hue > 285) & (hue < 335) & (sat > 0.45)
    for _ in range(2):
        edge = ~bg & neighbor_any(bg)
        kill = edge & pink
        if not kill.any():
            break
        bg = bg | kill
    # piksel sendirian (tanpa tetangga isi) dibuang
    alone = ~bg & ~neighbor_any(~bg)
    return bg | alone


def neighbor_any(mask):
    p = np.pad(mask, 1)
    return p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]


def outline_and_fill(rgb, bg):
    # isi lubang 1 px: transparan yang dikelilingi >= 3 tetangga isi
    p = np.pad(~bg, 1)
    n = p[:-2, 1:-1].astype(int) + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
    hole = bg & (n >= 3)
    if hole.any():
        pr = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), mode="edge")
        avg = (pr[:-2, 1:-1] + pr[2:, 1:-1] + pr[1:-1, :-2] + pr[1:-1, 2:]) // 4
        rgb = np.where(hole[..., None], avg, rgb)
        bg = bg & ~hole
    # outline: transparan yang bersebelahan dengan isi terang -> tinta
    lum = rgb.mean(axis=2)
    light = ~bg & (lum > 70)
    add = bg & neighbor_any(light)
    rgb = np.where(add[..., None], OUTLINE, rgb)
    return rgb, bg & ~add


def build_palette(extra_from):
    sheet = np.asarray(Image.open(os.path.join(OUT, "forest_sheet.png")).convert("RGBA"), dtype=np.int16)
    base = np.unique(sheet[sheet[..., 3] > 0][:, :3], axis=0)
    pool = np.concatenate([px for px in extra_from if len(px)]) if extra_from else np.zeros((0, 3))
    if len(pool):
        d = nearest_dist(pool, base)
        far = pool[d > 28]
        extra = kmeans(far, 16) if len(far) > 64 else far[:16]
        return np.concatenate([base, extra]).astype(np.int16), len(base)
    return base, len(base)


def nearest_dist(px, pal):
    px = px.astype(np.int32)
    best = np.full(len(px), 1e9)
    for c in pal.astype(np.int32):
        best = np.minimum(best, ((px - c) ** 2).sum(axis=1))
    return np.sqrt(best)


def kmeans(px, k, iters=12):
    px = px.astype(float)
    idx = np.linspace(0, len(px) - 1, k).astype(int)
    order = np.argsort(px.sum(axis=1))
    cent = px[order[idx]]
    for _ in range(iters):
        lab = np.argmin(((px[:, None] - cent[None]) ** 2).sum(axis=2), axis=1)
        for j in range(k):
            if (lab == j).any():
                cent[j] = px[lab == j].mean(axis=0)
    return np.round(cent).astype(np.int16)


def quantize(rgb, bg, pal):
    flat = rgb.reshape(-1, 3)
    out = np.empty_like(flat)
    pal32 = pal.astype(np.int32)
    for s in range(0, len(flat), 20000):
        ch = flat[s:s + 20000].astype(np.int32)
        lab = np.argmin(((ch[:, None] - pal32[None]) ** 2).sum(axis=2), axis=1)
        out[s:s + 20000] = pal[lab]
    return out.reshape(rgb.shape)


def to_image(rgb, bg):
    a = np.dstack([np.clip(rgb, 0, 255), np.where(bg, 0, 255)]).astype(np.uint8)
    return Image.fromarray(a, "RGBA")


def bbox(bg):
    ys, xs = np.nonzero(~bg)
    if not len(xs):
        return 0, 0, 1, 1
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


# ---------------------------------------------------------------- alur utama
def clean_cell(a, rect, pitch, off=None, drop=None):
    x, y, w, h = rect
    sub = a[y:y + h, x:x + w]
    if off is None:  # offset diukur per potongan (Gemini tidak sejajar satu grid global)
        ox, oy = grid_offset(sub, pitch, 1), grid_offset(sub, pitch, 0)
    else:
        ox, oy = (off[0] - x) % pitch, (off[1] - y) % pitch
    rgb, bg = downsample(sub, pitch, ox, oy)
    bg = despill(rgb, bg)
    if drop:  # buang glow lembut: hue dalam rentang [lo, hi] dengan kecerahan sedang
        hue, sat = hue_sat(rgb)
        lum = rgb.mean(axis=2)
        bg = bg | ((hue >= drop[0]) & (hue <= drop[1]) & (sat > 0.25) & (lum < 200))
        bg = despill(rgb, bg)
    return rgb, bg


def main():
    cuts = json.load(open(os.path.join(RAW, "cuts.json"), encoding="utf-8"))
    if "--measure" in sys.argv:
        for f in cuts["files"]:
            a = load_raw(f["file"])
            x, y, w, h = f.get("measureRect", [0, 0, a.shape[1], a.shape[0]])
            print(f["file"], "pitch x", measure_pitch(a[y:y + h, x:x + w]),
                  "pitch y", measure_pitch(np.transpose(a[y:y + h, x:x + w], (1, 0, 2))))
        return
    cells = {}
    for f in cuts["files"]:
        a = load_raw(f["file"])
        for c in f["cuts"]:
            rgb, bg = clean_cell(a, c["rect"], c.get("pitch", f["pitch"]), c.get("offset"), c.get("dropHue", f.get("dropHue")))
            cells[c["name"]] = {"rgb": rgb, "bg": bg, "cut": c, "file": f["file"], "pitch": f["pitch"]}
    pal, nbase = build_palette([v["rgb"][~v["bg"]] for v in cells.values()])
    for v in cells.values():
        q = quantize(v["rgb"], v["bg"], pal)
        if not v["cut"].get("noOutline"):
            q, v["bg"] = outline_and_fill(q, v["bg"])
        v["rgb"] = q
    atlas = {"note": "Dihasilkan art/tools/clean_raw.py dari art/raw/*.jpg (Gemini, aset AI). Rect [x,y,w,h] per frame.",
             "palette": {"forestSheet": int(nbase), "extra": int(len(pal) - nbase)}, "sheets": {}}
    for group, spec in cuts["groups"].items():
        frames = [cells[n] for n in spec["frames"]]
        imgs, anchors = layout(frames, spec)
        W = sum(im.width for im in imgs) + 2 * (len(imgs) - 1) * (spec.get("align") == "pack")
        H = max(im.height for im in imgs)
        sheet = Image.new("RGBA", (W, H))
        rects, x = [], 0
        for im in imgs:
            sheet.alpha_composite(im, (x, H - im.height if spec.get("align") == "pack" else 0))
            rects.append([x, H - im.height if spec.get("align") == "pack" else 0, im.width, im.height])
            x += im.width + (2 if spec.get("align") == "pack" else 0)
        sheet.save(os.path.join(OUT, group + ".png"), optimize=True)
        entry = {"image": group + ".png", "frames": {
            n: {"rect": rects[i], "anchor": anchors[i], "pitch": cells[n]["pitch"], "raw": cells[n]["file"]}
            for i, n in enumerate(spec["frames"])}}
        if spec.get("align") != "pack":
            entry["frameSize"] = [imgs[0].width, imgs[0].height]
        atlas["sheets"][group] = entry
    json.dump(atlas, open(os.path.join(OUT, "gemini_atlas.json"), "w", encoding="utf-8"), indent=1)
    contact(cuts)
    print("selesai: %d sel, palet %d + %d" % (len(cells), nbase, len(pal) - nbase))


def layout(frames, spec):
    """Samakan ukuran frame satu kelompok. mode 'feet': kaki di baseline, x di titik kaki;
    'bottom': rata bawah tengah; 'none': apa adanya (parallax)."""
    mode = spec.get("align", "bottom")
    if mode == "pack":
        return pack(frames, spec)
    crops = []
    for f in frames:
        x0, y0, x1, y1 = bbox(f["bg"])
        if mode == "none":
            x0, y0, x1, y1 = 0, 0, f["bg"].shape[1], f["bg"].shape[0]
        im = to_image(f["rgb"], f["bg"]).crop((x0, y0, x1, y1))
        if mode == "feet":
            fb = ~f["bg"][max(y0, y1 - 3):y1, x0:x1]
            xs = np.nonzero(fb.any(axis=0))[0]
            fx = int((xs.min() + xs.max()) / 2) if len(xs) else im.width // 2
            air = f["cut"].get("air", False)
            crops.append((im, fx, y1, air))
        else:
            crops.append((im, im.width // 2, y1, False))
    pad = spec.get("pad", 2)
    if mode == "none":
        w = max(c[0].width for c in crops)
        h = max(c[0].height for c in crops)
        return [c[0] for c in crops], [[0, 0]] * len(crops)
    half = max(max(c[1], c[0].width - c[1]) for c in crops) + pad
    h = max(c[0].height for c in crops) + pad * 2
    if mode == "feet":
        ground = [c[2] for c in crops if not c[3]]
        base = int(np.median(ground)) if ground else 0
        # frame udara: posisi relatif terhadap baseline sel dipertahankan (bisa lebih tinggi)
        h = max(h, max(c[0].height + max(0, base - c[2]) for c in crops) + pad * 2)
    W, H = 2 * half, h
    out, anchors = [], []
    for im, fx, y1, air in crops:
        c = Image.new("RGBA", (W, H))
        if mode == "feet":
            lift = max(0, base - y1) if air else 0
            c.alpha_composite(im, (half - fx, H - pad - im.height - lift))
            anchors.append([half, H - pad])
        else:
            c.alpha_composite(im, (half - im.width // 2, H - pad - im.height))
            anchors.append([half, H - pad])
        out.append(c)
    return out, anchors


def pack(frames, spec):
    """Objek beda ukuran: tiap frame dipotong rapat; atlas mencatat rect masing-masing."""
    pad = spec.get("pad", 1)
    ims = []
    for f in frames:
        x0, y0, x1, y1 = bbox(f["bg"])
        ims.append(to_image(f["rgb"], f["bg"]).crop((x0, y0, x1, y1)))
    return ims, [[im.width // 2, im.height] for im in ims]


def contact(cuts):
    """Lembar kontak 4x semua sheet di art/raw/contact.png untuk diperiksa manual."""
    ims = [Image.open(os.path.join(OUT, g + ".png")) for g in cuts["groups"]]
    sc = 4
    maxw = 1600
    rows, cur, curw = [], [], 0
    for im in ims:
        w = min(maxw, im.width * sc)
        s = w / im.width
        big = im.resize((int(im.width * s), int(im.height * s)), Image.NEAREST)
        rows.append(big)
    H = sum(r.height + 12 for r in rows)
    W = max(r.width for r in rows)
    sheet = Image.new("RGBA", (W, H), (40, 44, 58, 255))
    y = 0
    for r in rows:
        sheet.alpha_composite(r, (0, y))
        y += r.height + 12
    sheet.save(os.path.join(RAW, "contact.png"))


if __name__ == "__main__":
    main()
