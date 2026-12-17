# 2026-12-17 13:36 UTC

## 新的商店源 (5)

- [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) ★22 · 5 个组件 · Automated Windows installer and assistant for BMW iDrive 7 (MGU ID7): root SSH, coding backup, MGU Store and apps, with a self-fixing Doctor
- [AnamRaz/m340i-id7-beta](https://github.com/AnamRaz/m340i-id7-beta) ★0 · 1 个组件 · Private BMW iDrive 7 M340i M8 hardware test
- [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) ★33 · 2 个组件 · Idrive 7 & 8 user friendly root access + App Store installer
- [KalinYorgov/idrive7_opf_app](https://github.com/KalinYorgov/idrive7_opf_app) ★0 · 1 个组件 · —
- [lamer80/mgu-id7-local-music](https://github.com/lamer80/mgu-id7-local-music) ★0 · 1 个组件 · Музыка офлайн для BMW iDrive 7. Установка через MGU Store.

## 新的 App (4)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **M8 Cluster** `m8_cluster` | 1.2.0 | [AnamRaz/m340i-id7-beta](https://github.com/AnamRaz/m340i-id7-beta) | Redraws the instrument cluster in an M8-style layout for the M340i: two glass rev blades round the gear and speed (0 to 7000 rpm), tire pressures on the left as on the M8 (or four readouts), now playi |
| **OPF Monitor** `idrive7_opf_app` | 0.1.0 | [KalinYorgov/idrive7_opf_app](https://github.com/KalinYorgov/idrive7_opf_app) | Petrol particulate filter (OPF): soot, ash, pressure, temperatures, overrun fuel cut, live data, regeneration history, background tracking, KOMBI alerts, 3D view and demo. Read-only. ID8 untested. |
| **Музыка офлайн** `local_music` | 0.2.4 | [lamer80/mgu-id7-local-music](https://github.com/lamer80/mgu-id7-local-music) | Коллекция для BMW iDrive 7 с импортом MP3, M4A, FLAC и PCM WAV с USB. |
| **行车记录仪视频管理** `dashcam_sender` | 0.1.2 | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) | 浏览、播放和管理 BMW 行车记录仪视频。无线发送需另装 MGU LocalSend Service。 |

## 新的后台组件 (8)

- **iteriodev-comfort** `iteriodev-comfort`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-drplay** `iteriodev-drplay`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-overlays** `iteriodev-overlays`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-screencast** `iteriodev-screencast`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-tailscale** `iteriodev-tailscale`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **Paget96 Garage player** `p96-player` 0.1.0 · [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) · Plays video and its sound for the Garage app Video: files, live streams and YouTube. Installed with Video.
- **GPU renderer** `idrive7-renderd`  · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · The apps' own GPU renderer (mgu-render): draws them at 60 fps, beside the MGU Store's Renderer; installed with the apps
- **Controller gate** `mgu-inputgate` 1.0.0 · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · Lets the apps have the iDrive controller (tabs, page buttons, settings, Doom); loads into the HMI at the next start

## 更新 (110)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Cockpit Tools `cluster_light_keeper` | 0.6.5 → **0.6.11** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Cockpit Tools background check `mgu-cluster-light-keeper` | 0.6.5 → **0.6.11** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| ANIMOTION `custom_allinone` | 1.9.67 → **1.9.87** | [animotion-app/ANIMOTION](https://github.com/animotion-app/ANIMOTION) |
| Ambient config `ambient_config` | 2.8.13 → **2.8.17** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| M Vitals `car_vitals` | 2.28.7 → **2.28.15** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Drag Timer `draggy` | 2.7.14 → **2.7.15** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Fault Scanner `dtc_scanner` | 2.15.9 → **2.15.10** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Virtual Dyno `dyno` | 1.6.15 → **1.7.0** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| eDrive `edrive` | 2.11.23 → **2.11.24** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Engine Config `live_adjustments` | 0.9.25 → **0.9.27** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Live Data `live_data` | 1.2.17 → **1.2.20** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Redline `redline` | 2.1.17 → **2.1.27** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Service `service` | 1.7.8 → **1.7.9** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Warm-Up `warmup` | 1.12.12 → **1.12.13** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Transmission Config `zf8hp` | 1.5.20 → **1.5.21** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Car Lyrics `aref_carlyrics` | 0.25.16 → **0.25.17** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| ETA Bar `aref_eta` | 1.39.26 → **1.39.28** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Hub `aref_hub` | 0.1.36 → **0.1.38** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Ambient config `ambient_config` | 2.8.16 → **2.8.17** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| M Vitals `car_vitals` | 2.28.8 → **2.28.15** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Virtual Dyno `dyno` | 1.6.15 → **1.7.0** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Live Data `live_data` | 1.2.19 → **1.2.20** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.25 → **2.1.27** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Service `service` | 1.7.9 → **1.7.11** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| 허드레드라인 (한국어) `cluster_redline` | 1.6.4 → **1.6.7** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.6.4 → **1.6.7** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| MGU GameStation `mgu_gamestation` | 0.14.0 → **0.16.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| M_Vision AI `m_vision` | 0.3.1 → **0.4.0** | [nunovelasco-creator/M_Vision-AI-](https://github.com/nunovelasco-creator/M_Vision-AI-) |
| Datalog `p96_datalog` | 1.3.189 → **1.3.220** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Electric `p96_electric` | 0.1.127 → **0.1.145** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Exhaust `p96_exhaust` | 1.2.160 → **1.2.177** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Health `p96_health` | 1.4.90 → **1.5.24** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| HUD `p96_hud` | 0.1.176 → **0.1.213** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Lights `p96_lights` | 0.6.170 → **0.6.189** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Road Conditions `p96_roadconditions` | 1.0.66 → **1.0.82** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Standby `p96_standby` | 1.1.162 → **1.1.182** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Video `p96_video` | 0.0.34 → **0.0.52** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Ambient config `ambient_config` | 2.8.16 → **2.8.17** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| M Vitals `car_vitals` | 2.28.8 → **2.28.15** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Virtual Dyno `dyno` | 1.6.15 → **1.7.0** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Live Data `live_data` | 1.2.19 → **1.2.20** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Redline `redline` | 2.1.22 → **2.1.27** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Service `service` | 1.7.9 → **1.7.11** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Plate Guard AVB/OCR Daemon `plate-guard-daemon` | 0.3.0 → **0.4.0** | [andy95/idrive7-apps](https://github.com/andy95/idrive7-apps) |
| Plate Guard `plate_guard` | 0.4.0 → **0.5.0** | [andy95/idrive7-apps](https://github.com/andy95/idrive7-apps) |
| Dashcam Sender `dashcam_sender` | 0.1.1 → **0.1.2** | [chyiz/idrive7-dashcam-sender](https://github.com/chyiz/idrive7-dashcam-sender) |
| MGU LocalSend `localsend` | 0.2.2 → **0.2.3** | [chyiz/mgu-localsend](https://github.com/chyiz/mgu-localsend) |
| MGU LocalSend Service `mgu-localsend` | 0.2.1 → **0.2.2** | [chyiz/mgu-localsend](https://github.com/chyiz/mgu-localsend) |
| Cat Clusters `cat_clusters` | 0.29.1 → **0.31.0** | [DrStranger/idrive7-apps](https://github.com/DrStranger/idrive7-apps) |
| ECU Live Data `boostline` | 1.2.0 → **1.4.0** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| DPF Monitoring `dpf_id7` | 1.6.1 → **1.6.3** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| True Time `true_time` | 1.2.0 → **1.3.1** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| JittersCluster `jitters_cluster` | 1.3.18 → **1.3.19** | [Jitters0/JittersCluster](https://github.com/Jitters0/JittersCluster) |
| Подсветка `cabin_lights` | 0.2.1 → **0.2.2** | [kazdenleo/mgu-car-expenses](https://github.com/kazdenleo/mgu-car-expenses) |
| Рядом `cabin_nearby` | 0.1.2 → **0.1.3** | [kazdenleo/mgu-car-expenses](https://github.com/kazdenleo/mgu-car-expenses) |
| Расходы `car_expenses` | 0.5.2 → **0.6.0** | [kazdenleo/mgu-car-expenses](https://github.com/kazdenleo/mgu-car-expenses) |
| LUXO Motor Sound `patryklars6_motor_sound` | 0.5.1 → **0.5.3** | [patryklars6/BMW-Motor-Sound-MGU-App](https://github.com/patryklars6/BMW-Motor-Sound-MGU-App) |
| Waze on cluster `waze-on-cluster` | 0.16.7 → **0.16.13** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| QLD Motorsport `qm_motorsport` | 1.1.4 → **1.1.8** | [schnimo/qm-apps](https://github.com/schnimo/qm-apps) |
| Flex Fuel `swc_flex` | 0.14.0 → **0.15.0** | [StepwiseCord804/Idrive_7_new_apps](https://github.com/StepwiseCord804/Idrive_7_new_apps) |
| Afterglow `afterglow` | 0.7.3 → **0.9.5** | [T3RRORTOAST/afterglow](https://github.com/T3RRORTOAST/afterglow) |
| Automations service `automations` | 0.2.2 → **0.3.0** | [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) |
| Zeiger `zeiger` | 0.91.1 → **0.92.2** | [vucko-adv/apps](https://github.com/vucko-adv/apps) |
| Beem-Net `mgu_browser` | 1.2.33 → **1.6.11** | [waliworld/Beem-Net](https://github.com/waliworld/Beem-Net) |
| Lane camera sidecar `lane-camera-sidecar` | 0.1.101 → **0.1.104** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| RideAni `rideani` | 0.1.51 → **0.1.52** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| RideAni service `rideani-d` | 0.1.169 → **0.1.191** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Traffic ETA `traffic_guidance` | 0.6.92 → **0.6.108** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| 氛围灯设置 `ambient_config` | 2.8.13 → **2.8.16** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车载歌词 `aref_carlyrics` | 0.25.16 → **0.25.17** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 预计到达时间 `aref_eta` | 1.39.18 → **1.39.27** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Aref 行车总览 `aref_hub` | 0.1.28 → **0.1.37** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 远程启动空调设置 `aref_startclimate` | 0.6.3 → **0.6.4** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Blitzer 道路提醒 `blitzer` | 0.8.1 → **0.9.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 增压仪表 `boostline_cn` | 1.2.0 → **1.3.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车辆仪表 `car_vitals` | 2.28.8 → **2.28.15** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Chepa 赛道仪表 `chepa_racing` | 0.5.12 → **0.6.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 座舱工具 `cluster_light_keeper` | 0.1.3 → **0.6.7** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Cluster+ 仪表与抬头显示 `cluster_metrics` | 0.9.21 → **0.9.22** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 自定义 HUD `custom_hud` | 0.1.78 → **0.1.82** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| DPF 仪表 `dpf_id7_cn` | 1.2.0 → **1.6.2** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 柴油颗粒捕集器 `dpf_monitor` | 0.4.0 → **0.4.2** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 虚拟马力机 `dyno` | 1.6.15 → **1.7.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| eDrive 仪表 `edrive` | 2.11.19 → **2.11.24** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Fit Viewer 行车录像 `fitviewer_dashcam` | 0.4.17 → **0.4.25** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| G21 加热控制 `g21_wheelheat` | 0.5.6 → **0.5.7** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 仪表挡位叠加 `gear_overlay` | 1.0.2 → **1.0.4** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车载热点 `hotspot_studio` | 0.1.5 → **0.1.10** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Cockpit+ 驾驶舱增强 `id7_cockpit_plus` | 0.9.26 → **0.9.29** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 柴油颗粒捕集器监测 `idrive7_dpf_app` | 0.1.19 → **0.2.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| idv7lol 仪表 `idv7lol` | 0.2.29 → **0.2.36** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 发动机配置 `live_adjustments` | 0.9.23 → **0.9.27** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 实时数据 `live_data` | 1.2.19 → **1.2.20** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 驻车游戏音频服务 `mgu-gamestation-audio` | 0.2.0 → **0.3.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 驻车游戏模拟器核心 `mgu-gamestation-retro` | 0.4.0 → **0.5.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| MGU 驻车游戏机 `mgu_gamestation` | 0.9.1 → **0.16.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| MGU 视频中心 `mgu_video_hub` | 0.3.3 → **0.4.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机数据记录（简中） `p96_datalog` | 1.3.141 → **1.3.216** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机电驱数据（简中） `p96_electric` | 0.1.93 → **0.1.143** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机排气状态（简中） `p96_exhaust` | 1.2.125 → **1.2.175** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机健康面板（简中） `p96_health` | 1.4.41 → **1.5.20** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机抬头显示（简中） `p96_hud` | 0.1.119 → **0.1.209** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机灯光面板（简中） `p96_lights` | 0.6.125 → **0.6.187** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机路况面板（简中） `p96_roadconditions` | 1.0.36 → **1.0.81** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机待机面板（简中） `p96_standby` | 1.1.123 → **1.1.179** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| QM Motorsport 赛道仪表 `qm_motorsport` | 1.0.10 → **1.1.4** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 后排舒适控制 `rear_comfort` | 0.5.6 → **0.5.7** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 换挡提示 `redline` | 2.1.24 → **2.1.26** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| SWC 燃料数据 `swc_flex` | 0.11.2 → **0.15.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Zeiger 仪表主题 `zeiger` | 0.83.6 → **0.92.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |

## 可能相关的新仓库（还没有 mgu-repo.json）(3)

- [nunovelasco-creator/M_Service](https://github.com/nunovelasco-creator/M_Service) ★0 · BMW MGU Service & Maintenance — M_STORE Edition
- [skalitov-bit/atm-link](https://github.com/skalitov-bit/atm-link) ★1 · ATM Link for BMW iDrive 7 · Read-only connectivity diagnostics and local snapshot comparison for MGU Store.
- [zhangwk/idrive7-mgu-sideview-dual](https://github.com/zhangwk/idrive7-mgu-sideview-dual) ★1 · —
