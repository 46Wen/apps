# 2026-12-09 08:56 UTC

## 新的商店源 (4)

- [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) ★3 · 8 个组件 · Custom apps for the BMW MGU / iDrive 7 head unit
- [gladiator175/mario-mgu-gauges](https://github.com/gladiator175/mario-mgu-gauges) ★0 · 1 个组件 · Mario Cluster: instrument-cluster Rainbow Road gauges, nine pixel-art character selections, drive-mode switching and On/Off. Based on bimmer-lab/apps and cluster-render. Experimental, owner-VIN paired
- [profrank0/idrive7-weather](https://github.com/profrank0/idrive7-weather) ★0 · 1 个组件 · Weather app for ID7 BMW - Works with MGU-Store
- [xyNo1/idrive7-CarPlay-plus](https://github.com/xyNo1/idrive7-CarPlay-plus) ★0 · 2 个组件 · —

## 新的 App (10)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **Climate Comfort** `climate-comfort` | 0.1.61 | [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) | Development preview of seat heating, seat ventilation and steering wheel heating rules for BMW iDrive 7. |
| **Data Tool Diagnostics** `data-diagnostics` | 0.1.3 | [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) | Experimental read-only feasibility diagnostics for the BMRMODZ Data Tool |
| **DPF Status** `dpf` | 0.1.75 | [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) | Read-only BMW DPF monitoring for B57 and B47 diesel engines, with validated soot, ash and regeneration distance gauges. |
| **Oil Service Assistant** `osa` | 0.2.63 | [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) | Engine, coolant and transmission oil temperature monitoring with live warm-up estimates and locally stored service history |
| **Spritmonitor** `spritmonitor` | 0.1.45 | [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) | Third-party app for Spritmonitor.de that lets you log fuel and AdBlue refills from BMW iDrive 7. |
| **Mario Cluster** `mario_msport` | 0.4.48 | [gladiator175/mario-mgu-gauges](https://github.com/gladiator175/mario-mgu-gauges) | Mario cluster themes, badge settings, and live speed, RPM, oil and coolant gauges. |
| **Vremea** `fa_weather` | 1.0.0 | [profrank0/idrive7-weather](https://github.com/profrank0/idrive7-weather) | The weather where the car is: now, the next 24 hours and 7 days, and a home-screen widget. Position from the car's GPS (or a city of your choice), forecast from Open-Meteo over the MGU Store's interne |
| **Signal Finder Test** `signal_finder` | 0.5.2 | [shakhid/idrive7-ru](https://github.com/shakhid/idrive7-ru) | A test program for the developer. Looks through the car's signal list for windows, sunroof and closing and shows what it finds, a page at a time, and the windows live: their movement and positions whe |
| **Cockpit+** `id7_cockpit_plus` | 1.0.11 | [xyNo1/idrive7-CarPlay-plus](https://github.com/xyNo1/idrive7-CarPlay-plus) | Cockpit+ for BMW iDrive 7 (KOMBI4 + HUD): calibrated KOMBI4 bezel SDF FullView with 340/7 halo & custom fade width, symmetric Center Small Map (0x203), Pure Stock 0x100+0x200 mode, smooth BC card cycl |
| **YouTube** `youtube_player` | 0.2.1 | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) | Plays a YouTube video sent from the iPhone (Shortcuts, hotspot). Video shows only while the car is parked. |

## 新的后台组件 (4)

- **Car Equipment** `bmrmodz-car-equipment` 0.1.5 · [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) · Shared MGU read-only vehicle option cache. Shared persistent VO cache; while unavailable, return waiting and retry automatically after 10s, then 60s. Explicit reload reports fresh=true only when gatew
- **Data Tool** `bmrmodz-data-tool` 0.1.9 · [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) · Experimental read-only BMRMODZ vehicle data service
- **Notification Tool** `bmrmodz-notification` 0.1.1 · [dzooky/bmrmodz](https://github.com/dzooky/bmrmodz) · Central transient KOMBI notifications for BMRMODZ apps. Multi-color text rendered by shared client; blink and repeats managed by HU service. BC coexistence unverified.
- **Cockpit+ FullView Companion** `cockpit-fullview` 1.2.0 · [xyNo1/idrive7-CarPlay-plus](https://github.com/xyNo1/idrive7-CarPlay-plus) · Keeps legacy waze-on-cluster 2.x forks in pure FullView mode without overlapping C++ pods cleanly and reversibly

## 更新 (36)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Cabin Light `aref_ambient` | 0.3.10 → **0.4.0** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Lyrics `aref_carlyrics` | 0.25.0 → **0.25.2** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| ETA Bar `aref_eta` | 1.39.6 → **1.39.7** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Hub `aref_hub` | 0.1.12 → **0.1.15** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| HUD `aref_hud` | 0.5.7 → **0.5.8** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Cluster+ `cluster_metrics` | 0.9.4 → **0.9.14** | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus) |
| 허드레드라인 (한국어) `cluster_redline` | 1.5.91 → **1.5.93** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.5.91 → **1.5.93** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Custom Cluster `custom_cluster` | 0.1.98 → **0.1.100** | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) |
| Custom HUD `custom_hud` | 0.1.75 → **0.1.77** | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) |
| Live2D Render `live2d-render` | 0.1.15 → **0.1.17** | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) |
| App Manager `mdev_manager` | 0.1.6 → **1.0.1** | [mfreitas84/id8_motorsportDash](https://github.com/mfreitas84/id8_motorsportDash) |
| Track Dash `mdev_trackdash` | 1.0.3 → **1.0.7** | [mfreitas84/id8_motorsportDash](https://github.com/mfreitas84/id8_motorsportDash) |
| Paget96 Garage renderer `p96-renderd` | 0.3.4 → **0.3.7** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Datalog `p96_datalog` | 1.3.78 → **1.3.96** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Electric `p96_electric` | 0.1.48 → **0.1.65** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Exhaust `p96_exhaust` | 1.2.71 → **1.2.89** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Health `p96_health` | 1.3.78 → **1.3.98** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| HUD `p96_hud` | 0.1.53 → **0.1.72** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Lights `p96_lights` | 0.6.73 → **0.6.92** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Road Conditions `p96_roadconditions` | 1.0.2 → **1.0.20** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Standby `p96_standby` | 1.1.79 → **1.1.97** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Auto Drive Mode `auto_drive_mode` | 0.1.5 → **0.1.6** | [shakhid/idrive7-ru](https://github.com/shakhid/idrive7-ru) |
| Cockpit `cockpit_combo` | 3.3.0 → **3.3.1** | [snorkmitzumi/idrive-apps](https://github.com/snorkmitzumi/idrive-apps) |
| Ambient `szs_ambient` | 0.1.0 → **0.2.0** | [SzymonStach19/ambient-modes](https://github.com/SzymonStach19/ambient-modes) |
| Eco Quest `szs_ecoquest` | 0.1.8 → **0.2.0** | [SzymonStach19/eco-quest](https://github.com/SzymonStach19/eco-quest) |
| Zeiger `zeiger` | 0.83.3 → **0.83.5** | [vucko-adv/apps](https://github.com/vucko-adv/apps) |
| Cluster ETA `cluster_eta` | 0.1.49 → **0.1.50** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Lane camera sidecar `lane-camera-sidecar` | 0.1.48 → **0.1.54** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Lane Change Alert `lane_change_alert` | 0.1.90 → **0.1.91** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Traffic ETA `traffic_guidance` | 0.6.84 → **0.6.88** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| 车载歌词 `aref_carlyrics` | 0.24.9 → **0.25.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 预计到达时间 `aref_eta` | 1.39.5 → **1.39.6** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Cockpit+ 驾驶舱增强 `id7_cockpit_plus` | 0.9.24 → **0.9.26** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 实时数据 `live_data` | 1.2.15 → **1.2.16** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 换挡提示 `redline` | 2.1.15 → **2.1.16** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |

## 被移除 (6)

- Seats Easy Access (English) `seats_easy_access` · jaimeen77-cmyk/apps
- 시트 Easy Access (한국어) `seats_easy_access_ko` · jaimeen77-cmyk/apps
- MGU 모니터 (한국어) `storage` · jaimeen77-cmyk/apps
- MGU Monitor (English) `storage_en` · jaimeen77-cmyk/apps
- GPU renderer `idrive7-renderd` · yikimst/x5-apps
- Controller gate `mgu-inputgate` · yikimst/x5-apps

## 可能相关的新仓库（还没有 mgu-repo.json）(1)

- [VYOG77/mgu-apps](https://github.com/VYOG77/mgu-apps) ★0 · Общий каталог приложений для MGU Store · BMW iDrive 7
