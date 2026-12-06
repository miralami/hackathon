import { config } from '../../config'
import farUrl from '../../../art/export/forest_bg.png'
import midUrl from '../../../art/export/swamp_bg.png'
import nearUrl from '../../../art/export/ferns_fg.png'

/**
 * Pemilik: Art (#4). Latar 3 lapis gambar tim (320x96, digambar 2x dan diulang ke samping sampai 960 px),
 * susunan sama dengan latar lama: forest_bg (jauh: pinus + menara) di atas, swamp_bg (tengah: batang, lumut,
 * jamur) di bawahnya, ferns_fg (dekat: siluet pohon + pakis, transparan) di dasar layar agak redup supaya tidak
 * bersaing dengan tile. Celah atas/bawah diisi warna tepi lapisnya.
 */
function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG = { far: load(farUrl), mid: load(midUrl), near: load(nearUrl) }
const ready = (img: HTMLImageElement): boolean => img.complete && img.naturalWidth > 0
const S = 2
const FAR_Y = 120
const MID_Y = 290

function strip(g: CanvasRenderingContext2D, img: HTMLImageElement, y: number): void {
  const w = img.width * S
  for (let x = 0; x < config.view.w; x += w) g.drawImage(img, 0, 0, img.width, img.height, x, y, w, img.height * S)
}

export function drawLayeredBackground(g: CanvasRenderingContext2D): boolean {
  if (!ready(IMG.far) || !ready(IMG.mid) || !ready(IMG.near)) return false
  const { w, h } = config.view
  g.imageSmoothingEnabled = false
  g.fillStyle = '#101c2a'
  g.fillRect(0, 0, w, FAR_Y + 4)
  strip(g, IMG.far, FAR_Y)
  g.fillStyle = '#162822'
  g.fillRect(0, MID_Y + IMG.mid.height * S - 4, w, h)
  strip(g, IMG.mid, MID_Y)
  g.globalAlpha = 0.75
  strip(g, IMG.near, h - IMG.near.height * S)
  g.globalAlpha = 1
  return true
}
