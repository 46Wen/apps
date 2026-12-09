# 2026-12-09 21:33 UTC

## 新的商店源 (5)

- [clucraft/ps1-idrive](https://github.com/clucraft/ps1-idrive) ★0 · 2 个组件 · PlayStation games on a BMW iDrive 7 head unit (MGU): an app and a game loader for the MGU Store, with the PCSX-ReARMed emulator
- [EMUHUME/BMW-iD7-CarPlay-Cards-Pro](https://github.com/EMUHUME/BMW-iD7-CarPlay-Cards-Pro) ★11 · 1 个组件 · BMW iDrive 7 CarPlay 仪表车道级引导 & 昼夜磨砂导航卡增强版（高德/百度全兼容）\| Lane Guidance & Adaptive Frosted Cards
- [openringlabs/m-apps](https://github.com/openringlabs/m-apps) ★0 · 2 个组件 · Custom GPU-rendered BMW iDrive 7 MGU apps installable via MGU Store.
- [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) ★1 · 4 个组件 · Weather app for ID7 BMW - Works with MGU-Store
- [RVO-Engineering/Active-Cooling](https://github.com/RVO-Engineering/Active-Cooling) ★0 · 1 个组件 · Active Cooling simulator for BMW iDrive 7 and MGU Store

## 新的 App (9)

| App | 版本 | 来源 | 说明 |
|---|---|---|---|
| **PS1** `clucraft_ps1` | 0.1.0 | [clucraft/ps1-idrive](https://github.com/clucraft/ps1-idrive) | PlayStation games on the iDrive (the PCSX-ReARMed emulator, which the PS1 game loader runs: install both). Comes with one small test program, Pad Test. Your own games - a .zip of one, a .chd or .pbp,  |
| **Cluster Themes** `cluster_themes` | 0.20.0 | [giuseppesalatino-boop/mgu-apps](https://github.com/giuseppesalatino-boop/mgu-apps) | Redraws the whole instrument cluster in the Rosso theme (big central rev counter, Waze map and info wings, BC button pages), with calibration themes; read-only. Needs the Store's cluster-render |
| **Center Gear Overlay** `gear_overlay` | 1.0.0 | [openringlabs/m-apps](https://github.com/openringlabs/m-apps) | Draws a standalone transparent gear badge in the center of the standard iDrive 7 instrument cluster via cluster-render (without replacing BMW gauges) |
| **M Suits** `m_suits` | 1.0.2 | [openringlabs/m-apps](https://github.com/openringlabs/m-apps) | Sport vitals (RPM, gear 1-8, configurable hp/Nm), switchable 5-minute scaled trace + 3-day CSV export, 0-60/100/120/140 km/h records, and UDS diagnostics with 12V & ethanol |
| **Coding** `fa_coding` | 1.0.0 | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) | Read-only: every control unit the head unit reaches, its software versions (SVK, CAFD) and its coding blocks, saved as dated backups and compared between backups. Writes nothing to the car (UDS read 0 |
| **Confort** `fa_comfort` | 1.0.0 | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) | The front seats from iDrive: large hold-to-move buttons for every seat motor, three memories per seat, seat heating 0-3, and automatic seat heating when it is cold outside. Driver and passenger on the |
| **Știri** `fa_news` | 1.0.0 | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) | The latest headlines from Romanian and international news sites (RSS): Romania, Auto & Tech, World, Sport, each source on or off; the feed's summary and a QR code to read the story on your phone; a ho |
| **Vremea** `fa_weather` | 1.0.0 | [profrank0/idrive7-toolbox](https://github.com/profrank0/idrive7-toolbox) | The weather where the car is: now, the next 24 hours and 7 days, and a home-screen widget. Position from the car's GPS (or a city of your choice), forecast from Open-Meteo over the MGU Store's interne |
| **Active Cooling** `rvo_active_cooling` | 0.1.3 | [RVO-Engineering/Active-Cooling](https://github.com/RVO-Engineering/Active-Cooling) | Stilstaande openingstest voor beide grillekleppen op de G21 M340i. |

## 新的后台组件 (2)

- **PS1 game loader** `clucraft-ps1-loader` 0.1.0 · [clucraft/ps1-idrive](https://github.com/clucraft/ps1-idrive) · For the app PS1: keeps your own PlayStation games, and runs the emulator (PCSX-ReARMed) natively on the head unit while a game is played - the app shows its picture. Send games from a phone, as a .zip
- **CarPlay Cards Pro** `carplay-cards-pro` 1.2.0 · [EMUHUME/BMW-iD7-CarPlay-Cards-Pro](https://github.com/EMUHUME/BMW-iD7-CarPlay-Cards-Pro) · BMW iDrive 7 CarPlay cluster lane guidance, adaptive frosted navigation cards & fullscreen sport speed overlay (Amap + Baidu Maps, Author: Benn)

## 更新 (30)

| App | 旧 → 新 | 来源 |
|---|---|---|
| Cluster Light Keeper background check `mgu-cluster-light-keeper` | 0.1.1 → **0.1.2** | [alexp50/bmw-apps](https://github.com/alexp50/bmw-apps) |
| myAirPlay `aurelm_myairplay` | 1.0.2 → **1.0.3** | [aurelmarius/bmw-apps](https://github.com/aurelmarius/bmw-apps) |
| TVH Player `aurelm_tvhplayer` | 1.0.6 → **1.0.7** | [aurelmarius/bmw-apps](https://github.com/aurelmarius/bmw-apps) |
| Emby `aurelm_emby` | 0.3.17 → **0.3.18** | [aurelmarius/bmw-test-apps](https://github.com/aurelmarius/bmw-test-apps) |
| Music Assistant `aurelm_music` | 0.1.21 → **0.1.22** | [aurelmarius/bmw-test-apps](https://github.com/aurelmarius/bmw-test-apps) |
| SNES `clucraft_snes` | 0.2.0 → **0.3.0** | [clucraft/snes-idrive](https://github.com/clucraft/snes-idrive) |
| 허드레드라인 (한국어) `cluster_redline` | 1.5.93 → **1.5.100** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| HUD Redline (English) `cluster_redline_en` | 1.5.93 → **1.5.100** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Cluster Redline 앞차 도우미 `redline-lead` | 0.14.6 → **0.14.9** | [jaimeen77-cmyk/apps](https://github.com/jaimeen77-cmyk/apps) |
| Track Day Mode `m240_track_day` | 0.6.1 → **0.7.0** | [juaneteavilan-spec/track-day-mode](https://github.com/juaneteavilan-spec/track-day-mode) |
| Track Dash `mdev_trackdash` | 1.0.7 → **1.0.10** | [mfreitas84/id8_motorsportDash](https://github.com/mfreitas84/id8_motorsportDash) |
| GameStation Retro Cores `mgu-gamestation-retro` | 0.3.0 → **0.4.0** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| MGU GameStation `mgu_gamestation` | 0.8.1 → **0.9.1** | [NamelsMissing/mgu-apps](https://github.com/NamelsMissing/mgu-apps) |
| Datalog `p96_datalog` | 1.3.96 → **1.3.104** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Electric `p96_electric` | 0.1.65 → **0.1.68** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Exhaust `p96_exhaust` | 1.2.89 → **1.2.96** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Health `p96_health` | 1.3.98 → **1.4.5** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| HUD `p96_hud` | 0.1.72 → **0.1.77** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Lights `p96_lights` | 0.6.92 → **0.6.99** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Road Conditions `p96_roadconditions` | 1.0.20 → **1.0.23** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Standby `p96_standby` | 1.1.97 → **1.1.102** | [Paget96/Paget96-Garage](https://github.com/Paget96/Paget96-Garage) |
| Car Logs helper `adam-carlogs-d` | 0.1.0 → **0.2.0** | [pinguinooo/idrive7-apps](https://github.com/pinguinooo/idrive7-apps) |
| Car Logs `adam_carlogs` | 0.1.0 → **0.2.0** | [pinguinooo/idrive7-apps](https://github.com/pinguinooo/idrive7-apps) |
| QLD Motorsport `qm_motorsport` | 1.0.5 → **1.0.8** | [schnimo/qm-apps](https://github.com/schnimo/qm-apps) |
| Cluster+ `cluster_metrics` | 0.9.4 → **0.9.14** | [shakhid/idrive7-ru](https://github.com/shakhid/idrive7-ru) |
| Ambient `szs_ambient` | 0.2.0 → **0.3.3** | [SzymonStach19/ambient-modes](https://github.com/SzymonStach19/ambient-modes) |
| Eco Quest `szs_ecoquest` | 0.2.0 → **0.2.1** | [SzymonStach19/eco-quest](https://github.com/SzymonStach19/eco-quest) |
| Afterglow `afterglow` | 0.6.6 → **0.7.3** | [T3RRORTOAST/afterglow](https://github.com/T3RRORTOAST/afterglow) |
| Lane camera sidecar `lane-camera-sidecar` | 0.1.54 → **0.1.69** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |
| Lane Change Alert `lane_change_alert` | 0.1.91 → **0.1.97** | [yikimst/x5-apps](https://github.com/yikimst/x5-apps) |

## 被移除 (2)

- Driving Assistant `driving_assistant` · giuseppesalatino-boop/mgu-apps
- Signal Finder Test `signal_finder` · shakhid/idrive7-ru

## 可能相关的新仓库（还没有 mgu-repo.json）(1)

- [youuseph/jzf-tube](https://github.com/youuseph/jzf-tube) ★0 · JZF Tube – fork RideTube (YouTube na BMW iDrive 7) dla MGU Store, GPL-3.0
