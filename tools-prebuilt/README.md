# tools-prebuilt/

Componentes nativos tal como los publican sus autores, desempaquetados como carpetas de herramienta del
MGU Store: `component.json` en la raíz y, al lado, `files/`, `units/` y `dropins/`. El `from` de cada
entrada de `component.json` dice dónde está su archivo; el Store calcula los sha256 al empaquetar.

| Carpeta | Versión | De dónde | Fuente | Licencia |
|---|---|---|---|---|
| `cluster-render/` | 0.8.19 (46Wen: 0.8.1901, `panel_linger_ms` 300) | release `cluster-render@0.8.19` de robertnisipeanu/idrive-apps | `vendor/robertnisipeanu/native/cluster-render` | GPL-3.0 (cliente MPL-2.0) |
| `waze-on-cluster/` | 0.14.25 (46Wen: 0.14.2503, sin el journal keeper, 20 fps) | release `waze-on-cluster@0.14.25` de robertnisipeanu/idrive-apps | `vendor/robertnisipeanu/native/waze-on-cluster` | GPL-3.0 |
| `idrive7-renderd/` | 2.1.19 | `kit/renderd/prebuilt` de cauliflowermossgrape/idrive7-apps | `vendor/idrive7-apps/native/renderd` | MIT |
| `lfb-enginesound/` | 1.2.3 | `tool/lfb-enginesound` de loenne007/idrive-enginesound (sintetizadores en C, x86-64) | `vendor/enginesound` → `synth/` del origen | MIT |
| `wazecard/` | 1.0.0 (46Wen: 1.0.1, ~1 grab/s sin guía, Nice 15, 40% CPU) | `tools/_released/wazecard` de bmwstore/mgu-app-store- (h4m4d) | el mismo JS | MIT |
| `app-names/` | 1.0.0 | propia (46Wen): los nombres de las apps del Store para App Manager | el mismo JS | MIT |
| `mgu-inputgate/` | 1.2.1 | `kit/renderd/inputgate/tool` de cauliflowermossgrape/idrive7-apps | `vendor/idrive7-apps/native/renderd/inputgate` | MIT |
| `jap-ridetube-d/` | 0.5.9 (46Wen: 0.5.901, on demand) | release `catalog` de JustAnotherPU/ridetube | `vendor/ridetube/native/jap-ridetube-d`, `ytdec` | GPL-3.0 |
| `mgu-render-id7-touch/` | 1.4.0 | release `catalog` de JustAnotherPU/ridetube | `vendor/ridetube/native/mgu-render-id7-touch` | GPL-3.0 |

Cada artefacto se comprobó contra el sha256 del `catalog.json` de su autor antes de desempaquetarlo.

`jap-node22` (Node.js 22, que necesita `jap-ridetube-d`) no está: su binario pesa 137 MB y GitHub no
admite archivos de más de 100 MB. Se instala desde el origen `JustAnotherPU/mgu-apps` (Releases).
