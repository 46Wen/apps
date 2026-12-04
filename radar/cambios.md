# 2026-12-04 15:11 UTC

## 新的商店源 (4)

- [1031527554/id7HC](https://github.com/1031527554/id7HC) ★0 · 2 个组件 · BETA test build: HiCar car-side for BMW iDrive 7 (MGU). Not yet validated on a car; see docs/on-car-runbook.md
- [marilykinson-glitch/mgu-tailscale-qr](https://github.com/marilykinson-glitch/mgu-tailscale-qr) ★0 · 2 个组件 · Kích hoạt và hiển thị mã QR đăng nhập Tailscale trực tiếp trên màn hình gốc BMW MGU (iDrive 7 & iDrive 8) - MGU Store
- [SCOCRORO/scoc-store](https://github.com/SCOCRORO/scoc-store) ★0 · 1 个组件 · SCOC Store: a GPL-3.0 fork of mgu-store for BMW iDrive 7/8 that installs only signed, checked apps
- [usbkrapal/mgu-lampa](https://github.com/usbkrapal/mgu-lampa) ★0 · 1 个组件 · Lampa (lampa.mx) for BMW iDrive 7 MGU Store — experimental

## 新的 App (5)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **hicar7_app** `hicar7_app` |  | [1031527554/id7HC](https://github.com/1031527554/id7HC) |  |
| **Exhaust & Start/Stop** `exhaust_flap` | 1.4.0 | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) | Open or close the exhaust flap and control automatic start/stop on supported DME8FF and dme9ff engines. By Evan. |
| **Tailscale QR** `tailscale_qr` |  | [marilykinson-glitch/mgu-tailscale-qr](https://github.com/marilykinson-glitch/mgu-tailscale-qr) | Kích hoạt và hiển thị mã QR đăng nhập Tailscale trực tiếp trên màn hình gốc BMW (iDrive 7 & iDrive 8) không cần GPU renderer; tự gỡ kẹt trạng thái NoState/Starting/NeedsLogin qua LocalAPI + IPN Bus. |
| **robertn_store** `robertn_store` |  | [SCOCRORO/scoc-store](https://github.com/SCOCRORO/scoc-store) |  |
| **Lampa** `lampa` | 0.1.0 | [usbkrapal/mgu-lampa](https://github.com/usbkrapal/mgu-lampa) | Экспериментальная версия. Lampa (lampa.mx) на центральном экране iDrive: каталог, встроенный плеер со звуком, управление контроллером и сенсором, настройка Wi-Fi. Контент не входит в приложение: источ |

## 新的后台组件 (3)

- **HiCar receiver** `hicar7-recv` 0.1.0 · [1031527554/id7HC](https://github.com/1031527554/id7HC) · Receives HiCar from a Huawei phone: protocol, media and input for iDrive 7 head units
- **Хранилище видеорегистратора** `easy-bimmer-driverecorder-storage` 0.1.0 · [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) · Закрытый буфер в оперативной памяти и кольцевой архив видеорегистратора на USB или во внутренней памяти.
- **Tailscale QR Fix (Root & DNS)** `tailscale-qr-fix` 1.0.0 · [marilykinson-glitch/mgu-tailscale-qr](https://github.com/marilykinson-glitch/mgu-tailscale-qr) · Công cụ quyền root (tuỳ chọn, không cần khởi động lại màn): nạp DNS dự phòng cho Tailscale, khởi động lại iteriodev-tailscale, mở quyền socket và mồi sẵn link QR đăng nhập.

## 更新 (78)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Ambient config `ambient_config` | 2.7.14 → **2.8.12** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Brake Test `brake_test` | 1.5.24 → **1.5.36** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| M Vitals `car_vitals` | 2.27.11 → **2.28.8** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Doom `doom` | 1.7.25 → **1.7.35** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Drag Timer `draggy` | 2.6.3 → **2.7.15** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Fault Scanner `dtc_scanner` | 2.9.11 → **2.15.10** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Virtual Dyno `dyno` | 1.6.6 → **1.6.17** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| eDrive `edrive` | 2.11.3 → **2.11.21** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| G-Force `gforce` | 1.6.25 → **1.7.10** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Engine Config `live_adjustments` | 0.9.12 → **0.9.26** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Live Data `live_data` | 1.0.21 → **1.2.13** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Controller gate `mgu-inputgate` | 1.2.1 → **1.2.2** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Redline `redline` | 2.0.48 → **2.1.12** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Service `service` | 1.6.7 → **1.7.9** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Warm-Up `warmup` | 1.9.3 → **1.12.13** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| Transmission Config `zf8hp` | 1.5.11 → **1.5.21** | [1031527554/idrive7-apps-zh](https://github.com/1031527554/idrive7-apps-zh) |
| ACR Performance `acrja_performance` | 0.13.31 → **0.13.33** | [acrgroupja/Idrive7-rel](https://github.com/acrgroupja/Idrive7-rel) |
| Base Player `base_player` | 0.4.11 → **0.4.12** | [alex-base-pr/base-player](https://github.com/alex-base-pr/base-player) |
| xDrive Off `xdrive_off` | 0.3.1 → **0.3.2** | [alex-base-pr/base-player](https://github.com/alex-base-pr/base-player) |
| Cabin Light `aref_ambient` | 0.3.6 → **0.3.7** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| App Manager `aref_apps` | 0.1.6 → **0.1.7** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Care `aref_carcare` | 0.2.8 → **0.2.9** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Lyrics `aref_carlyrics` | 0.23.0 → **0.24.1** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Watch `aref_carwatch` | 0.1.8 → **0.1.9** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Drive Log `aref_drivelog` | 0.3.2 → **0.3.3** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| ETA Bar `aref_eta` | 1.32.6 → **1.33.0** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Car Explorer `aref_explorer` | 0.2.9 → **0.2.10** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Fault Watch `aref_faultwatch` | 0.2.2 → **0.2.3** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| HUD `aref_hud` | 0.5.4 → **0.5.5** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Misfire Watch `aref_misfire` | 0.1.1 → **0.1.2** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Start Climate `aref_startclimate` | 0.6.1 → **0.6.2** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Tire Setup `aref_tires` | 0.2.6 → **0.2.7** | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) |
| Engine Config `live_adjustments` | 0.9.23 → **0.9.24** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Live Data `live_data` | 1.2.11 → **1.2.12** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Redline `redline` | 2.1.10 → **2.1.11** | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) |
| Cluster+ `cluster_metrics` | 0.9.3 → **0.9.4** | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus) |
| Ambient config `ambient_config` | 2.8.7 → **2.8.10** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Brake Test `brake_test` | 1.5.32 → **1.5.34** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| M Vitals `car_vitals` | 2.28.5 → **2.28.6** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Doom `doom` | 1.7.31 → **1.7.33** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Drag Timer `draggy` | 2.7.10 → **2.7.13** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Fault Scanner `dtc_scanner` | 2.15.6 → **2.15.8** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Virtual Dyno `dyno` | 1.6.13 → **1.6.15** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| eDrive `edrive` | 2.11.16 → **2.11.19** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| G-Force `gforce` | 1.7.6 → **1.7.8** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Engine Config `live_adjustments` | 0.9.21 → **0.9.24** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Live Data `live_data` | 1.2.9 → **1.2.11** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Controller gate `mgu-inputgate` | 1.2.1 → **1.2.2** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Redline `redline` | 2.1.9 → **2.1.10** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Service `service` | 1.7.6 → **1.7.7** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Warm-Up `warmup` | 1.12.10 → **1.12.11** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Transmission Config `zf8hp` | 1.5.17 → **1.5.19** | [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) |
| Driving Assistant `driving_assistant` | 0.3.7 → **0.3.9** | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) |
| M Drive `andrei_mdrive` | 0.4.0 → **0.5.0** | [grabandrey/m-drive-control](https://github.com/grabandrey/m-drive-control) |
| 허드레드라인 (한국어) `cluster_redline` | 1.5.15 → **1.5.35** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD RED LINE PRO (English) `cluster_redline_en` | 1.5.15 → **1.5.35** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Cluster Redline 앞차 도우미 `redline-lead` | 0.13.10 → **0.13.13** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Custom Cluster `custom_cluster` | 0.1.85 → **0.1.93** | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) |
| Trợ thủ Camera & VietMap `bimmer-drive` | 1.3.7 → **1.3.12** | [marilykinson-glitch/bimmer-drive](https://github.com/marilykinson-glitch/bimmer-drive) |
| Camera & VietMap `bimmer_drive` | 1.3.7 → **1.3.12** | [marilykinson-glitch/bimmer-drive](https://github.com/marilykinson-glitch/bimmer-drive) |
| Custom Cluster `custom_cluster` | 0.8.0 → **0.8.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Eco Coach `eco_coach` | 0.1.0 → **0.2.0** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| YouTube service `jap-ridetube-d` | 0.3.9 → **0.5.12** | [Oussemf/idrive-apps](https://github.com/Oussemf/idrive-apps) |
| YouTube `oussem_youtube` | 0.3.9 → **0.7.1** | [Oussemf/idrive-apps](https://github.com/Oussemf/idrive-apps) |
| Paget96 Garage renderer `p96-renderd` | 0.2.4 → **0.3.3** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Datalog `p96_datalog` | 1.3.24 → **1.3.54** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Electric `p96_electric` | 0.1.5 → **0.1.35** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Exhaust `p96_exhaust` | 1.2.23 → **1.2.53** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Health `p96_health` | 1.3.25 → **1.3.55** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| HUD `p96_hud` | 0.1.9 → **0.1.38** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Lights `p96_lights` | 0.6.27 → **0.6.60** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Standby `p96_standby` | 1.1.34 → **1.1.63** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Blitzer `blitzer` | 0.4.0 → **0.6.1** | [vucko-adv/apps](https://github.com/vucko-adv/apps) |
| Lane Change Alert `lane_change_alert` | 0.1.44 → **0.1.64** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Cockpit+ 全屏地图配套 `cockpit-fullview` | 1.0.0 → **1.1.0** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 加速计时 `draggy` | 2.7.12 → **2.7.13** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| Cockpit+ 驾驶舱增强 `id7_cockpit_plus` | 0.9.22 → **0.9.23** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |
| 格鲁吉亚限速提示 `speed_limit` | 1.0.12 → **1.0.13** | [zhanyce/mgu-apps-zh](https://github.com/zhanyce/mgu-apps-zh) |

## 被移除 (7)

- iteriodev-comfort `iteriodev-comfort` · ALMSTRA/mgu-assistant-2
- iteriodev-drplay `iteriodev-drplay` · ALMSTRA/mgu-assistant-2
- iteriodev-overlays `iteriodev-overlays` · ALMSTRA/mgu-assistant-2
- iteriodev-screencast `iteriodev-screencast` · ALMSTRA/mgu-assistant-2
- iteriodev-tailscale `iteriodev-tailscale` · ALMSTRA/mgu-assistant-2
- GPU renderer `idrive7-renderd` · waliworld/Bimmhacks
- Controller gate `mgu-inputgate` · waliworld/Bimmhacks

## 可能相关的新仓库（还没有 mgu-repo.json）(1)

- [mygse/dds-owldrive-mg1](https://github.com/mygse/dds-owldrive-mg1) ★0 · DDS OwlDrive apps for iDrive 6 with MG1/MD1
