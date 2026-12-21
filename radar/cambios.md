# 2026-12-21 15:56 UTC

## 新的商店源 (2)

- [Avie932/big-cluster-map](https://github.com/Avie932/big-cluster-map) ★0 · 1 个组件 · mgu Store tool: the Maps on cluster map, bigger on the iDrive 7 cluster (1 Series F40). Experimental.
- [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) ★2 · 4 个组件 · iDrive 7 (BMW MGU) apps in English and Russian for MGU Store: Cockpit Plus, Turn signals on HUD, Cluster+ and more. Приложения для iDrive 7 на английском и русском языке.

## 新的 App (13)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **Car History** `car_history` | 1.1.1 | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) | What the engine unit keeps about the car's life, read only: the odometer as the cluster and the engine unit have it, engine hours and a worked-out average speed, starts, the last five days' kilometres |
| **Engine Config** `live_adjustments` | 0.9.32 | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) | Engine Config for BMW MGU ID7. Exhaust Flap: OEM, OPEN and CLOSE over the car's own diagnostic link, or following the driving mode (Sport open, Eco Pro closed); held against the DME's timeout, Close h |
| **Dash** `ida_dash` |  | [grabandrey/idrive-apps](https://github.com/grabandrey/idrive-apps) | Your own layouts for the middle of the iDrive 8 cluster: pick Dual (two needle dials with frosted temperature cards), Sport (one big rev dial) or Minimal (a large digital speed in a thin ring), or mak |
| **사각지대 카메라 (한국어)** `szs_blindspot_ko` | 0.4.1 | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) | 깜빡이를 켜고 D단으로 달리면 그쪽 측면 카메라 영상을 계기판 지도 자리에 보여 줌 · 360 카메라(위에서 보기)와 계기판 가운데 지도 필요 · 보조 기능일 뿐, 거울과 어깨 너머를 꼭 보세요 · iDrive 7 전용 · G05·G20에서 확인됨 · 측면 카메라 영상 도우미 함께 설치 · SzymonStach19/szs-blindspot 한국어판 |
| **PllanaCast for BMW (English)** `pllana_airplay` | 0.6.4 | [RspecBMW/main](https://github.com/RspecBMW/main) | PllanaCast for BMW by Leon Pllana IT-Solutions · pllana.io |
| **Auto Drive Mode** `auto_drive_mode` | 0.2.0 | [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) | Switches the drive mode by speed. - Pick the low and high speed modes, for example Hybrid and Sport Individual. - Separate speeds for switching up and down, with a delay. - Sets your mode when the car |
| **CarPlay Turn Widget** `carplay_turn` | 0.1.1 | [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) | The next turn of your CarPlay route on a home-screen widget. - Arrow, distance, street, the turn after it and the lanes. - Apple Maps and Google Maps (and BMW navigation); Waze sends no turns. - Read  |
| **Cluster+** `cluster_metrics` | 0.9.22 | [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) | Приборка и HUD в стиле Stock+ для BMW iDrive 7: расход и мощность, текущая передача, температуры салона и силовой установки, заряд ВВ батареи, шкалы гидравлического тормоза и зарядки, виджеты «Медиа / |
| **NAV Probe** `nav_probe` | 0.1.0 | [shakhid/idrive7-apps](https://github.com/shakhid/idrive7-apps) | A test program for the developer: finds out how the NAV button could always open CarPlay. Logs the controller's buttons, CarPlay's and BMW navigation's route state, and lists what the car's signal cat |
| **BMW-MGU HUD Pro (CarPlay, тест)** `bmw_mgu_hud_pro` | 0.1.2 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Явный режим CarPlay, диагностика источника, подсказки без карты на центральном экране. Демо отдельно. Не выводит на стекло. |
| **BMW-MGU Service / Drive Log** `bmw_mgu_service_log` | 0.1.0 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Личный журнал обслуживания и поездок. |
| **BMW-MGU Winter / Health** `bmw_mgu_winter_health` | 0.1.0 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Температуры, заряд АКБ, шины и отдельное демо. |
| **Pulse Диагностика** `diag_hub` | 1.3.4 | [vladimi251077/m-vitals](https://github.com/vladimi251077/m-vitals) | Диагностика в стиле BMW M, только чтение: ошибки всех блоков, датчики, АКБ 12 В, температуры, шины, ТО, перегрузки и виджет главного экрана. Без записи в автомобиль. |

## 新的后台组件 (7)

- **SpeedCAM Cluster Service** `speedcam-cluster` 0.1.2 · [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) · Independent SpeedCAM and Logo Lab routing on 0x105 and 0x103, without taking over BMW content.
- **Dash Cluster** `ida-dash-cluster` 0.2.0 · [grabandrey/idrive-apps](https://github.com/grabandrey/idrive-apps) · Your own layouts for the middle of the iDrive 8 cluster: round dials with needles and numbers, frosted cards, the gear, speed, revs and temperatures, drawn from layout files you can make yourself. Pic
- **측면 카메라 영상 도우미** `szs-sidecam` 0.2.2 · [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) · 사각지대 카메라의 백그라운드 프로그램 · 앱이 요청하는 동안 측면 카메라 영상을 받아 계기판 지도 자리에 그림 · 앱과 함께 설치 · SzymonStach19/szs-blindspot 원본 그대로 (GPL-3.0-or-later, 소스는 native/szs-sidecam/src)
- **GameStation Game Storage** `mgu-gamestation-storage` 0.1.1 · [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) · 
- **SpeedCAM Cluster Service** `speedcam-cluster` 0.1.2 · [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) · Independent SpeedCAM and Logo Lab routing on 0x105 and 0x103, without taking over BMW content.
- **Big cluster map** `big-cluster-map` 0.2.0 · [Avie932/big-cluster-map](https://github.com/Avie932/big-cluster-map) · The phone's map from Maps on cluster behind both gauges of the iDrive 7 cluster: the media widget taken off, every BMW readout in front. Made for a 1 Series F40.
- **MGU BT Bridge** `mgu-bt-bridge` 1.99.1 · [openringlabs/m-apps](https://github.com/openringlabs/m-apps) · USB Bluetooth Classic bridge for Wireless Android Auto handshake, HFP wideband call audio (mSBC), and steering-wheel/PWF integration on iDrive 7 MGU

## 更新 (80)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Cockpit Tools `cluster_light_keeper` | 0.6.16 → **0.6.18** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| Cockpit Tools background check `mgu-cluster-light-keeper` | 0.6.16 → **0.6.18** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| ANIMOTION `custom_allinone` | 1.9.105 → **1.9.112** | [animotion-app/ANIMOTION](https://github.com/animotion-app/ANIMOTION) |
| Cabin Light `aref_ambient` | 0.4.7 → **0.4.16** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Lyrics `aref_carlyrics` | 0.25.28 → **0.25.41** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| ETA Bar `aref_eta` | 1.39.35 → **1.39.44** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Hub `aref_hub` | 0.1.46 → **0.1.56** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Ambient config `ambient_config` | 2.8.24 → **2.8.25** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Engine Config `live_adjustments` | 0.9.27 → **0.9.28** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.35 → **2.2.2** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| E85 Blend `e85` | 1.3.1 → **1.4.1** | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) |
| Warm-Up `warmup` | 1.13.1 → **1.14.2** | [Dante1243/dante-idrive-apps](https://github.com/Dante1243/dante-idrive-apps) |
| Ambient config `ambient_config` | 2.8.16 → **2.8.24** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Car Lyrics `aref_carlyrics` | 0.25.16 → **0.25.28** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| ETA Bar `aref_eta` | 1.39.17 → **1.39.35** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| SpeedCAM `aurelm_speed_camera_warning` | 0.9.118 → **0.9.141** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| BMW Camera Voice Service `bmwcaminfo-voice` | 0.1.56 → **0.1.62** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| M Vitals `car_vitals` | 2.28.8 → **2.28.16** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Cluster Info `cluster_info` | 1.8.3 → **1.9.1** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Cluster+ `cluster_metrics` | 0.9.20 → **0.9.22** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Virtual Dyno `dyno` | 1.6.15 → **1.7.0** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| GIF Home `gif_home` | 0.4.0 → **0.4.1** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| GPU renderer `idrive7-renderd` | 2.1.19 → **2.1.20** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Comfort `iteriodev-comfort` | 0.6.13 → **0.6.14** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Live Data `live_data` | 1.2.19 → **1.2.20** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Controller gate `mgu-inputgate` | 1.2.2 → **1.3.0** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Redline `redline` | 2.1.24 → **2.1.35** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Service `service` | 1.7.9 → **1.7.11** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Dyno Mode `iteriodev_dynomode` | 1.2.2 → **1.3.0** | [IterioDev/car-apps](https://github.com/IterioDev/car-apps) |
| 허드레드라인 (한국어) `cluster_redline` | 1.6.29 → **1.6.41** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.6.29 → **1.6.41** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Cluster Redline 앞차 도우미 `redline-lead` | 0.14.22 → **0.14.26** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Custom HUD `custom_hud` | 0.1.82 → **0.1.83** | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) |
| Heating Comfort `g21_wheelheat` | 0.6.3 → **0.6.5** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Game Station `mgu_gamestation` | 0.18.0 → **0.19.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| MGU Video Hub `mgu_video_hub` | 0.4.9 → **0.5.0** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Ambient config `ambient_config` | 2.8.24 → **2.8.25** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Engine Config `live_adjustments` | 0.9.27 → **0.9.28** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Redline `redline` | 2.1.35 → **2.2.2** | [Sskra/BMW-Store-CN](https://github.com/Sskra/BMW-Store-CN) |
| Eco Quest `szs_ecoquest` | 0.5.1 → **0.5.2** | [SzymonStach19/eco-quest](https://github.com/SzymonStach19/eco-quest) |
| Подсветка салона `ambient_config` | 2.8.13 → **2.8.24** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| SpeedCAM — дорожные камеры `aurelm_speed_camera_warning` | 0.9.105 → **0.9.142** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| BMW Camera Voice Service `bmwcaminfo-voice` | 0.1.52 → **0.1.63** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| M Vitals `car_vitals` | 2.28.7 → **2.28.16** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Cluster renderer `cluster-render` | 0.9.4 → **0.10.0** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Cluster Centre `cluster_centre` | 0.12.1 → **0.12.2** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Драг-таймер `draggy` | 2.7.14 → **2.7.15** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Сканер ошибок `dtc_scanner` | 2.15.9 → **2.15.10** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Диностенд `dyno` | 1.6.15 → **1.7.0** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| eDrive `edrive` | 2.11.23 → **2.11.24** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| GPU renderer `idrive7-renderd` | 2.1.19 → **2.1.20** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Настройка двигателя `live_adjustments` | 0.9.25 → **0.9.28** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Живые данные `live_data` | 1.2.16 → **1.2.20** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Controller gate `mgu-inputgate` | 1.2.2 → **1.3.0** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Обороты `redline` | 2.1.16 → **2.2.1** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Обслуживание `service` | 1.7.8 → **1.7.11** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Прогрев `warmup` | 1.12.12 → **1.12.13** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Maps on cluster `waze-on-cluster` | 0.15.2 → **0.18.6** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Настройка АКПП `zf8hp` | 1.5.20 → **1.5.21** | [angel-detailing/idrive7-ru](https://github.com/angel-detailing/idrive7-ru) |
| Cockpit+ FullView Companion `cockpit-fullview` | 1.2.16 → **1.2.18** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Cockpit+ `id7_cockpit_plus` | 0.9.50 → **0.9.52** | [Hyperionism/idrive7-cockpit-plus-test](https://github.com/Hyperionism/idrive7-cockpit-plus-test) |
| Cluster Tiles `cluster_tiles` | 0.3.4 → **0.3.5** | [logixa/idrive7cluster](https://github.com/logixa/idrive7cluster) |
| Cluster renderer `cluster-render` | 0.9.15 → **0.10.1** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| Confort `fa_comfort` | 1.0.1 → **1.0.2** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| Stiri `fa_news` | 1.2.0 → **1.3.2** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| Waze on cluster `waze-on-cluster` | 0.16.13 → **0.18.5** | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) |
| DPF/OPF Monitor `idrive7_dpf_app` | 0.2.5 → **0.2.7** | [sas46/idrive7_dpf_app](https://github.com/sas46/idrive7_dpf_app) |
| QLD Motorsport `qm_motorsport` | 1.1.12 → **1.1.19** | [schnimo/qm-apps](https://github.com/schnimo/qm-apps) |
| Flex Fuel `swc_flex` | 0.15.2 → **0.15.3** | [StepwiseCord804/Idrive_7_new_apps](https://github.com/StepwiseCord804/Idrive_7_new_apps) |
| Automations service `automations` | 0.4.1 → **0.4.7** | [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) |
| Automations: roller hook `automations-roller-hook` | 0.1.0 → **0.2.0** | [TheFrixFix/thefrixfix-car-apps-dev](https://github.com/TheFrixFix/thefrixfix-car-apps-dev) |
| Cockpit+ FullView Companion `cockpit-fullview` | 1.2.1 → **1.2.2** | [xyNo1/idrive7-CarPlay-plus](https://github.com/xyNo1/idrive7-CarPlay-plus) |
| Cockpit+ `id7_cockpit_plus` | 1.0.12 → **1.0.13** | [xyNo1/idrive7-CarPlay-plus](https://github.com/xyNo1/idrive7-CarPlay-plus) |
| Lane Change Alert `lane_change_alert` | 0.1.150 → **0.1.152** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| 氛围灯设置 `ambient_config` | 2.8.22 → **2.8.24** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 车辆仪表 `car_vitals` | 2.28.15 → **2.28.16** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Cluster+ 仪表与抬头显示 `cluster_metrics` | 0.9.22 → **0.9.23** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 行车记录仪视频管理 `dashcam_sender` | 0.1.5 → **0.1.6** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 发动机配置 `live_adjustments` | 0.9.27 → **0.9.28** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Active Sound Drive组件 `mgu-sound-mix` | 0.1.0 → **0.1.1** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |

## 被移除 (1)

- Ambient config `ambient_config` · Dante1243/dante-idrive-apps

## 可能相关的新仓库（还没有 mgu-repo.json）(3)

- [TBogdanE/CIC-Hub-Ultimate](https://github.com/TBogdanE/CIC-Hub-Ultimate) ★3 · Upgrade your BMW CIC iDrive with custom apps — Live Cockpit, Performance Timer, Fault Reader, Ambient Mode & more. Easy Windows USB installer, free Compatibility Check, and one-time lifetime license.
- [vertetigr/nbt-performance-panel](https://github.com/vertetigr/nbt-performance-panel) ★0 · BMW NBT Classic (HU_NBT, iDrive 4) app for F80 M3 S55. Live data dashboard with boost, oil pressure, gearbox temperature, misfires and RPM. Offline installer, RU/EN. Функции приложения для BMW NBT — н
- [vlkorepanov/mgu-vpn](https://github.com/vlkorepanov/mgu-vpn) ★0 · MGU VPN for BMW iDrive 7 · VLESS subscriptions, server checks and a local SOCKS5 / HTTP proxy for MGU Store apps. Experimental.
