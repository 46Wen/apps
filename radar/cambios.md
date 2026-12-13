# 2026-12-13 22:01 UTC

## 新的商店源 (7)

- [airatik007/bmw-idrive7-hud-custom](https://github.com/airatik007/bmw-idrive7-hud-custom) ★0 · 2 个组件 · Custom BMW iDrive 7 HUD: gear indicator and turn signals
- [DrStranger/idrive7-apps](https://github.com/DrStranger/idrive7-apps) ★0 · 2 个组件 · Cluster Themes (bimmer-lab/apps fork) for BMW iDrive 7 / MGU Store: Track with now playing and Cyrillic song titles
- [ecc08/idrive-time-correction](https://github.com/ecc08/idrive-time-correction) ★0 · 2 个组件 · Time correction for CarPlay music on BMW iDrive 7. Based on NamelsMissing/mgu-apps (GPL-3.0).
- [ezl0l/mgu-reality](https://github.com/ezl0l/mgu-reality) ★1 · 2 个组件 · VLESS + REALITY client for BMW iDrive 7 and MGU Store
- [JackieZ123430/mgu-cn-onurciner-bmw-id-cockpit-tube](https://github.com/JackieZ123430/mgu-cn-onurciner-bmw-id-cockpit-tube) ★0 · 1 个组件 · —
- [tensai011/M-Copilot](https://github.com/tensai011/M-Copilot) ★1 · 2 个组件 · Successfully developed and tested an app for BMW iDrive 8, installed through the MGU Store. This project was made possible with the help, guidance, and contributions of other developers who have exper
- [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) ★0 · 3 个组件 · My development repo for car apps to run on BMW iDrive7. To be installed using mgu-store

## 新的 App (11)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **Поворотники на HUD** `vr_hud_turn` | 0.1.5 | [airatik007/bmw-idrive7-hud-custom](https://github.com/airatik007/bmw-idrive7-hud-custom) | Стрелки поворотников на проекции: выше или ниже, своя высота для Sport, шире или уже, размер, цвет и яркость. Запись лога и передача его на телефон. Рисует сервис vr-hud-turn. Добавлено: две стрелки р |
| **Cat Clusters** `cat_clusters` | 0.25.0 | [DrStranger/idrive7-apps](https://github.com/DrStranger/idrive7-apps) | Cluster themes and HUD layouts in one app. The instrument cluster in GT3, M, M view, Vector (with a music panel), Sport, Minimal, Track, Drag, Rally, Retro 80s, Cruise, Dyno or Ribbon; the windshield  |
| **Time Correction** `equalizer` | 0.10.0 | [ecc08/idrive-time-correction](https://github.com/ecc08/idrive-time-correction) | Lines up your speakers and subwoofer for the driver's seat. Delay the left or right side, match the subs to the front, and set the crossover while the music plays. Shows every delay in inches. Works w |
| **Xray VPN** `mgu_xray` | 0.2.0 | [ezl0l/mgu-reality](https://github.com/ezl0l/mgu-reality) | VLESS + REALITY for iDrive 7. Import a profile from your phone and use the local proxy in MGU Store or your apps. |
| **CockpitTube** `onur_bmw_id_cockpit_tube` | 0.3.9 | [JackieZ123430/mgu-cn-onurciner-bmw-id-cockpit-tube](https://github.com/JackieZ123430/mgu-cn-onurciner-bmw-id-cockpit-tube) | Unofficial YouTube client for BMW iDrive 7 with video on the iDrive screen or instrument cluster. |
| **Cluster Themes** `cluster_themes` | 0.19.11 | [kargtx/MGU-BMW102](https://github.com/kargtx/MGU-BMW102) | Redraws the instrument cluster: GT3 race dash, M-style, M view, Vector (with a music panel), Sport, Minimal, Track, Drag, Rally, Retro 80s, Cruise, Dyno (BMW-coloured readout tiles) or Ribbon (with ho |
| **HUD Widgets** `idrive_hud_widgets` | 0.15.10 | [kargtx/MGU-BMW102](https://github.com/kargtx/MGU-BMW102) | Gear, shift lights, boost, oil, coolant and intake temperatures, a G-meter, trip figures and the song playing on the windshield HUD, in Classic, M or Night themes |
| **M-Copilot** `m_copilot` | 2.0.0 | [tensai011/M-Copilot](https://github.com/tensai011/M-Copilot) | AI co-driver that answers with your car's own data: live 3D telemetry, warning messages, service list, fault memory, model and engine from the car, plus your tune and mods. Read-only. For BMW iDrive 8 |
| **Spotify** `spotify` | 2.0.0 | [tensai011/M-Copilot](https://github.com/tensai011/M-Copilot) | Spotify Connect cockpit player and cover-art library browser for BMW iDrive 8 (mgu-render) |
| **Automations** `luca_automations` |  | [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) | Native iDrive menus for my own automations: a master switch, and the steering-wheel roller as the volume knob with volume acceleration (Off, Low, Medium, High). |
| **行车温度叠加** `drive_temps` | 0.1.3 | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) | 在抬头显示或仪表上查看发动机机油、冷却液和变速箱油温。 |

## 新的后台组件 (6)

- **Поворотники на HUD (сервис)** `vr-hud-turn` 0.2.4 · [airatik007/bmw-idrive7-hud-custom](https://github.com/airatik007/bmw-idrive7-hud-custom) · Передача P/R/N/D1–D10 и две стрелки на HUD. Настройки и выключение в приложении. Экспериментальная версия: HUD-слот может сдвигать штатную скорость, требуется тест на стоянке.
- **Cat Clusters CarPlay mirror** `cat-clusters-mirror` 0.2.0 · [DrStranger/idrive7-apps](https://github.com/DrStranger/idrive7-apps) · Root helper of Cat Clusters, probe build: checks the centre-screen grabber (frames, CPU, temperature) and CarPlay's screen state, for the coming CarPlay map mirror in the cluster theme's map window. R
- **Time Correction audio service** `mgu-equalizer-dsp` 0.6.1 · [ecc08/idrive-time-correction](https://github.com/ecc08/idrive-time-correction) · Background helper for Time Correction. It applies your delays to CarPlay music and disconnects itself if CarPlay crashes. Installed with the app; do not remove it while you use Time Correction. Based 
- **Xray VPN — импорт по Wi-Fi** `mgu-reality-import` 0.1.0 · [ezl0l/mgu-reality](https://github.com/ezl0l/mgu-reality) · Opens the Xray VPN import port on the BMW hotspot only while the app is accepting an import.
- **Automations service** `automations` 0.1.0 · [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) · The service behind the Automations app: the steering-wheel roller steps the volume like the center-console knob, with volume acceleration. Needs the roller hook (Automations: roller hook), loaded at t
- **Automations: roller hook** `automations-roller-hook` 0.1.0 · [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) · Loads into the iDrive 7 HMI (HmiMain3D) at the next head-unit start and hands the steering-wheel roller's turns to the Automations service; with the service stopped it passes them on unchanged. Left o

## 更新 (33)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Cluster Threeads `threeads_cluster` | 0.22.16 → **0.22.17** | [adivro-hub/Cluster-threeads](https://github.com/adivro-hub/Cluster-threeads) |
| Hotspot Studio helper `hotspot-studio-helper` | 0.1.9 → **0.1.10** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Hotspot Studio `hotspot_studio` | 0.1.7 → **0.1.8** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Ambient config `ambient_config` | 2.8.13 → **2.8.15** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| M Vitals `car_vitals` | 2.28.7 → **2.28.8** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Drag Timer `draggy` | 2.7.14 → **2.7.15** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Fault Scanner `dtc_scanner` | 2.15.9 → **2.15.10** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| eDrive `edrive` | 2.11.23 → **2.11.24** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Engine Config `live_adjustments` | 0.9.25 → **0.9.26** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Live Data `live_data` | 1.2.17 → **1.2.19** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.17 → **2.1.18** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Service `service` | 1.7.8 → **1.7.9** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Warm-Up `warmup` | 1.12.12 → **1.12.13** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Transmission Config `zf8hp` | 1.5.20 → **1.5.21** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| CarPlayCardsPro `carplay-cards-pro` | 1.2.0 → **1.3.0** | [EMUHUME/BMW-iD7-CarPlay-Cards-Pro](https://github.com/EMUHUME/BMW-iD7-CarPlay-Cards-Pro) |
| Cluster Info `cluster_info` | 1.6.11 → **1.8.0** | [eroobeeroo/idrive7-apps](https://github.com/eroobeeroo/idrive7-apps) |
| Cluster Info `cluster_info` | 1.6.11 → **1.8.0** | [eroobeeroo/idrive7-cluster-info](https://github.com/eroobeeroo/idrive7-cluster-info) |
| Cockpit+ FullView Companion `cockpit-fullview` | 1.2.0 → **1.2.2** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Cockpit+ `id7_cockpit_plus` | 0.9.30 → **0.9.32** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| JittersCluster `jitters_cluster` | 1.3.4 → **1.3.9** | [Jitters0/JittersCluster](https://github.com/Jitters0/JittersCluster) |
| Cluster Logo `cluster_logo` | 0.1.5 → **0.1.7** | [metil31/idrive-apps](https://github.com/metil31/idrive-apps) |
| Drive Temps `drive_temps` | 0.1.3 → **0.1.5** | [metil31/idrive-apps](https://github.com/metil31/idrive-apps) |
| Metil's HUD Apps `hud_romania` | 0.2.6 → **0.2.10** | [metil31/idrive-apps](https://github.com/metil31/idrive-apps) |
| Speed Limit Romania `speed_limit` | 1.3.4 → **1.3.6** | [metil31/idrive-apps](https://github.com/metil31/idrive-apps) |
| Waze ETA iOS `waze_eta_ro` | 0.3.12 → **0.3.15** | [metil31/idrive-apps](https://github.com/metil31/idrive-apps) |
| Track Dash `mdev_trackdash` | 1.0.19 → **1.0.22** | [mfreitas84/id8_motorsportDash](https://github.com/mfreitas84/id8_motorsportDash) |
| Center Gear Overlay `gear_overlay` | 1.0.2 → **1.0.4** | [openringlabs/m-apps](https://github.com/openringlabs/m-apps) |
| M Performance Diesel `idv7lol` | 1.0.1 → **1.0.2** | [Rbt1411/id7](https://github.com/Rbt1411/id7) |
| QLD Motorsport `qm_motorsport` | 1.0.22 → **1.0.23** | [schnimo/qm-apps](https://github.com/schnimo/qm-apps) |
| CarPlay Turn Widget `carplay_turn` | 0.1.0 → **0.1.1** | [shakhid/idrive7-ru](https://github.com/shakhid/idrive7-ru) |
| Blitzer `blitzer` | 0.8.1 → **0.9.0** | [vucko-adv/apps](https://github.com/vucko-adv/apps) |
| Zeiger `zeiger` | 0.83.6 → **0.88.1** | [vucko-adv/apps](https://github.com/vucko-adv/apps) |
| RideAni service `rideani-d` | 0.1.65 → **0.1.80** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |

## 被移除 (11)

- iteriodev-comfort `iteriodev-comfort` · ALMSTRA/mgu-assistant-2
- iteriodev-drplay `iteriodev-drplay` · ALMSTRA/mgu-assistant-2
- iteriodev-overlays `iteriodev-overlays` · ALMSTRA/mgu-assistant-2
- iteriodev-screencast `iteriodev-screencast` · ALMSTRA/mgu-assistant-2
- iteriodev-tailscale `iteriodev-tailscale` · ALMSTRA/mgu-assistant-2
- BMW102 · Flash `bmw102_flash` · kargtx/MGU-BMW102
- Engine Sound service `lfb-enginesound` · Rbt1411/id7
- Engine Sound `lfb_enginesound` · Rbt1411/id7
- QM Sound Test `qm_soundtest` · schnimo/qm-apps
- GPU renderer `idrive7-renderd` · waliworld/Bimmhacks
- Controller gate `mgu-inputgate` · waliworld/Bimmhacks

## 可能相关的新仓库（还没有 mgu-repo.json）(2)

- [vladmercury95/NEXUS-Community](https://github.com/vladmercury95/NEXUS-Community) ★0 · Open-source BMW iDrive 7 MGU diagnostics and ENET toolkit
- [zukica/entrynav2-hud-screens](https://github.com/zukica/entrynav2-hud-screens) ★1 · Gear, rev band, drive mode and turn indicators on the factory head-up display of BMW EntryNav2, with an iDrive app to switch them
