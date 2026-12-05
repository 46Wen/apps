# 2026-12-05 13:48 UTC

## 新的商店源 (8)

- [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) ★15 · 5 个组件 · Automated Windows installer and assistant for BMW iDrive 7 (MGU ID7): root SSH, coding backup, MGU Store and apps, with a self-fixing Doctor
- [bmwtechservicesuk/Clusters](https://github.com/bmwtechservicesuk/Clusters) ★0 · 1 个组件 · Clusters for ID7 MGU
- [FDX100/KB](https://github.com/FDX100/KB) ★10 · 1 个组件 · —
- [markoni1408/mgu-e39-m5-cluster](https://github.com/markoni1408/mgu-e39-m5-cluster) ★14 · 1 个组件 · BMW E39 M5 Digital Cluster for iDrive 7/8 (MGU) by Marko DEV
- [SzymonStach19/m-logo-overlay](https://github.com/SzymonStach19/m-logo-overlay) ★0 · 1 个组件 · iDrive 7 (MGU) app: the M logo on BMW's own instrument cluster for plug-in hybrids, height and size set on the centre screen
- [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) ★32 · 2 个组件 · Idrive 7 & 8 user friendly root access + App Store installer
- [Carsmoto/MGU-Apps](https://github.com/Carsmoto/MGU-Apps) ★0 · 2 个组件 · CarsMoto Applications for BMW iDrive
- [dariuskenshy/idrive7-cockpit-plus-english](https://github.com/dariuskenshy/idrive7-cockpit-plus-english) ★0 · 2 个组件 · —

## 新的 App (7)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **BMWTECH Clusters** `cs_bmwtech_clusters` | 1.0.2 | [bmwtechservicesuk/Clusters](https://github.com/bmwtechservicesuk/Clusters) | Clusters made in Cluster Studio, drawn on the instrument cluster. Pick one, or Off for BMW's own cluster. |
| **KurdBimmer Themes** `kurdbimmer_themes` | 0.38.0 | [FDX100/KB](https://github.com/FDX100/KB) | Eighteen full-screen cluster themes with a Kurdish (Sorani) interface. By FDX100. Needs cluster-render. |
| **E39 M5 Cluster (Marko DEV)** `apex_dash` | 1.2.0 | [markoni1408/mgu-e39-m5-cluster](https://github.com/markoni1408/mgu-e39-m5-cluster) | Authentic BMW E39 M5 digital cluster for iDrive 7 and 8 (MGU) by Marko DEV. Features 5-needle startup sweep self-test, Check Control OBC display, dynamic LED warm-up arch, 7/8-speed Steptronic/DKG sel |
| **M Logo Overlay** `szs_mlogo` | 0.1.3 | [SzymonStach19/m-logo-overlay](https://github.com/SzymonStach19/m-logo-overlay) | Puts the M logo on BMW's own instrument cluster (plug-in hybrids cannot code it on): everything else stays the stock cluster. Height and size set on the centre screen. Off until you turn it on |
| **CarsMoto Maps on Cluster** `robertn_waze_cluster` |  | [Carsmoto/MGU-Apps](https://github.com/Carsmoto/MGU-Apps) | Adjustable CarPlay navigation map position on the BMW instrument cluster. Preset profiles and precise manual adjustment. |
| **Cockpit+** `id7_cockpit_plus` | 0.9.22 | [dariuskenshy/idrive7-cockpit-plus-english](https://github.com/dariuskenshy/idrive7-cockpit-plus-english) | Cockpit+ for BMW iDrive 7 (KOMBI4 + HUD): calibrated KOMBI4 bezel SDF FullView with 340/7 halo & custom fade width, symmetric Center Small Map (0x203), Pure Stock 0x100+0x200 mode, smooth BC card cycl |
| **Cockpit+** `id7_cockpit_plus` | 0.9.24 | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) | CarPlay / Android Auto map on the instrument cluster (FullView, center or stock), GPU speedometer, BC cards (media, trip, tyres, charging) and enhanced HUD, read-only. Italian / English. Works with th |

## 新的后台组件 (11)

- **iteriodev-comfort** `iteriodev-comfort`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-drplay** `iteriodev-drplay`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-overlays** `iteriodev-overlays`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-screencast** `iteriodev-screencast`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **iteriodev-tailscale** `iteriodev-tailscale`  · [ALMSTRA/mgu-assistant-2](https://github.com/ALMSTRA/mgu-assistant-2) · 
- **GPU renderer** `idrive7-renderd`  · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · The apps' own GPU renderer (mgu-render): draws them at 60 fps, beside the MGU Store's Renderer; installed with the apps
- **Controller gate** `mgu-inputgate` 1.0.0 · [waliworld/Bimmhacks](https://github.com/waliworld/Bimmhacks) · Lets the apps have the iDrive controller (tabs, page buttons, settings, Doom); loads into the HMI at the next start
- **CarsMoto Maps on Cluster — service** `waze-on-cluster` 0.14.2803 · [Carsmoto/MGU-Apps](https://github.com/Carsmoto/MGU-Apps) · Background component for CarsMoto Maps on Cluster.
- **Cockpit+ FullView Companion** `cockpit-fullview` 1.1.0 · [dariuskenshy/idrive7-cockpit-plus-english](https://github.com/dariuskenshy/idrive7-cockpit-plus-english) · Keeps legacy waze-on-cluster 2.x forks in pure FullView mode without overlapping C++ pods cleanly and reversibly
- **Cockpit+ FullView Companion** `cockpit-fullview` 1.2.1 · [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) · Companion tool of Cockpit+: runs the FullView builds of cluster-render and waze-on-cluster next to the stock tools, which stay installed, and sets them up for FullView. Removing it brings back the sto
- **Lane camera sidecar** `lane-camera-sidecar` 0.1.0 · [yikimst/x5-apps](https://github.com/yikimst/x5-apps) · Reads the drive recorder's camera frames and reports side-vehicle presence for the lane change alert app (iDrive 7)

## 更新 (61)

| App | 旧 → 新 | 来源 |
|---|---|---|
| idv7lol `idv7lol` | 0.2.32 → **0.2.34** | [ALMSTRA/idv7lol](https://github.com/ALMSTRA/idv7lol) |
| Ambient config `ambient_config` | 2.8.10 → **2.8.11** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Drag Timer `draggy` | 2.7.12 → **2.7.13** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Engine Config `live_adjustments` | 0.9.23 → **0.9.24** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Live Data `live_data` | 1.2.11 → **1.2.13** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| Redline `redline` | 2.1.10 → **2.1.13** | [ao960317li/hdp-idrive7-apps](https://github.com/ao960317li/hdp-idrive7-apps) |
| ETA Bar `aref_eta` | 1.33.0 → **1.33.1** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| PP DATA `pp_engine_preview` | 0.2.34 → **0.2.36** | [Boostedda13/PP-ID8-APPS](https://github.com/Boostedda13/PP-ID8-APPS) |
| Ambient config `ambient_config` | 2.8.10 → **2.8.11** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Live Data `live_data` | 1.2.12 → **1.2.13** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.11 → **2.1.13** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Ambient config `ambient_config` | 2.8.10 → **2.8.11** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Live Data `live_data` | 1.2.11 → **1.2.13** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Redline `redline` | 2.1.10 → **2.1.13** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| BimmerVision Recorder `bimmervision-recorder` | 0.2.104 → **0.2.105** | [Hexphase/BimmerVision](https://github.com/Hexphase/BimmerVision) |
| 허드레드라인 (한국어) `cluster_redline` | 1.5.35 → **1.5.59** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.5.35 → **1.5.59** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Cluster Redline 앞차 도우미 `redline-lead` | 0.13.13 → **0.13.23** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Custom Cluster `custom_cluster` | 0.1.93 → **0.1.98** | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) |
| Custom HUD `custom_hud` | 0.1.69 → **0.1.71** | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) |
| Equalizer DSP (experimental) `equalizer` | 0.3.0 → **0.4.2** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Equalizer PCM DSP `mgu-equalizer-dsp` | 0.2.3 → **0.3.2** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Datalog `p96_datalog` | 1.3.54 → **1.3.71** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Electric `p96_electric` | 0.1.35 → **0.1.43** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Exhaust `p96_exhaust` | 1.2.53 → **1.2.64** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Health `p96_health` | 1.3.55 → **1.3.70** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| HUD `p96_hud` | 0.1.38 → **0.1.47** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Lights `p96_lights` | 0.6.60 → **0.6.69** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Standby `p96_standby` | 1.1.63 → **1.1.71** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| TomWrks Sound Audio `tomwrks-audiod` | 1.4.0 → **1.5.0** | [pnda420/sounds](https://github.com/pnda420/sounds) |
| TomWrks Sound `tomwrks_sound` | 1.4.0 → **1.5.0** | [pnda420/sounds](https://github.com/pnda420/sounds) |
| Ogni `ogni` | 0.3.0 → **0.4.0** | [sargsyanvlad/ogni](https://github.com/sargsyanvlad/ogni) |
| Ambient config `ambient_config` | 2.8.10 → **2.8.11** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Drag Timer `draggy` | 2.7.12 → **2.7.13** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Engine Config `live_adjustments` | 0.9.23 → **0.9.24** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Live Data `live_data` | 1.2.11 → **1.2.13** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Redline `redline` | 2.1.10 → **2.1.13** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Horology Cluster `szs_horology` | 0.1.2 → **0.2.3** | [SzymonStach19/horology-cluster](https://github.com/SzymonStach19/horology-cluster) |
| ACR Performance `acrja_performance` | 0.13.33 → **0.13.34** | [acrgroupja/Idrive7-rel](https://github.com/acrgroupja/Idrive7-rel) |
| Base Player `base_player` | 0.4.12 → **0.4.13** | [alex-base-pr/base-player](https://github.com/alex-base-pr/base-player) |
| xDrive Off `xdrive_off` | 0.3.2 → **0.4.0** | [alex-base-pr/base-player](https://github.com/alex-base-pr/base-player) |
| Ladekurve `i4ev_charge` | 0.2.0 → **0.4.0** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| Effizienz-Coach `i4ev_coach` | 0.2.0 → **0.3.0** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| Vorkonditionierung `i4ev_precond` | 0.2.0 → **0.3.0** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| Rekuperation `i4ev_regen` | 0.2.0 → **0.3.0** | [Freeway6/BMWeDriveApps](https://github.com/Freeway6/BMWeDriveApps) |
| M Drive `andrei_mdrive` | 0.5.0 → **0.9.1** | [grabandrey/m-drive-control](https://github.com/grabandrey/m-drive-control) |
| Trợ thủ Camera & VietMap `bimmer-drive` | 1.3.12 → **1.3.17** | [marilykinson-glitch/bimmer-drive](https://github.com/marilykinson-glitch/bimmer-drive) |
| Camera & VietMap `bimmer_drive` | 1.3.12 → **1.3.17** | [marilykinson-glitch/bimmer-drive](https://github.com/marilykinson-glitch/bimmer-drive) |
| Lampa `lampa` | 0.1.0 → **0.1.1** | [usbkrapal/mgu-lampa](https://github.com/usbkrapal/mgu-lampa) |
| Blitzer `blitzer` | 0.6.1 → **0.6.2** | [vucko-adv/apps](https://github.com/vucko-adv/apps) |
| Lane Change Alert `lane_change_alert` | 0.1.64 → **0.1.67** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| 氛围灯设置 `ambient_config` | 2.8.10 → **2.8.11** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 养护记录 `aref_carcare` | 0.2.8 → **0.2.9** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车载歌词 `aref_carlyrics` | 0.23.0 → **0.24.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 行车监测 `aref_carwatch` | 0.1.8 → **0.1.9** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 预计到达时间 `aref_eta` | 1.32.6 → **1.33.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机接口目录 `aref_explorer` | 0.2.9 → **0.2.10** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 轮胎设置 `aref_tires` | 0.2.6 → **0.2.7** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| RideTube `jap_ridetube` | 0.7.0 → **0.7.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 实时数据 `live_data` | 1.2.11 → **1.2.13** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 换挡提示 `redline` | 2.1.10 → **2.1.13** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |

## 可能相关的新仓库（还没有 mgu-repo.json）(4)

- [bcs-develop/bcs-mgu-apps](https://github.com/bcs-develop/bcs-mgu-apps) ★0 · —
- [bology/nf-voice-ai](https://github.com/bology/nf-voice-ai) ★0 · Voice AI app for BMW NBT Evo iDrive 6 via NBTFoundry
- [Hcaepllams/mgu-rpm-bridge](https://github.com/Hcaepllams/mgu-rpm-bridge) ★0 · Standalone BMW ID8 MGU SOME/IP to USB-CDC serial RPM telemetry bridge (MGU Store tool)
- [youuseph/jzf-idrive-apps](https://github.com/youuseph/jzf-idrive-apps) ★0 · JZF G-Code — aplikacje iDrive 7 (BMW MGU) do MGU Store: JZF Fault Scanner, Trasa na zegarach
