# 2026-12-18 13:09 UTC

## 新的商店源 (5)

- [chyiz/idrive7-picture-frame](https://github.com/chyiz/idrive7-picture-frame) ★1 · 1 个组件 · Full-screen digital picture frame app for BMW iDrive 7 with USB & optional LocalSend import, multi-touch/controller framing, and customizable slideshow
- [HodgCodg/bass-ambient](https://github.com/HodgCodg/bass-ambient) ★0 · 4 个组件 · Bass Ambient: BMW iDrive 7 (MGU) ambient light that pulses with the bass of the music. Fork of idrive7-apps' Ambient config (MIT).
- [MrNasser9/waze-hud-wide](https://github.com/MrNasser9/waze-hud-wide) ★0 · 2 个组件 · Waze HUD for BMW iDrive 7 (fork of JustAnotherPU/waze-hud) with a larger cluster map: Map size 100-150%
- [NohesiJake/HEZIFIED](https://github.com/NohesiJake/HEZIFIED) ★0 · 2 个组件 · Native performance cockpit for BMW MGU iDrive 7 and iDrive 8. Private development.
- [nunovelasco-creator/M_STORE](https://github.com/nunovelasco-creator/M_STORE) ★1 · 1 个组件 · MGU Apps Central Repository

## 新的 App (12)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **Picture Frame** `picture_frame` | 0.1.0 | [chyiz/idrive7-picture-frame](https://github.com/chyiz/idrive7-picture-frame) | Full-screen digital picture frame for BMW iDrive 7 with USB and optional LocalSend import, custom crop and positioning, multi-touch and controller framing, and customizable slideshow order. |
| **IPTV M3U** `iptv_m3u` | 0.1.5 | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) | Live TV with a built-in list of free Italian channels, or your own M3U list: favourites, groups, search, XMLTV guide and a full-screen player |
| **xDrive Live Data** `xdrive_live_data` | 0.2.1 | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) | The xDrive torque split between the front and rear axle on a see-through 5 Series Touring, with the DSC mode; the split from the car's own signal or, failing that, from the transfer case |
| **Bass Ambient** `bass_ambient` | 0.1.0 | [HodgCodg/bass-ambient](https://github.com/HodgCodg/bass-ambient) | Ambient config with one more animation: the cabin light pulses with the bass of whatever is playing |
| **Jitters Cruise** `jitters_cruise` | 1.0.0 | [Jitters0/JittersCluster](https://github.com/Jitters0/JittersCluster) | Parked read-only source check for Highway. Press Start in P and photograph the results after 40 seconds. Does not draw on the cluster. |
| **jap_waze_cluster** `jap_waze_cluster` |  | [MrNasser9/waze-hud-wide](https://github.com/MrNasser9/waze-hud-wide) |  |
| **HEZIFIED** `hezified` | 0.1.0 | [NohesiJake/HEZIFIED](https://github.com/NohesiJake/HEZIFIED) | HEZIFIED 0.1.0-beta performance cockpit for BMW MGU iDrive 7 and 8 with five selectable layouts and the original Queensland Motorsport functions. |
| **座舱氛围灯** `cabin_lights` | 0.2.2 | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) | 按驾驶模式或转速切换氛围灯。可选灯效会写入车身控制模块，请勿与其他控制同一 LIN 总线的灯光应用同时启用。 |
| **附近见闻** `cabin_nearby` | 0.1.3 | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) | 供乘客查看附近的知识卡片和问答，内置俄罗斯城市示例。默认离线，联网搜索会向维基百科发送坐标，在线朗读会向 Google 发送文字。 |
| **用车记账** `car_expenses` | 0.6.1 | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) | 记录加油、养护和日常支出，按里程与时间提醒保养。金额沿用上游的卢布、欧元或美元。 |
| **汽油颗粒捕集器监测** `idrive7_opf_app` | 0.1.0 | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) | 只读查看 B38、B48、B58 汽油机的 OPF 积碳、温度和压差，根据读数推算再生状态。上游仅用模拟数据验证，实车支持情况待确认。 |
| **xDrive 四驱数据** `xdrive_live_data` | 0.1.0 | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) | 显示车速、挡位、发动机扭矩和 DSC 状态。当前版本仅演示模式显示前后轴扭矩分配，实车暂不读取分动器。 |

## 新的后台组件 (7)

- **IPTV M3U service** `iptv-m3u` 0.1.3 · [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) · For the app IPTV M3U: the live channels of an Italian list that is included, or of your own M3U list (a link, or a file sent from the phone) on the head unit. HLS (MPEG-TS, fMP4, separate audio) and M
- **Bass tap** `bass-tap` 0.1.0 · [HodgCodg/bass-ambient](https://github.com/HodgCodg/bass-ambient) · Hears the bass of the music for Bass Ambient (the song-recognition audio port, read only while its Bass animation runs)
- **GPU renderer** `idrive7-renderd` 2.1.19 · [HodgCodg/bass-ambient](https://github.com/HodgCodg/bass-ambient) · The apps' own GPU renderer (mgu-render): draws them at 60 fps, beside the MGU Store's Renderer; installed with the apps (iDrive 7 and iDrive 8)
- **Controller gate** `mgu-inputgate` 1.2.2 · [HodgCodg/bass-ambient](https://github.com/HodgCodg/bass-ambient) · Lets the apps have the iDrive controller (tabs, page buttons, settings, Doom); loads into the HMI at the next start (iDrive 7 and iDrive 8)
- **Waze HUD on cluster** `jap-waze-on-cluster` 1.3.0 · [MrNasser9/waze-hud-wide](https://github.com/MrNasser9/waze-hud-wide) · Shows the CarPlay or Android Auto map on the instrument cluster and Waze's next turn on BMW's own HUD arrows: a root helper applies the reversible carplay and aapd patches where each is supported, and
- **HEZIFIED cluster backgrounds** `hezified-cluster-bg` 0.1.0 · [NohesiJake/HEZIFIED](https://github.com/NohesiJake/HEZIFIED) · Optional iDrive 8 cluster background targets for HEZIFIED; requires Cluster Render.
- **M_OEM Probe** `m-oem-probe` 0.3.0 · [nunovelasco-creator/M_STORE](https://github.com/nunovelasco-creator/M_STORE) · Read-only M Laptimer RHMI private-field simulation. No OEM writes or actual icon visibility changes.

## 更新 (84)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Cockpit Tools `cluster_light_keeper` | 0.6.11 → **0.6.14** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Cockpit Tools background check `mgu-cluster-light-keeper` | 0.6.11 → **0.6.14** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Plate Guard AVB/OCR Daemon `plate-guard-daemon` | 0.4.0 → **0.4.2** | [andy95/idrive7-apps](https://github.com/andy95/idrive7-apps) |
| Plate Guard `plate_guard` | 0.5.0 → **0.5.2** | [andy95/idrive7-apps](https://github.com/andy95/idrive7-apps) |
| ETA Bar `aref_eta` | 1.39.28 → **1.39.29** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Hub `aref_hub` | 0.1.38 → **0.1.39** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Ambient config `ambient_config` | 2.8.17 → **2.8.19** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.27 → **2.1.29** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Dashcam Sender `dashcam_sender` | 0.1.2 → **0.1.4** | [chyiz/idrive7-dashcam-sender](https://github.com/chyiz/idrive7-dashcam-sender) |
| MGU LocalSend `localsend` | 0.2.3 → **0.2.5** | [chyiz/mgu-localsend](https://github.com/chyiz/mgu-localsend) |
| MGU LocalSend Service `mgu-localsend` | 0.2.2 → **0.2.4** | [chyiz/mgu-localsend](https://github.com/chyiz/mgu-localsend) |
| Хранилище видеорегистратора `easy-bimmer-driverecorder-storage` | 0.1.0 → **0.1.1** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Cat Clusters `cat_clusters` | 0.31.0 → **0.33.0** | [DrStranger/idrive7-apps](https://github.com/DrStranger/idrive7-apps) |
| ECU Live Data `boostline` | 1.4.0 → **1.4.4** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| DPF Monitoring `dpf_id7` | 1.6.3 → **1.6.4** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| Cockpit+ FullView Companion `cockpit-fullview` | 1.2.8 → **1.2.9** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Cockpit+ `id7_cockpit_plus` | 0.9.41 → **0.9.42** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| 허드레드라인 (한국어) `cluster_redline` | 1.6.7 → **1.6.13** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.6.7 → **1.6.13** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Cluster Redline 앞차 도우미 `redline-lead` | 0.14.13 → **0.14.15** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| 시트 Easy Access (한국어) `seats_easy_access_ko` | 0.11.1 → **0.11.2** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Расходы `car_expenses` | 0.6.0 → **0.6.1** | [kazdenleo/mgu-car-expenses](https://github.com/kazdenleo/mgu-car-expenses) |
| Track Dash `mdev_trackdash` | 1.0.24 → **1.0.25** | [mfreitas84/id8_motorsportDash](https://github.com/mfreitas84/id8_motorsportDash) |
| MyTube `driveview` | 0.1.23 → **0.1.25** | [my-little-garret/bmwapps](https://github.com/my-little-garret/bmwapps) |
| MyTube service `driveview-d` | 0.1.18 → **0.1.19** | [my-little-garret/bmwapps](https://github.com/my-little-garret/bmwapps) |
| Cluster Lyrics `cluster_lyrics` | 0.1.5 → **0.1.6** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Ambient Lighting `g21_ambient` | 0.4.7 → **0.4.8** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Heating Comfort `g21_wheelheat` | 0.5.7 → **0.6.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| GIF Home `gif_home` | 0.4.0 → **0.4.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Light Flasher `light_flasher` | 0.1.26 → **0.1.27** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Light Show `light_show` | 0.4.9 → **0.4.10** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| GameStation PCM Output `mgu-gamestation-audio` | 0.3.0 → **0.3.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| GameStation Retro Cores `mgu-gamestation-retro` | 0.5.0 → **0.5.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Active Sound PCM Output `mgu-sound-pcm` | 0.1.0 → **0.1.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Video Hub YouTube (yt-dlp 2026.12.06) `mgu-video-ytdlp` | 1.1.0 → **1.1.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Game Station `mgu_gamestation` | 0.16.1 → **0.16.5** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Phone Terminal `mgu_phone_terminal` | 0.1.7 → **0.1.8** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| MGU Video Hub `mgu_video_hub` | 0.4.1 → **0.4.6** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| AI Companion `mgu_chatgpt_bridge` | 0.2.3 → **0.2.4** | [NamelsMissing/mgu-chatgpt-bridge](https://github.com/NamelsMissing/mgu-chatgpt-bridge) |
| Vehicle Data `vehicle_data` | 0.2.19 → **0.2.23** | [NamelsMissing/mgu-chatgpt-bridge](https://github.com/NamelsMissing/mgu-chatgpt-bridge) |
| Datalog `p96_datalog` | 1.3.220 → **1.3.222** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Electric `p96_electric` | 0.1.145 → **0.1.146** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Exhaust `p96_exhaust` | 1.2.177 → **1.2.178** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Health `p96_health` | 1.5.24 → **1.5.25** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| HUD `p96_hud` | 0.1.213 → **0.1.215** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Lights `p96_lights` | 0.6.189 → **0.6.190** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Road Conditions `p96_roadconditions` | 1.0.82 → **1.0.83** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Standby `p96_standby` | 1.1.182 → **1.1.183** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Video `p96_video` | 0.0.52 → **0.0.53** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| DPF/OPF Monitor `idrive7_dpf_app` | 0.2.0 → **0.2.2** | [sas46/idrive7_dpf_app](https://github.com/sas46/idrive7_dpf_app) |
| QLD Motorsport `qm_motorsport` | 1.1.8 → **1.1.11** | [schnimo/qm-apps](https://github.com/schnimo/qm-apps) |
| Beem-Net `mgu_browser` | 1.6.11 → **1.6.13** | [waliworld/Beem-Net](https://github.com/waliworld/Beem-Net) |
| Cluster ETA `cluster_eta` | 0.1.54 → **0.1.61** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Lane camera sidecar `lane-camera-sidecar` | 0.1.104 → **0.1.108** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Lane Change Alert `lane_change_alert` | 0.1.135 → **0.1.140** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| RideAni `rideani` | 0.1.52 → **0.1.56** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| RideAni service `rideani-d` | 0.1.191 → **0.1.220** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Traffic ETA `traffic_guidance` | 0.6.108 → **0.6.109** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| 氛围灯设置 `ambient_config` | 2.8.16 → **2.8.18** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 预计到达时间 `aref_eta` | 1.39.27 → **1.39.29** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Aref 行车总览 `aref_hub` | 0.1.37 → **0.1.39** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 座舱工具 `cluster_light_keeper` | 0.6.7 → **0.6.11** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 行车记录仪视频管理 `dashcam_sender` | 0.1.2 → **0.1.3** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| DPF 仪表 `dpf_id7_cn` | 1.6.2 → **1.6.3** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 柴油颗粒捕集器监测 `idrive7_dpf_app` | 0.2.0 → **0.2.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| RideTube `jap_ridetube` | 0.7.2 → **0.7.4** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 驻车游戏音频服务 `mgu-gamestation-audio` | 0.3.0 → **0.3.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 驻车游戏模拟器核心 `mgu-gamestation-retro` | 0.5.0 → **0.5.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| MGU 视频中心组件 `mgu-video-ytdlp` | 1.1.0 → **1.1.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| MGU 驻车游戏机 `mgu_gamestation` | 0.16.1 → **0.16.3** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| MGU 视频中心 `mgu_video_hub` | 0.4.1 → **0.4.5** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机数据记录（简中） `p96_datalog` | 1.3.216 → **1.3.221** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机电驱数据（简中） `p96_electric` | 0.1.143 → **0.1.146** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机排气状态（简中） `p96_exhaust` | 1.2.175 → **1.2.178** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机健康面板（简中） `p96_health` | 1.5.20 → **1.5.25** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机抬头显示（简中） `p96_hud` | 0.1.209 → **0.1.214** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机灯光面板（简中） `p96_lights` | 0.6.187 → **0.6.190** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机路况面板（简中） `p96_roadconditions` | 1.0.81 → **1.0.83** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车机待机面板（简中） `p96_standby` | 1.1.179 → **1.1.183** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| QM Motorsport 赛道仪表 `qm_motorsport` | 1.1.4 → **1.1.10** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 换挡提示 `redline` | 2.1.26 → **2.1.27** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 保养信息 `service` | 1.7.9 → **1.7.11** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 加减速计时 `true_time_cn` | 1.2.0 → **1.3.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Zeiger 仪表主题 `zeiger` | 0.92.1 → **0.92.2** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |

## 被移除 (7)

- iteriodev-comfort `iteriodev-comfort` · ALMSTRA/mgu-assistant-2
- iteriodev-drplay `iteriodev-drplay` · ALMSTRA/mgu-assistant-2
- iteriodev-overlays `iteriodev-overlays` · ALMSTRA/mgu-assistant-2
- iteriodev-screencast `iteriodev-screencast` · ALMSTRA/mgu-assistant-2
- iteriodev-tailscale `iteriodev-tailscale` · ALMSTRA/mgu-assistant-2
- GPU renderer `idrive7-renderd` · waliworld/Bimmhacks
- Controller gate `mgu-inputgate` · waliworld/Bimmhacks

## 可能相关的新仓库（还没有 mgu-repo.json）(4)

- [enjoyposterstore-gif/flap-cleaner](https://github.com/enjoyposterstore-gif/flap-cleaner) ★1 · BMW iDrive 7 (MGU Store) app: clears radiator flap faults 13822A and 138204
- [MrNasser9/mgu-helper-2](https://github.com/MrNasser9/mgu-helper-2) ★0 · MGU Helper Release 2: root SSH and MGU Store for BMW iDrive 7/8, one data folder in Documents
- [ShamilovM/BMW-MGU-Apps](https://github.com/ShamilovM/BMW-MGU-Apps) ★0 · Custom applications for BMW MGU ID7 / iDrive 7
- [skalitov-bit/logo-lab](https://github.com/skalitov-bit/logo-lab) ★0 · Logo Lab for BMW iDrive 7 · 70 instrument cluster logos, adjustable positions and automatic slot selection. Available through MGU Store.
