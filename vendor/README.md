# vendor/

Apps traídas de otros repositorios, cada una con el kit de su propio origen, para que el Store las
compile en el coche exactamente como en el original. Los créditos y las licencias son de sus autores.

| Carpeta | Origen | Commit | Licencia | Apps |
|---|---|---|---|---|
| `idrive7-apps/` | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) | `1212559` | MIT | redline 2.1.5, draggy 2.7.8, dyno 1.6.13 (aquí 2.1.502, 2.7.802, 1.6.11) |
| `justanotherpu/` | [JustAnotherPU/mgu-apps](https://github.com/JustAnotherPU/mgu-apps) | `4cf52ef` | MIT | jap_sysmon 1.0.6 |
| `ridetube/` | [JustAnotherPU/ridetube](https://github.com/JustAnotherPU/ridetube) | `3aa3667` | GPL-3.0 | jap_ridetube 0.7.0 (aquí 0.7.2) |
| `robertnisipeanu/` | [robertnisipeanu/idrive-apps](https://github.com/robertnisipeanu/idrive-apps) | `53923db` | GPL-3.0 (cliente de cluster-render: MPL-2.0) | robertn_waze_cluster 0.7.0 |
| `arefahmad/` | [arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps) | `9b3646c` | MIT | aref_ambient (Cabin Light) 0.3.7, aref_apps (App Manager) 0.1.7, aref_explorer (Car Explorer) 0.2.10 |
| `zakh294/` | [Zakh294/bmw-sugar-apps](https://github.com/Zakh294/bmw-sugar-apps) | `99b89b1` | MIT | speedcam_ua (SpeedCam) 0.6.1 (46Wen: 0.6.101, radares de España de la DGT y OpenStreetMap cada día, `data/speedcam/`) |
| `enginesound/` | [Rbt1411/id7](https://github.com/Rbt1411/id7) `enginesound/` (Engine Sound de loenne007) | `04e01de` | MIT | lfb_enginesound (Engine Sound) 1.3.0 (46Wen: 1.3.2, seis cilindros, 650 Nm, tick en reposo) |
| `eroobeeroo/` | [eroobeeroo/idrive7-cluster-info](https://github.com/eroobeeroo/idrive7-cluster-info) | `f394227` | PolyForm Noncommercial 1.0.0 (+ MIT parts) | solo el kit; `apps/m_cluster` es **M Cluster 0.4.0** de 46Wen, hecho del layout M y el motor de Cluster Layouts 0.31.1 (no se sincroniza) |
| `kokaonee/` | [kokaonee/MGU-Apps](https://github.com/kokaonee/MGU-Apps) | `25e27fd` | MIT | file_explorer (File Explorer) 0.1.0, solo lectura |
| `woody/` | [WoodyCode23/woody-apps](https://github.com/WoodyCode23/woody-apps) | `eb70bc1` | GPL-3.0 | woodr_diag (Diagnostics) 0.2.2, solo lectura |
| `afterglow/` | [T3RRORTOAST/afterglow](https://github.com/T3RRORTOAST/afterglow) | `3e1acbe` | MIT | afterglow 0.9.5 |
| `luxo/` | [patryklars6/BMW-Motor-Sound-MGU-App](https://github.com/patryklars6/BMW-Motor-Sound-MGU-App) | `1b4966f` | GPL-3.0 (grabaciones CC0, CC BY 3.0 y 4.0: `ATTRIBUTION.md` de la app) | patryklars6_motor_sound (LUXO Motor Sound) 0.5.3 (aquí 0.5.302, en inglés y por el canal de Engine Sound) y su servicio luxo-motor-audio 0.4.1 (aquí 0.4.101) |

## Qué se ha cambiado respecto al original

- **Redline** (`idrive7-apps/apps/redline`): sin la salida al HUD (el coche no tiene). `main.js` lleva
  `const HUD = false`: no se arranca la salida al HUD, ni la sonda de navegación, ni el aviso de
  llamadas, y la página *HUD looks* desaparece (quedan Tach, Shift log y Learned). En `app.json` se
  quitan las seis interfaces que solo servían al HUD (navegación, CarPlay / Android Auto, llamadas), así
  la app se suscribe a menos señales, y los ajustes del HUD quedan ocultos. `hud.js` se queda porque la
  pantalla usa sus funciones de luces de cambio. Pasa `kit/tools/test_redline_running.js` (68 comprobaciones). Desde 2.1.501 tampoco arranca con la unidad (`autostart` a
  `false`): sin HUD solo esperaba en memoria; ahora se abre como Draggy y Dyno.
- `idrive7-apps/kit/localization/diagnostic-full.*.json` (25 MB, solo los usa el Fault Scanner) no se
  han traído: el coche descarga `kit/` en cada compilación.
- `ridetube/kit/tools/.font-cache/` (una caché de 17 MB para hornear fuentes) no se ha traído.
- **Prioridad mínima en cada kit** (`<origen>/kit/runtime/priority.js`, nuestro, y dos líneas en su
  `kit/runtime/mgu.js` justo después de `new OnlineApp()`): las apps corren con nice 19 (el mínimo; M Cluster con 5 para que el cuadro no dé tirones) y E/S en clase
  *idle*, por debajo de CarPlay y del HMI. `scripts/vendor_sync.py` lo vuelve a aplicar tras cada
  actualización (`kit_low_priority`).
- **LUXO** (`luxo/`): los textos de la app en inglés en vez de alemán (`vendor/patches/luxo/en.json`, que
  `vendor_sync.py` aplica en cada actualización; un texto nuevo sin traducir se avisa y deja la versión anterior).
  El resto va sin cambios, tampoco la prioridad mínima: su kit es un zip con sha256 fijo que
  `tools/build_store.py` comprueba. Su servicio de audio no está en `tools-prebuilt/`: el Store lo toma de
  `luxo/tools/`, que se actualiza con la app. App y servicio suenan solos por el canal de Engine Sound
  (`channel-app.patch`, `channel-service.patch`; prueba: `node --test vendor/patches/luxo/test_channel.js`).
  No usarlo a la vez que Engine Sound: solo uno puede tener el canal.
- Nada más: el resto es el código de sus autores tal cual.

## Código fuente de los nativos

`idrive7-apps/native/renderd`, `ridetube/native` y `robertnisipeanu/native` son las fuentes de los
componentes de `tools-prebuilt/` (en el mismo commit), para poder estudiarlos o recompilarlos. El Store
no los usa: instala los binarios de `tools-prebuilt/`.

## Actualizar desde el original

Copia la carpeta de la app y el `kit/` del origen encima de la suya, y vuelve a aplicar los cambios de
arriba. Para Redline, busca `const HUD = false` en `main.js`.
