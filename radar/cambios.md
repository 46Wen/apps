# 2026-12-20 12:45 UTC

## 新的商店源 (7)

- [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) ★22 · 5 个组件 · Automated Windows installer and assistant for BMW iDrive 7 (MGU ID7): root SSH, coding backup, MGU Store and apps, with a self-fixing Doctor
- [sargsyanvlad/aument-drive](https://github.com/sargsyanvlad/aument-drive) ★0 · 1 个组件 · —
- [SzymonStach19/szs-blindspot](https://github.com/SzymonStach19/szs-blindspot) ★2 · 2 个组件 · Blind Spot for iDrive 7 (MGU): turn signal on in D, that side's 360 camera on the instrument cluster in the place of the map. Tried in one X5 xDrive45e (G05), standing still and driving.
- [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) ★32 · 2 个组件 · Idrive 7 & 8 user friendly root access + App Store installer
- [foxdalas/idrive7-apps](https://github.com/foxdalas/idrive7-apps) ★0 · 1 个组件 · —
- [TSSID/Test-Apps](https://github.com/TSSID/Test-Apps) ★0 · 0 个组件 · Test Apps · Тестові застосунки MGU Store для iDrive 7
- [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) ★0 · 7 个组件 · M Vitals for BMW iDrive 7/8, adapted as an MGU Store source

## 新的 App (13)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **Zhenechek music** `vr_music` | 0.2.1 | [asloocod/bmw-mgu-apps-public](https://github.com/asloocod/bmw-mgu-apps-public) | Музыка в iDrive 7. Поиск FLAC и MP3, волна, радио, USB и пульт на телефоне по QR-коду. Предварительная версия. |
| **Ambient config** `ambient_config` | 2.8.24 | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) | Any colour on the ambient light, animations, and a look for each driving mode |
| **Aument Drive** `aument_drive` | 0.3.0 | [sargsyanvlad/aument-drive](https://github.com/sargsyanvlad/aument-drive) | Read-only vehicle snapshots, tyres and offline QR export for iDrive 7. |
| **Blind Spot** `szs_blindspot` | 0.4.1 | [SzymonStach19/szs-blindspot](https://github.com/SzymonStach19/szs-blindspot) | Driving in D with the turn signal on, the side camera of that side shows on the cluster in the whole place of the map (much like in a Kia): for 3 flashes after a tap of the stalk, for as long as the s |
| **Dashboard** `foxdalas_dashboard` |  | [foxdalas/idrive7-apps](https://github.com/foxdalas/idrive7-apps) | ID7 map-layer development build. Settings and self-test only on the head unit. No live cluster connection. |
| **Display Brightness** `display_bright` | 0.4.0 | [str8spir/start-stop-off](https://github.com/str8spir/start-stop-off) | Keeps the head-unit screen from dimming too far by day behind tinted windows: Day boost raises the dark end of the screen's dimming curve (BMW's 2E 4010, in RAM only, back at every restart), off by de |
| **Ride Height (probe)** `ride_height` | 0.5.1 | [str8spir/start-stop-off](https://github.com/str8spir/start-stop-off) | Look at the air suspension unit (VDP): its variant, the four corner heights live and the level worked out from them. Ask for a level (Normal, N1-N4) through the head unit's own LevelControl interface, |
| **BMW-MGU** `bmw_mgu` | 0.1.2 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Настраиваемые приборы, история температур и чтение памяти двигателя. |
| **BMW-MGU Live Data** `bmw_mgu_live_data` | 0.1.0 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Настраиваемые приборы, бортовые сигналы и история поездок. |
| **BMW-MGU Навигация (демо)** `bmw_mgu_navigation` | 0.1.0 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Демонстрационная карта, поиск и маршруты. Данные и пробки смоделированы. |
| **BMW-MGU Redline** `bmw_mgu_redline` | 0.1.0 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Тахометр, передача, подсказки и журнал переключений на центральном экране. |
| **M Vitals** `car_vitals` | 2.28.8 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Live engine, thermal, intake / fuel / ignition, tyre and chassis gauges |
| **Lane camera control** `lane-camera-control` | 0.1.8 | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) | Car-side lane change check: turn signal, speed and lanes in; the camera, decode and inference run in its native addon; the warning gong out. Replaces the lane camera sidecar process. |

## 新的后台组件 (18)

- **iteriodev-comfort** `iteriodev-comfort`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-drplay** `iteriodev-drplay`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-overlays** `iteriodev-overlays`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-screencast** `iteriodev-screencast`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-tailscale** `iteriodev-tailscale`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **M Logo Place** `szs-logo-slot` 0.1.0 · [SzymonStach19/m-logo-overlay](https://github.com/SzymonStach19/m-logo-overlay) · The part of M Logo that gives the logo the place of BMW's turn arrow, so BMW's own widget stays on the cluster beside it, with BMW's map and with Waze. It runs cluster-render 0.10.0 with that place ad
- **Side camera video** `szs-sidecam` 0.2.2 · [SzymonStach19/szs-blindspot](https://github.com/SzymonStach19/szs-blindspot) · The part of Blind Spot that runs in the background: it takes the side camera's video and draws it on the cluster's map while the app asks for it. Installed together with the app.
- **GPU renderer** `idrive7-renderd`  · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · The apps' own GPU renderer (mgu-render): draws them at 60 fps, beside the MGU Store's Renderer; installed with the apps
- **Controller gate** `mgu-inputgate` 1.0.0 · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · Lets the apps have the iDrive controller (tabs, page buttons, settings, Doom); loads into the HMI at the next start
- **Рендер кластера** `cluster-render` 0.9.14 · [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) · Виводить графіку застосунків на панель приладів і проєкційний дисплей.
- **Звуковий процесор DSP** `mgu-equalizer-dsp` 0.4.3 · [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) · Обробляє звук і застосовує налаштування еквалайзера.
- **Аудіослужба** `mgu-gamestation-audio` 0.4.2 · [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) · Передає звук відео та ігор на динаміки автомобіля.
- **Відеодекодер FFmpeg** `mgu-video-ffmpeg` 1.0.1 · [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) · Декодує відео та звук у «Відеоцентрі».
- **Мережева служба** `mgu-video-net` 0.1.1 · [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) · Підключає телефон для передавання відео у «Відеоцентр».
- **Завантажувач YouTube** `mgu-video-ytdlp` 1.1.2 · [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) · Отримує відео з YouTube для відтворення у «Відеоцентрі».
- **Карти на приладах — служба** `waze-on-cluster` 0.18.3 · [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) · Передає карту зі смартфона на панель приладів. Керується через застосунок «Карти на приладах».
- **GPU renderer** `idrive7-renderd` 2.1.19 · [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) · The apps' own GPU renderer (mgu-render): draws them at 60 fps, beside the MGU Store's Renderer; installed with the apps (iDrive 7 and iDrive 8)
- **Controller gate** `mgu-inputgate` 1.2.2 · [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) · Lets the apps have the iDrive controller (tabs, page buttons, settings, Doom); loads into the HMI at the next start (iDrive 7 and iDrive 8)

## 更新 (43)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Cockpit Tools `cluster_light_keeper` | 0.6.14 → **0.6.16** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Cockpit Tools background check `mgu-cluster-light-keeper` | 0.6.14 → **0.6.16** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| M8 Cluster `m8_cluster` | 1.2.0 → **1.4.0** | [AnamRaz/m340i-id7-beta](https://github.com/AnamRaz/m340i-id7-beta) |
| ANIMOTION `custom_allinone` | 1.9.87 → **1.9.105** | [animotion-app/ANIMOTION](https://github.com/animotion-app/ANIMOTION) |
| Cabin Light `aref_ambient` | 0.4.6 → **0.4.7** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Lyrics `aref_carlyrics` | 0.25.22 → **0.25.28** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| ETA Bar `aref_eta` | 1.39.32 → **1.39.35** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Hub `aref_hub` | 0.1.42 → **0.1.46** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| HUD `aref_hud` | 0.5.8 → **0.5.9** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Ambient config `ambient_config` | 2.8.23 → **2.8.24** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| M Vitals `car_vitals` | 2.28.15 → **2.28.16** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.34 → **2.1.35** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| E85 Blend `e85` | 1.2.2 → **1.3.1** | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) |
| Warm-Up `warmup` | 1.12.1 → **1.13.1** | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) |
| CarPlayCardsPro `carplay-cards-pro` | 1.4.1 → **1.4.4** | [EMUHUME/BMW-iD7-CarPlay-Cards-Pro](https://github.com/EMUHUME/BMW-iD7-CarPlay-Cards-Pro) |
| 허드레드라인 (한국어) `cluster_redline` | 1.6.19 → **1.6.29** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.6.19 → **1.6.29** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Cluster Redline 앞차 도우미 `redline-lead` | 0.14.17 → **0.14.22** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| 시트 도우미 `seats-helper` | 0.1.0 → **0.6.0** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| 시트 Easy Access (한국어) `seats_easy_access_ko` | 0.11.2 → **0.18.0** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Neskuchno `neskuchno` | 0.18.0 → **0.18.1** | [sargsyanvlad/neskuchno](https://github.com/sargsyanvlad/neskuchno) |
| Ambient config `ambient_config` | 2.8.17 → **2.8.24** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| M Vitals `car_vitals` | 2.28.15 → **2.28.16** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| GPU 渲染器 `idrive7-renderd` | 2.1.19 → **2.1.20** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Redline `redline` | 2.1.27 → **2.1.35** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Eco Quest `szs_ecoquest` | 0.3.0 → **0.5.1** | [SzymonStach19/eco-quest](https://github.com/SzymonStach19/eco-quest) |
| Engine `szs_engine` | 0.1.6 → **0.2.0** | [SzymonStach19/engine-gauges](https://github.com/SzymonStach19/engine-gauges) |
| Horology Cluster `szs_horology` | 0.3.0 → **0.3.1** | [SzymonStach19/horology-cluster](https://github.com/SzymonStach19/horology-cluster) |
| M Logo `szs_mlogo` | 0.1.3 → **0.2.1** | [SzymonStach19/m-logo-overlay](https://github.com/SzymonStach19/m-logo-overlay) |
| Picture Frame `picture_frame` | 0.1.0 → **0.1.2** | [chyiz/idrive7-picture-frame](https://github.com/chyiz/idrive7-picture-frame) |
| MGU LocalSend `localsend` | 0.2.6 → **0.3.0** | [chyiz/mgu-localsend](https://github.com/chyiz/mgu-localsend) |
| MGU LocalSend Service `mgu-localsend` | 0.2.5 → **0.3.0** | [chyiz/mgu-localsend](https://github.com/chyiz/mgu-localsend) |
| Ladekurve `i4ev_charge` | 0.4.1 → **0.5.0** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| Effizienz-Coach `i4ev_coach` | 0.3.1 → **0.4.1** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| Vorkonditionierung `i4ev_precond` | 0.3.1 → **0.4.0** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| Rekuperation `i4ev_regen` | 0.3.1 → **0.4.0** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| Cockpit+ FullView Companion `cockpit-fullview` | 1.2.11 → **1.2.16** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Cockpit+ `id7_cockpit_plus` | 0.9.44 → **0.9.50** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Start/Stop Off `start_stop` | 0.2.1 → **0.3.0** | [str8spir/start-stop-off](https://github.com/str8spir/start-stop-off) |
| Artura Cluster `artura_cluster` | 0.5.2 → **0.7.0** | [supercrossed/artura-cluster](https://github.com/supercrossed/artura-cluster) |
| Automations service `automations` | 0.3.4 → **0.4.1** | [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) |
| Монітор системи `sys_monitor` | 1.0.9 → **1.0.11** | [TSSID/ukr-apps](https://github.com/TSSID/ukr-apps) |
| Lane Change Alert `lane_change_alert` | 0.1.136 → **0.1.150** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |

## 被移除 (33)

- Brake Test `brake_test` · Dante1243/dante-idrive-apps
- M Vitals `car_vitals` · Dante1243/dante-idrive-apps
- Doom `doom` · Dante1243/dante-idrive-apps
- Drag Timer `draggy` · Dante1243/dante-idrive-apps
- Fault Scanner `dtc_scanner` · Dante1243/dante-idrive-apps
- Virtual Dyno `dyno` · Dante1243/dante-idrive-apps
- eDrive `edrive` · Dante1243/dante-idrive-apps
- G-Force `gforce` · Dante1243/dante-idrive-apps
- GPU renderer `idrive7-renderd` · Dante1243/dante-idrive-apps
- Engine Config `live_adjustments` · Dante1243/dante-idrive-apps
- Live Data `live_data` · Dante1243/dante-idrive-apps
- Controller gate `mgu-inputgate` · Dante1243/dante-idrive-apps
- Redline `redline` · Dante1243/dante-idrive-apps
- Service `service` · Dante1243/dante-idrive-apps
- Transmission Config `zf8hp` · Dante1243/dante-idrive-apps
- Ambient config `ambient_config` · TSSID/ukr-apps
- Brake Test `brake_test` · TSSID/ukr-apps
- M Vitals `car_vitals` · TSSID/ukr-apps
- Doom `doom` · TSSID/ukr-apps
- Drag Timer `draggy` · TSSID/ukr-apps
- Fault Scanner `dtc_scanner` · TSSID/ukr-apps
- Virtual Dyno `dyno` · TSSID/ukr-apps
- eDrive `edrive` · TSSID/ukr-apps
- G-Force `gforce` · TSSID/ukr-apps
- Стробоскопи `light_flasher` · TSSID/ukr-apps
- Світлове шоу `light_show` · TSSID/ukr-apps
- Engine Config `live_adjustments` · TSSID/ukr-apps
- Live Data `live_data` · TSSID/ukr-apps
- Redline `redline` · TSSID/ukr-apps
- Service `service` · TSSID/ukr-apps
- Warm-Up `warmup` · TSSID/ukr-apps
- Transmission Config `zf8hp` · TSSID/ukr-apps
- Lane camera sidecar `lane-camera-sidecar` · yikimst/x5-apps

## 可能相关的新仓库（还没有 mgu-repo.json）(4)

- [Fiendglerejuvenate/oacgwg](https://github.com/Fiendglerejuvenate/oacgwg) ★0 · Gear, rev band, drive mode and turn indicators on the factory head-up display of BMW EntryNav2, with an iDrive app to switch them · 📡 https://194-242-56-10.sslip.io/m/gh
- [kdrcoding/bmw-headunit-carplay](https://github.com/kdrcoding/bmw-headunit-carplay) ★235 · NBT CarPlay: free Windows app that installs Apple CarPlay and Android Auto on BMW iDrive head units: CIC, NBT, NBT EVO (iDrive 5/6), EntryNav2, plus SSH unlock and extra apps for iDrive 7/8. Made by e
- [lukyanovmax/hybrid-cluster](https://github.com/lukyanovmax/hybrid-cluster) ★0 · BMW iDrive 7 X5 xDrive45e OEM Cockpit & HUD — MGU Store Releases
- [skalitov-bit/speedcam-id8-beta](https://github.com/skalitov-bit/speedcam-id8-beta) ★0 · SpeedCAM ID8 BETA • Experimental camera alerts and road maps for BMW iDrive 8 • MGU Store
