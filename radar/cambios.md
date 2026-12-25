# 2026-12-25 14:10 UTC

## 新的商店源 (7)

- [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) ★23 · 5 个组件 · Automated Windows installer and assistant for BMW iDrive 7 (MGU ID7): root SSH, coding backup, MGU Store and apps, with a self-fixing Doctor
- [cruzen991/Cluster](https://github.com/cruzen991/Cluster) ★10 · 3 个组件 · —
- [najarro/idrive8-apps](https://github.com/najarro/idrive8-apps) ★0 · 2 个组件 · Apps para iDrive 8
- [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) ★32 · 2 个组件 · Idrive 7 & 8 user friendly root access + App Store installer
- [Wusijied/carplay-mirror](https://github.com/Wusijied/carplay-mirror) ★0 · 4 个组件 · —
- [dinerboy/AHG-Diagnostics](https://github.com/dinerboy/AHG-Diagnostics) ★0 · 1 个组件 · Read-only BMW iDrive 7 diagnostic app from After Hours Garage
- [GreyChan124/idrive7-cockpit-plus-5au](https://github.com/GreyChan124/idrive7-cockpit-plus-5au) ★0 · 2 个组件 · Modified BMW iDrive 7 Cockpit+ (5AU Amap OEM/Stealth Turn+Lane combo cards + HUD wireframe minimal map), based on Hyperionism/idrive7-cockpit-plus (GPL-3.0)

## 新的 App (8)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **BMW Cluster** `bmw_cluster` | 1.1.0 | [AnamRaz/m340i-id7-beta](https://github.com/AnamRaz/m340i-id7-beta) | McLaren Artura style looks (supercrossed's Artura Cluster, MIT) plus Rawnaz's M8 and R8 looks, now playing and the Waze map, for BMW iDrive 7 |
| **ARC Cluster** `mx_classic_cluster` | 0.22.0 | [cruzen991/Cluster](https://github.com/cruzen991/Cluster) | Custom gauges on the instrument cluster: the Arc layout (a round tach, big readouts) and Half Moon (a wide arc of blocks) |
| **TurnCamera** `mx_turncamera` | 0.1.0 | [cruzen991/Cluster](https://github.com/cruzen991/Cluster) | Driving in D with the turn signal on, the side camera of that side shows on the cluster in the whole place of the map (much like in a Hyundai or Kia): for 3 flashes after a tap of the stalk, for as lo |
| **Panel M2** `panel_m2` | 0.2.0 | [najarro/idrive8-apps](https://github.com/najarro/idrive8-apps) | ¿Listo para apretar? Mapa de MHD, turbo y temperaturas de aceite, refrigerante y caja en una pantalla. Solo lee. |
| **Sonda GPS** `sonda_gps` | 0.1.0 | [najarro/idrive8-apps](https://github.com/najarro/idrive8-apps) | Qué señales de GPS llegan en este coche y cuántas posiciones nuevas por segundo da cada una. Solo lee y no guarda dónde estás. |
| **CarPlay 镜像** `carplay_mirror` | 0.5.0 | [Wusijied/carplay-mirror](https://github.com/Wusijied/carplay-mirror) | CarPlay 整屏镜像到仪表 map 窗与 HUD 的设置：开关、显示位置、画面模式、状态栏、HUD 大小位置与亮度 |
| **AHG Diagnostics** `ahg_diagnostics` | 0.1.2 | [dinerboy/AHG-Diagnostics](https://github.com/dinerboy/AHG-Diagnostics) | Read-only electrical and diagnostic evidence viewer by After Hours Garage. |
| **Cockpit+** `id7_cockpit_plus` | 0.10.8 | [GreyChan124/idrive7-cockpit-plus-5au](https://github.com/GreyChan124/idrive7-cockpit-plus-5au) | Cockpit+ for BMW iDrive 7 (KOMBI4 + HUD): calibrated KOMBI4 bezel SDF FullView with 340/7 halo & custom fade width, symmetric Center Small Map (0x203), Pure Stock 0x100+0x200 mode, smooth BC card cycl |

## 新的后台组件 (12)

- **iteriodev-comfort** `iteriodev-comfort`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-drplay** `iteriodev-drplay`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-overlays** `iteriodev-overlays`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-screencast** `iteriodev-screencast`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-tailscale** `iteriodev-tailscale`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **TurnCamera video** `turncamera-video` 0.1.0 · [cruzen991/Cluster](https://github.com/cruzen991/Cluster) · The part of TurnCamera that runs in the background: it takes the side camera's video and draws it on the cluster's map while the app asks for it. Installed together with the app.
- **GPU renderer** `idrive7-renderd`  · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · The apps' own GPU renderer (mgu-render): draws them at 60 fps, beside the MGU Store's Renderer; installed with the apps
- **Controller gate** `mgu-inputgate` 1.0.0 · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · Lets the apps have the iDrive controller (tabs, page buttons, settings, Doom); loads into the HMI at the next start
- **CarPlay whole interface -> cluster (prototype)** `carplay-mirror` 0.5.0 · [Wusijied/carplay-mirror](https://github.com/Wusijied/carplay-mirror) · 
- **Cluster renderer (merged)** `cluster-render` 0.11.0 · [Wusijied/carplay-mirror](https://github.com/Wusijied/carplay-mirror) · 
- **Maps on cluster (background CarPlay map, merged)** `waze-on-cluster` 0.21.1 · [Wusijied/carplay-mirror](https://github.com/Wusijied/carplay-mirror) · 
- **Cockpit+ FullView Companion** `cockpit-fullview` 1.2.25 · [GreyChan124/idrive7-cockpit-plus-5au](https://github.com/GreyChan124/idrive7-cockpit-plus-5au) · Keeps legacy waze-on-cluster 2.x forks in pure FullView mode without overlapping C++ pods cleanly and reversibly

## 更新 (65)

| App | 旧 → 新 | 来源 |
|---|---|---|
| THE 7 `cluster_light_keeper` | 0.8.4 → **0.8.9** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| THE 7 background check `mgu-cluster-light-keeper` | 0.8.4 → **0.8.9** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| ANIMOTION `custom_allinone` | 1.9.112 → **1.9.128** | [animotion-app/ANIMOTION](https://github.com/animotion-app/ANIMOTION) |
| PP DATA Overlays `pp-data-overlays` | 0.1.26 → **0.1.27** | [Boostedda13/PP-ID8-APPS](https://github.com/Boostedda13/PP-ID8-APPS) |
| PP DATA `pp_engine_preview` | 0.2.48 → **0.2.57** | [Boostedda13/PP-ID8-APPS](https://github.com/Boostedda13/PP-ID8-APPS) |
| Ambient config `ambient_config` | 2.8.33 → **2.8.34** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Live Data `live_data` | 1.2.27 → **1.2.28** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.2.7 → **2.2.9** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Cockpit+ FullView Companion `cockpit-fullview` | 1.1.0 → **1.2.24** | [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus) |
| Cockpit+ `id7_cockpit_plus` | 0.9.29 → **0.10.6** | [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus) |
| HUD Redline (한국어) `cluster_redline` | 1.6.72 → **1.6.97** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.6.72 → **1.6.97** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline 앞차 도우미 `redline-lead` | 0.15.5 → **0.15.14** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Custom Cluster `custom_cluster` | 0.8.1 → **0.9.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Neskuchno `neskuchno` | 0.18.1 → **0.19.1** | [sargsyanvlad/neskuchno](https://github.com/sargsyanvlad/neskuchno) |
| Ambient config `ambient_config` | 2.8.25 → **2.8.34** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Brake Test `brake_test` | 1.5.34 → **1.5.35** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| M Vitals `car_vitals` | 2.28.16 → **2.28.18** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Doom `doom` | 1.7.33 → **1.7.34** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Drag Timer `draggy` | 2.7.15 → **2.7.17** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Fault Scanner `dtc_scanner` | 2.15.10 → **2.15.12** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Virtual Dyno `dyno` | 1.7.0 → **1.7.3** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| eDrive `edrive` | 2.11.24 → **2.11.26** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| G-Force `gforce` | 1.7.8 → **1.7.9** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Engine Config `live_adjustments` | 0.9.28 → **0.9.32** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Live Data `live_data` | 1.2.20 → **1.2.28** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Redline `redline` | 2.2.2 → **2.2.9** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Service `service` | 1.7.11 → **1.7.14** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Warm-Up `warmup` | 1.12.13 → **1.12.15** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Transmission Config `zf8hp` | 1.5.21 → **1.5.23** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| ARCANA `arcana` | 0.4.2 → **0.4.4** | [alexbxl666/f40-cluster-widgets](https://github.com/alexbxl666/f40-cluster-widgets) |
| Подсветка салона `ambient_config` | 2.8.24 → **2.8.34** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| SpeedCAM — дорожные камеры `aurelm_speed_camera_warning` | 0.9.142 → **0.9.146** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| BMW Camera Voice Service `bmwcaminfo-voice` | 0.1.63 → **0.1.64** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Тест тормозов `brake_test` | 1.5.34 → **1.5.35** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| M Vitals `car_vitals` | 2.28.16 → **2.28.18** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Cluster renderer `cluster-render` | 0.10.0 → **0.11.0** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Драг-таймер `draggy` | 2.7.15 → **2.7.17** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Сканер ошибок `dtc_scanner` | 2.15.10 → **2.15.12** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Диностенд `dyno` | 1.7.0 → **1.7.3** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| eDrive `edrive` | 2.11.24 → **2.11.26** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Перегрузка `gforce` | 1.7.8 → **1.7.9** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Настройка двигателя `live_adjustments` | 0.9.28 → **0.9.32** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Живые данные `live_data` | 1.2.20 → **1.2.28** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Controller gate `mgu-inputgate` | 1.3.0 → **1.3.1** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Обороты `redline` | 2.2.1 → **2.2.9** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Обслуживание `service` | 1.7.11 → **1.7.14** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Прогрев `warmup` | 1.12.13 → **1.12.15** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Maps on cluster `waze-on-cluster` | 0.18.6 → **0.21.1** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Настройка АКПП `zf8hp` | 1.5.21 → **1.5.23** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Picture Frame `picture_frame` | 0.1.3 → **0.2.0** | [chyiz/idrive7-picture-frame](https://github.com/chyiz/idrive7-picture-frame) |
| MGU LocalSend `localsend` | 0.3.1 → **0.4.0** | [chyiz/mgu-localsend](https://github.com/chyiz/mgu-localsend) |
| Meridian `meridian_cluster` | 0.1.14 → **0.1.15** | [Drake1804/meridian-cluster](https://github.com/Drake1804/meridian-cluster) |
| Cat Clusters `cat_clusters` | 0.37.0 → **0.40.0** | [DrStranger/idrive7-apps](https://github.com/DrStranger/idrive7-apps) |
| Cockpit+ FullView Companion `cockpit-fullview` | 1.2.23 → **1.2.24** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Cockpit+ `id7_cockpit_plus` | 0.10.4 → **0.10.6** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Hazway Cluster `hazway_cluster` | 3.4.1 → **3.5.0** | [inwoodharrison-cpu/Hazway-Cluster-](https://github.com/inwoodharrison-cpu/Hazway-Cluster-) |
| Metil's HUD Apps `hud_romania` | 0.6.0 → **0.6.1** | [metil31/idrive-apps](https://github.com/metil31/idrive-apps) |
| Schnimo `qm_motorsport` | 1.2.7 → **1.3.0** | [schnimo/qm-apps](https://github.com/schnimo/qm-apps) |
| Auto Drive Mode `auto_drive_mode` | 0.3.6 → **0.4.3** | [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) |
| iDrive Buttons `idrive_buttons` | 0.2.1 → **0.2.2** | [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) |
| NAV Probe `nav_probe` | 0.5.0 → **0.5.3** | [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) |
| Automations service `automations` | 0.4.7 → **0.4.8** | [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) |
| Zeiger `zeiger` | 0.101.0 → **0.103.3** | [vucko-adv/apps](https://github.com/vucko-adv/apps) |
| Cockpit+ `id7_cockpit_plus` | 1.0.13 → **1.0.14** | [xyNo1/idrive7-CarPlay-plus](https://github.com/xyNo1/idrive7-CarPlay-plus) |

## 可能相关的新仓库（还没有 mgu-repo.json）(5)

- [akyhussain/ID7-Apps](https://github.com/akyhussain/ID7-Apps) ★1 · Custom BMW iDrive 7 applications by AkyDrive
- [daMustermann/EntryNav2-AA](https://github.com/daMustermann/EntryNav2-AA) ★0 · Android Auto for BMW iDrive and MINI, with the Mini-AA companion app
- [jisu6862-cyber/NBT_NEXT_Custom](https://github.com/jisu6862-cyber/NBT_NEXT_Custom) ★0 · Idrive Custom App, Android Auto, Carplay, HUD Map Info, HUD SpeedLimit Info(NBT Live 2026-5) for BMW F3x N47 NBT Next Headunit
- [rainset/rutube-mgu](https://github.com/rainset/rutube-mgu) ★0 · Неофициальный клиент RUTUBE для BMW MGU с iDrive 7.
- [volkov02299-prog/MService-Collection](https://github.com/volkov02299-prog/MService-Collection) ★0 · M-Service BMW iDrive 7/8 App Collection
