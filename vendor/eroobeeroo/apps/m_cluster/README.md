# M Cluster (46Wen)

The **M** layout of eroobeeroo's [Cluster Layouts](https://github.com/eroobeeroo/idrive7-cluster-info) (0.31.1; after
bimmer-lab's M theme, an M8's cluster) on the whole instrument cluster in **Sport and Sport+**; BMW's own cluster,
with Waze on Cluster's map, in every other mode.

- **Drawn by the cluster's own GPU:** shader layers (46 of them), no pictures sent; the head unit sends only needle
  values and glyph codes. The old M Cluster (0.3.0, Cluster Themes' engine) sent ~5 MB of pictures.
- **Comfort to Sport at once:** while the car is live the layers are built once and kept on the cluster invisible
  (cluster-render's *preload*, 0.8.18+): a drive mode change only makes them visible, top layer first, with every
  value already current. No settle, no rebuild, no needle sweep on a mode change (*Needle sweep*: the first time
  after the car starts, by default). The drive mode change is acted on the moment the car sends it.
- **Light when hidden:** 10 Hz tick instead of 60, values refreshed twice a second, the engine unit (boost, torque)
  read over the diagnostic link only while M shows.
- **Diesel:** Settings > Rev scale up to 6000 (numerals every 1500), Red zone from 4800; Vehicle: petrol or diesel.
- **Install one full-cluster app at a time** (not with Cluster Themes or Cluster Layouts).

Licence: PolyForm Noncommercial 1.0.0 (eroobeeroo), with MIT parts (bimmer-lab's M theme, the kit): `../../LICENSE`,
`../../LICENSE-MIT`, `NOTICE`. Free: if you paid for it, ask for a refund. The credit on the app's page is the
author's signed one (attribution.js), unchanged.
