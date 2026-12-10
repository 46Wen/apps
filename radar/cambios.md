# 2026-12-10 23:15 UTC

## 新的商店源 (6)

- [adivro-hub/Cluster-threeads](https://github.com/adivro-hub/Cluster-threeads) ★2 · 2 个组件 · Cluster theme for BMW iDrive 7 (MGU) / Tema de cluster pentru BMW iDrive 7 (MGU)
- [Artikoar/bmw-mgu-faststrobe](https://github.com/Artikoar/bmw-mgu-faststrobe) ★0 · 1 个组件 · —
- [JongSlop/jong-mgu-apps](https://github.com/JongSlop/jong-mgu-apps) ★0 · 1 个组件 · —
- [RspecBMW/main](https://github.com/RspecBMW/main) ★0 · 0 个组件 · RSpec BMW finished apps for iDrive 7 and MGU Store
- [RspecBMW/testing123](https://github.com/RspecBMW/testing123) ★1 · 1 个组件 · RSpec BMW experimental apps for iDrive 7 and MGU Store
- [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) ★0 · 8 个组件 · —

## 新的 App (10)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **Cluster Threeads** `threeads_cluster` | 0.20.5 | [adivro-hub/Cluster-threeads](https://github.com/adivro-hub/Cluster-threeads) | Cluster theme on the panel (cluster-render): the Maps on cluster map on the left 2/3 with the turn card, ETA and lanes (Apple / Google Maps via CarPlay), a slanted edge with M stripes, speed, rpm and  |
| **Стробы (A)** `vr_strobe` | 0.6.4 | [Artikoar/bmw-mgu-faststrobe](https://github.com/Artikoar/bmw-mgu-faststrobe) | Строб штатными противотуманками и фарами для шоу на закрытой площадке: левая сторона мигает, потом правая, по кругу (BDC LICHT_AUSGANG E3B5, FLM2 FLM_KANAL A54B). Пока строб включён, штатный свет може |
| **BimmerVision Diagnostics** `bimmervision-diagnostics` |  | [Hexphase/BimmerVision](https://github.com/Hexphase/BimmerVision) |  |
| **BimmerVision iDrive 8 Beta** `bimmervision-id8-beta` |  | [Hexphase/BimmerVision](https://github.com/Hexphase/BimmerVision) |  |
| **SpeedCam Blitzer.de** `speedcam_blitzerde` | 0.7.0 | [JongSlop/jong-mgu-apps](https://github.com/JongSlop/jong-mgu-apps) | Offline speed camera warnings on the HUD, the instrument cluster and inside the Waze / Google map: Ukraine (the police's official list), Europe and the USA (OpenStreetMap), 8 languages, monthly databa |
| **Active Cooling** `rvo_active_cooling` | 0.1.20 | [RspecBMW/testing123](https://github.com/RspecBMW/testing123) | Public test for BMW iDrive 7 vehicles with active grille shutters. Upper shutter control verified on the G21 M340i; other models unverified. |
| **HUD** `amn_hudlyrics` | 0.7.2 | [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) | Synced lyrics for the song playing over CarPlay (Apple Music, Spotify...), one line at a time in the head-up display, and in Sport, Sport+ and Sport Individual a rev tach in their place: Redline's Ram |
| **IPTV** `amn_iptv` | 0.4.2 | [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) | The live TV channels, films and series of your own Xtream Codes IPTV account on the centre screen, in the style of UHF: favourites with what is on now, the TV guide, every category, search, and a full |
| **Side View** `amn_sideview` | 0.6.0 | [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) | Side View camera on the centre display. Requires the rebuilt Side View camera tool and a video-capable MGU renderer. Global topmost display requires renderer support. |
| **Side View Vehicle Test** `amn_sideview_test` | 0.5.0 | [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) | Manually started Side View test app using its isolated camera decoder and the existing centre display renderer. |

## 新的后台组件 (11)

- **Cluster Threeads data sharing** `threeads-telemetry-d` 0.1.2 · [adivro-hub/Cluster-threeads](https://github.com/adivro-hub/Cluster-threeads) · Sends what the Cluster Threeads app collected after you said yes on its screen (the VIN and control units, traffic signs relative to the car, theme problems; no location, no media, no contacts) to the
- **BMW Camera Voice Service** `bmwcaminfo-voice` 0.1.52 · [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) · ALSA voice and beeper mixer, M4A compatibility mode, experimental private PulseAudio + Overlay
- **Cluster renderer** `cluster-render` 0.9.4 · [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) · Draws every app's layers on the instrument cluster and the HUD, sharing the display slots and one upload budget
- **Maps on cluster** `waze-on-cluster` 0.15.2 · [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) · Runs the cluster map in the background. It is installed with the Maps on cluster app, which you use to control it.
- **BimmerVision Diagnostics Collector** `bimmervision-diagnostics-collector` 0.2.12 · [Hexphase/BimmerVision](https://github.com/Hexphase/BimmerVision) · Parked camera capture with USB reports
- **BimmerVision iDrive 8 Beta Recorder** `bimmervision-id8-recorder` 0.2.106 · [Hexphase/BimmerVision](https://github.com/Hexphase/BimmerVision) · Required recorder service for BimmerVision. Sets up this car automatically; never includes another car’s credentials.
- **Đồng bộ giờ GPS tự động (GPS TimeSync)** `gps-timesync` 1.2.1 · [marilykinson-glitch/mgu-tailscale-qr](https://github.com/marilykinson-glitch/mgu-tailscale-qr) · Dịch vụ nền chạy liên tục trên MGU: đồng bộ đồng hồ Linux (chống timemand giật lùi giờ sau 5 giây) và đồng hồ táp-lô theo GPS xe, kèm dự phòng HTTP Date khi đậu trong nhà/hầm.
- **IPTV service** `amn-iptv` 0.3.7 · [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) · For the app IPTV: the live channels, films and series of your own Xtream Codes IPTV account on the head unit. A channel's MPEG-TS stream is decoded on the GPU into mgu-render's frame file (the app sho
- **Side View camera (centre display)** `amn-sideview-cam` 0.3.0 · [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) · Decodes camera frames to MGVF for the Side View centre display overlay.
- **Side View isolated camera test source** `amn-sideview-cam-test` 0.1.2 · [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) · Test-only camera decoder with separate control, status, log, state and MGVF paths. It never publishes to the instrument cluster or HUD and has no renderer service dependency.
- **Side View centre display overlay** `amn-sideview-overlay` 0.1.0 · [rudonggyn55-dotcom/idrive7-apps](https://github.com/rudonggyn55-dotcom/idrive7-apps) · Background camera overlay for the centre display.

## 更新 (65)

| App | 旧 → 新 | 来源 |
|---|---|---|
| HiCar receiver `hicar7-recv` | 0.1.1 → **0.1.2** | [1031527554/id7HC](https://github.com/1031527554/id7HC) |
| Cluster Light Keeper `cluster_light_keeper` | 0.1.1 → **0.1.3** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Cluster Light Keeper background check `mgu-cluster-light-keeper` | 0.1.2 → **0.1.3** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| eDrive `edrive` | 2.11.21 → **2.11.23** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Живые данные `live_data` | 1.2.15 → **1.2.16** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Обороты `redline` | 2.1.15 → **2.1.16** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Ambient config `ambient_config` | 2.8.11 → **2.8.13** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| M Vitals `car_vitals` | 2.28.6 → **2.28.7** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Drag Timer `draggy` | 2.7.13 → **2.7.14** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Fault Scanner `dtc_scanner` | 2.15.8 → **2.15.9** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| eDrive `edrive` | 2.11.19 → **2.11.23** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Engine Config `live_adjustments` | 0.9.24 → **0.9.25** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Live Data `live_data` | 1.2.13 → **1.2.17** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Redline `redline` | 2.1.13 → **2.1.17** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Service `service` | 1.7.7 → **1.7.8** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Warm-Up `warmup` | 1.12.11 → **1.12.12** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Transmission Config `zf8hp` | 1.5.19 → **1.5.20** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Car Lyrics `aref_carlyrics` | 0.25.2 → **0.25.4** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| ETA Bar `aref_eta` | 1.39.7 → **1.39.9** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Hub `aref_hub` | 0.1.15 → **0.1.17** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Live Data `live_data` | 1.2.16 → **1.2.17** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.16 → **2.1.17** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| E85 Blend `e85` | 1.2.1 → **1.2.2** | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) |
| Warm-Up `warmup` | 1.12.0 → **1.12.1** | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) |
| Cluster Themes `cluster_themes` | 0.20.0 → **0.21.0** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| DPF Monitoring `dpf_id7` | 1.5.0 → **1.6.0** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| DPF Monitoring (iDrive 8, untested) `dpf_id8` | 1.4.0 → **1.5.0** | [giuseppesalatino-boop/mgu-apps-id8](https://github.com/giuseppesalatino-boop/mgu-apps-id8) |
| BimmerVision Recorder `bimmervision-recorder` | 0.2.105 → **0.2.121** | [Hexphase/BimmerVision](https://github.com/Hexphase/BimmerVision) |
| Cockpit+ `id7_cockpit_plus` | 0.9.26 → **0.9.27** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| 허드레드라인 (한국어) `cluster_redline` | 1.5.100 → **1.5.106** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.5.100 → **1.5.106** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Cluster Redline 앞차 도우미 `redline-lead` | 0.14.9 → **0.14.12** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Fit Viewer local playback `fitviewer-local` | 0.4.16 → **0.4.17** | [jmwhelan/Fitviewer](https://github.com/jmwhelan/Fitviewer) |
| Fit Viewer `fitviewer_dashcam` | 0.4.16 → **0.4.17** | [jmwhelan/Fitviewer](https://github.com/jmwhelan/Fitviewer) |
| Cluster Tiles `cluster_tiles` | 0.3.2 → **0.3.4** | [logixa/idrive7cluster](https://github.com/logixa/idrive7cluster) |
| Waze HUD (2019 software) `waze-hud-19w26` | 1.2.0 → **1.2.1** | [MrNasser9/waze-hud-2019](https://github.com/MrNasser9/waze-hud-2019) |
| MyTube `driveview` | 0.1.20 → **0.1.21** | [my-little-garret/bmwapps](https://github.com/my-little-garret/bmwapps) |
| BMW AI Companion Agent `mgu-ai-agent` | 0.2.16 → **0.2.17** | [NamelsMissing/mgu-chatgpt-bridge](https://github.com/NamelsMissing/mgu-chatgpt-bridge) |
| MGU Analysis Bridge / BMW AI `mgu_chatgpt_bridge` | 0.2.2 → **0.2.3** | [NamelsMissing/mgu-chatgpt-bridge](https://github.com/NamelsMissing/mgu-chatgpt-bridge) |
| Vehicle Data `vehicle_data` | 0.2.16 → **0.2.18** | [NamelsMissing/mgu-chatgpt-bridge](https://github.com/NamelsMissing/mgu-chatgpt-bridge) |
| Center Gear Overlay `gear_overlay` | 1.0.0 → **1.0.2** | [openringlabs/m-apps](https://github.com/openringlabs/m-apps) |
| Datalog `p96_datalog` | 1.3.104 → **1.3.128** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Electric `p96_electric` | 0.1.68 → **0.1.87** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Exhaust `p96_exhaust` | 1.2.96 → **1.2.117** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Health `p96_health` | 1.4.5 → **1.4.32** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| HUD `p96_hud` | 0.1.77 → **0.1.105** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Lights `p96_lights` | 0.6.99 → **0.6.118** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Road Conditions `p96_roadconditions` | 1.0.23 → **1.0.32** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Standby `p96_standby` | 1.1.102 → **1.1.117** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Confort `fa_comfort` | 1.0.0 → **1.0.1** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| Stiri `fa_news` | 1.0.0 → **1.1.0** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| Vremea `fa_weather` | 1.0.0 → **1.1.0** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| QLD Motorsport `qm_motorsport` | 1.0.8 → **1.0.10** | [schnimo/qm-apps](https://github.com/schnimo/qm-apps) |
| Auto Drive Mode `auto_drive_mode` | 0.1.6 → **0.1.9** | [shakhid/idrive7-ru](https://github.com/shakhid/idrive7-ru) |
| TJM Car Lyrics `aref_carlyrics` | 0.24.9 → **0.25.4** | [tjmodsss/tjm-apps](https://github.com/tjmodsss/tjm-apps) |
| TJM Custom HUD `custom_hud` | 0.1.71 → **0.1.77** | [tjmodsss/tjm-apps](https://github.com/tjmodsss/tjm-apps) |
| TJM eDrive `edrive` | 2.11.21 → **2.11.23** | [tjmodsss/tjm-apps](https://github.com/tjmodsss/tjm-apps) |
| TJM Live Data `live_data` | 1.2.15 → **1.2.17** | [tjmodsss/tjm-apps](https://github.com/tjmodsss/tjm-apps) |
| TJM Video Hub `mgu_video_hub` | 0.3.0 → **0.3.3** | [tjmodsss/tjm-apps](https://github.com/tjmodsss/tjm-apps) |
| TJM Redline `redline` | 2.1.15 → **2.1.17** | [tjmodsss/tjm-apps](https://github.com/tjmodsss/tjm-apps) |
| CINEDRIVE `cinedrive` | 0.1.5 → **0.1.6** | [usbkrapal/cinedrive](https://github.com/usbkrapal/cinedrive) |
| Lane camera sidecar `lane-camera-sidecar` | 0.1.69 → **0.1.95** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Lane Change Alert `lane_change_alert` | 0.1.97 → **0.1.131** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| 车载歌词 `aref_carlyrics` | 0.25.0 → **0.25.4** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 预计到达时间 `aref_eta` | 1.39.6 → **1.39.9** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |

## 可能相关的新仓库（还没有 mgu-repo.json）(3)

- [adivro-hub/cartv](https://github.com/adivro-hub/cartv) ★0 · CarTV: live TV, Jellyfin and phone videos on BMW iDrive 7 (MGU), from your own sources
- [DuDu-BMW/MGU-ZH-TW](https://github.com/DuDu-BMW/MGU-ZH-TW) ★0 · BMW iDrive 7 台灣繁體中文應用程式商店
- [skalitov-bit/logger](https://github.com/skalitov-bit/logger) ★0 · Logger for BMW MGU ID7: GPU gauges, live charts, CSV and QR log transfer. Experimental, ROM-specific.
