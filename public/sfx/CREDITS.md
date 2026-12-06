# Audio Credits — Fragile Delivery

All sound effects and ambient music were edited and mixed in REAPER (`audio-src/fragile-delivery-sfx.rpp`) using CC0 1.0 samples from Freesound combined with Web Audio synthesis, tuned to D minor / D Dorian.

## Freesound CC0 Samples

All samples below are released under CC0 1.0 Universal:

| ID | Title | Author | Link |
|---|---|---|---|
| 221528 | Glass Break | unfa | https://freesound.org/s/221528/ |
| 418194 | Hard Glass Impact | deleted_user_3656686 | https://freesound.org/s/418194/ |
| 203381 | glass_shard_bounce_4 | C_Rogers | https://freesound.org/s/203381/ |
| 813162 | Bell ding / Misc metallic ding | DavidKroft | https://freesound.org/s/813162/ |
| 735855 | French gong 2 | Logicogonist | https://freesound.org/s/735855/ |
| 245881 | gong whirl distant 2 | thma | https://freesound.org/s/245881/ |
| 667284 | Stone Scrape | alegemaate | https://freesound.org/s/667284/ |
| 583064 | FX SaSc Heavy Impact Stone Glass Tiles | Profispiesser | https://freesound.org/s/583064/ |
| 435293 | Cloth Rustle 6 | zazz.sound.design | https://freesound.org/s/435293/ |
| 464520 | Footsteps_Stone | Galbenshire | https://freesound.org/s/464520/ |
| 612645 | Slow Time Winter Temple Atmo / Dark Drone Cinematic | szegvari | https://freesound.org/s/612645/ |
| 678382 | big airy choir pad | msx2plus | https://freesound.org/s/678382/ |

## Notes

- Output format: Ogg Vorbis 44.1 kHz, normalized to -3 dBFS with a 5 ms fade (`public/sfx/*.ogg`).
- Fallback Web Audio synth (`src/systems/audio.ts`) handles playback if any audio file fails to load.
