/*
 * TomWrks Sound – Sound-Profile (für synth.js Version 2)
 *
 * Gemeinsame Datei für App und Audio-Dienst (Node 8): hier für die Synthese, in der App für Namen und Auswahl. Nur ES2017-Syntax.
 *
 * Felder eines Profils:
 *   layout       Zündereignisse [Kurbelwinkel im 720°-Zyklus, Bank 0/1] in Zündfolge
 *   displacement Hubraum in Litern (Impulsgröße, Klangfülle)
 *   idleRpm / maxRpm  virtueller Drehzahlbereich; echte Leerlauf- bis Abregeldrehzahl wird darauf
 *                abgebildet. Bewusst nur leicht gestreckt: zu hohe virtuelle Drehzahl = zu hoher Ton.
 *   blowdown     Vorauslass-Fenster in Grad (Benziner ~62): bestimmt die Impulsbreite
 *   flowExp      wie stark der Impuls mit der Drehzahl lauter wird (0.4 sanft … 1 physikalisch)
 *   headerM / headerRatio / headerSpread  Krümmerlänge (m), Verhältnis Bank 2, Streuung je Zylinder (m)
 *   pipeM / pipeFb / pipeLp   Hauptrohr: Länge (m), Reflexion am offenen Ende, Dämpfung (Hz)
 *   chamberM / chamberFb      Schalldämpferkammer
 *   mufflerHz / mufflerQ      Tiefpass des Schalldämpfers (öffnet mit Last etwas, wie eine Klappe)
 *   rasp        Rauschanteil im Impuls unter Last (nur ein Hauch Textur, sonst klingt es nach Rauschen)
 *   unev        Zylinder-Ungleichheit unter Last (Halbordnungen, "Brummen")
 *   variance    Zyklus-Streuung (Leerlauf-Lebendigkeit)
 *   cabinHz / boomHz / boomDb / midDb  Innenraum: Tiefpass, Dröhn-Anhebung, Mitten
 *   drive       weiche Sättigung
 *   exhaust / bark / vib / vibHz  Innenraum-Mischung: Auspuffanteil, dessen "Bellen" (Ableitung),
 *               Körperschall (tiefpassgefilterte Zündimpulse über Motorlager und Karosserie) und dessen Grenzfrequenz
 *   turbo / whistleHz  Lader: Stärke des Pfeifens und Ablassens (0 = keiner), Pfeifton bei vollem Ladedruck in Hz
 *   backfire    Stärke der Fehlzündungen im Schub und beim Schalten (0 = keine)
 *   rattle      Scheppern: hart begrenzter Bass erzeugt Oberwellen (0 = nichts)
 *   topDb       so viel kräftiger wird der Ton (200–600 Hz) zur Höchstdrehzahl hin (Standard 3 dB)
 *   gain        Pegelabgleich zwischen den Profilen (mit kit/tools/tomwrks_calibrate.js ermittelt)
 *   orders      Ordnungsschicht (wie BMWs Active Sound Design): [[Ordnung, Pegel, Lastanteil], ...]. Ordnung 1 = Umdrehungen
 *               je Sekunde; ein Sechszylinder zündet mit Ordnung 3, die Halbordnungen (1,5 / 4,5) kommen aus den
 *               Zylindergruppen. Lastanteil 0 = gleich laut bei jeder Last, 1 = nur unter Last. Ohne Angabe: aus der
 *               Zylinderzahl abgeleitet (siehe ordersFor)
 *   asd         Anteil der Ordnungsschicht am Motorklang (0 = aus, 1 = so laut wie die Abgas-Impulse); Standard 0,35
 *   growl       Verbrennungs-Rauigkeit: Rauschen, das im Takt der Zündungen pulsiert (unter Last), 0 = aus
 *   bank        Ordner einer Aufnahme-Bank (bank.js), Standard: die Kennung des Profils
 *   Die Kennungen (id) bleiben bei Umbenennungen gleich: Sie stehen in den gespeicherten Einstellungen.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TomwrksProfiles = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Zündfolgen (Kurbelwinkel im 720°-Zyklus, Bank für die Krümmergruppe)
  var I6 = [[0, 0], [120, 1], [240, 0], [360, 1], [480, 0], [600, 1]];            // 1-5-3-6-2-4, Krümmer 1-3 / 4-6
  var I4 = [[0, 0], [180, 1], [360, 0], [540, 1]];                                // 1-3-4-2, 4-2-1-Krümmer
  var V8X = [[0, 0], [90, 1], [180, 1], [270, 0], [360, 1], [450, 0], [540, 0], [630, 1]]; // Cross-Plane 1-8-4-3-6-5-7-2
  var V10 = [[0, 0], [72, 1], [144, 0], [216, 1], [288, 0], [360, 1], [432, 0], [504, 1], [576, 0], [648, 1]];

  var I5 = [[0, 0], [144, 1], [288, 0], [432, 1], [576, 0]];                    // 1-2-4-5-3, 144° Abstand
  var F6 = [[0, 0], [120, 1], [240, 0], [360, 1], [480, 0], [600, 1]];            // Boxer 1-6-2-4-3-5, Bänke im Wechsel
  var V12 = [0, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 660].map(function (w, i) { return [w, i % 2]; }); // 1-12-5-8-3-10-6-7-2-11-4-9
  var B58 = [[0, 0], [120, 1], [240, 0], [360, 1], [480, 0], [600, 1]];           // Zündfolge 1-5-3-6-2-4; Twin-Scroll: Zylinder 1-3-2 / 5-6-4 je ein Abgasstrang
  var B4 = [[0, 0], [180, 1], [360, 1], [540, 0]];                                // Boxer 1-3-2-4, ungleiche Krümmer je Seite

  // Ordnungskarten. Grundlage: Zündordnung = Zylinderzahl / 2 (Viertakter), Vielfache davon aus der Impulsform, Halbordnungen
  // aus Zylindergruppen, Krümmern und Zylinder-Ungleichheit. Werte relativ zur Hauptordnung; der Lastanteil macht die
  // oberen und halben Ordnungen unter Last kräftiger (Teillast zurückhaltend, Volllast rau)
  // B58: Hauptordnung 3, kräftige 6., unter Last die Twin-Scroll-Halbordnungen 1,5 und 4,5 (das typische Grollen), 9. als Glanz
  var ORD_B58 = [[3, 1, 0.25], [6, 0.42, 0.7], [4.5, 0.28, 0.95], [1.5, 0.25, 0.8], [9, 0.17, 1.0], [7.5, 0.1, 1.0], [12, 0.06, 1.0]];
  // Cross-Plane-V8: Hauptordnung 4, die ungleich zündenden Bänke geben die 2. und die tiefen Halbordnungen (Blubbern)
  var ORD_V8 = [[4, 1, 0.25], [2, 0.55, 0.5], [8, 0.32, 0.9], [1, 0.25, 0.6], [6, 0.16, 1.0], [0.5, 0.16, 0.4], [3, 0.12, 0.8]];
  // Boxer-Vierer: ungleiche Krümmer -> starke 1. Ordnung (Grummeln)
  // Supra-Abstimmung (heller, "kreischender"): Hauptordnung schwächer, 6./9. Ordnung kräftig
  var ORD_SUPRA = [[3, 1, 0.3], [6, 0.8, 0.8], [9, 0.45, 1.0], [4.5, 0.25, 0.9], [12, 0.2, 1.0]];
  var ORD_B4 = [[2, 1, 0.25], [1, 0.62, 0.5], [4, 0.36, 0.9], [0.5, 0.22, 0.4], [3, 0.14, 0.9]];
  // Reihenvierer (Power Four): Zündordnung 2 führt, 4. unter Last kräftig, 1. aus Zylinderstreuung und 4-2-1-Krümmer (Grummeln),
  // 3./6. als Rauigkeit unter Volllast. Weniger 1. Ordnung als der Boxer (dessen ungleiche Krümmer sie stark machen)
  var ORD_I4 = [[2, 1, 0.25], [4, 0.5, 0.75], [1, 0.3, 0.5], [3, 0.16, 0.9], [6, 0.12, 1.0], [0.5, 0.1, 0.3]];

  var LIST = [
    {
      // EXPERIMENTAL: absurd tief (8,4 l Cross-Plane), dreht bis 9000, offene Anlage, riesiger Lader, Dauerfeuer im Schub
      id: 'xtreme', name: 'XTREME', desc: 'Experimentell: ultratief, dreht irre hoch, pfeift, Flammen',
      layout: V8X, displacement: 8.4, idleRpm: 700, maxRpm: 9000, blowdown: 70, flowExp: 0.5,
      headerM: 0.55, headerRatio: 1.12, headerSpread: 0.16,
      pipeM: 2.0, pipeLp: 3400, chamberM: 0.28, mufflerHz: 2600, mufflerQ: 0.95,
      unev: 0.5, variance: 1.2, idleRip: 1.4,
      boomHz: 48, drive: 3.2, rasp: 0.03, pipeFb: 0.3, chamberFb: 0.2, cabinHz: 3000, boomDb: 14, midDb: 2, exhaust: 1.0, bark: 1.3, vib: 1.2, vibHz: 90, topDb: 7, gain: 3.5, orders: ORD_V8, asd: 0.3, growl: 0.55,
      turbo: 1.6, whistleHz: 3400, backfire: 1.6, rattle: 1.0
    },
    {
      // Vierzylinder mit Lader (wie der B48 des G26). Tonlage bewusst etwas tiefer als die echte Drehzahl (virtuell bis
      // 5600): oben satt statt dünn – ungleiche Krümmer und Zylinder füllen den Ton unter der Zündfrequenz, mehr Hubraum,
      // Körperschall und Bass. Seit 1.6.0 mit eigener Ordnungskarte (2. führt, 4. unter Last, 1. als Grummeln) und einem
      // dezenten Lader: Pfeifen nur unter Last, Ablassen beim Gaswegnehmen. Keine Fehlzündungen (Serienmotor).
      id: 'turbo4', name: 'Power Four', desc: 'Kräftiger Vierzylinder mit Lader: satt, zischt beim Lupfen',
      layout: I4, displacement: 2.6, idleRpm: 800, maxRpm: 5600, blowdown: 64, flowExp: 0.8,
      headerM: 0.9, headerRatio: 1.5, headerSpread: 0.22,
      pipeM: 2.6, pipeLp: 2100, chamberM: 0.4, mufflerHz: 1120, mufflerQ: 0.8,
      unev: 0.55, variance: 0.65, idleRip: 0.7,
      boomHz: 80, drive: 1.6, rasp: 0.012, pipeFb: 0.26, chamberFb: 0.24, cabinHz: 1550, boomDb: 5.5, midDb: -2.5, exhaust: 0.8, bark: 0.52, vib: 0.65, vibHz: 125, topDb: 6, gain: 3.0, orders: ORD_I4, asd: 0.38, growl: 0.22,
      turbo: 0.45, whistleHz: 2900
    },
    {
      // Reihensechser: glatt und rauchig, dreht frei hoch
      id: 'supra', name: 'Supra', desc: 'Reihensechser: seidig, rauchig, dreht frei hoch',
      layout: I6, displacement: 3.0, idleRpm: 800, maxRpm: 6500, blowdown: 64, flowExp: 0.6,
      headerM: 0.68, headerRatio: 1.04, headerSpread: 0.05,
      pipeM: 2.9, pipeLp: 2500, chamberM: 0.33, mufflerHz: 1600, mufflerQ: 0.85,
      unev: 0.16, variance: 0.7,
      boomHz: 85, drive: 1.6, rasp: 0.013, pipeFb: 0.25, chamberFb: 0.18, cabinHz: 1950, boomDb: 4.5, midDb: -2, exhaust: 0.85, bark: 0.75, vib: 0.5, vibHz: 140, gain: 5.0, orders: ORD_SUPRA, asd: 0.3, growl: 0.15
    },
    {
      // BMW-Reihensechser 3.0 Turbo (B58): wie der Supra, aber rauer und mit mehr Bass – kürzere Krümmer, die beiden
      // Twin-Scroll-Stränge deutlich verschieden lang (Halbordnungen = Brummen), mehr Körperschall und Tiefton, dumpfere
      // Hochtöne durch den Turbolader, kräftiges Bellen unter Last
      id: 'b58', name: 'B58', desc: 'BMW-Reihensechser 3.0: rau, bassig, bellt unter Last',
      layout: B58, displacement: 3.0, idleRpm: 780, maxRpm: 6500, blowdown: 64, flowExp: 0.6,
      headerM: 0.6, headerRatio: 1.1, headerSpread: 0.09,
      pipeM: 3.1, pipeLp: 2200, chamberM: 0.4, mufflerHz: 1350, mufflerQ: 0.85,
      unev: 0.3, variance: 0.8,
      boomHz: 72, drive: 1.75, rasp: 0.02, pipeFb: 0.27, chamberFb: 0.22, cabinHz: 1800, boomDb: 6.5, midDb: -1.5, exhaust: 0.85, bark: 0.85, vib: 0.8, vibHz: 120, topDb: 4, gain: 5.0, orders: ORD_B58, asd: 0.55, growl: 0.32,
      turbo: 0.7, whistleHz: 2300, backfire: 0.45, rattle: 0.35
    },
    {
      // B58 ohne Schalldämpfer: offene Anlage, hart, heiser, mit Lader-Pfeifen, Fehlzündungen im Schub und beim Schalten
      // und scheppernden Bässen
      id: 'b58x', name: 'B58 Brutal', desc: 'Offene Anlage: heiser, pfeift, knallt, scheppert',
      layout: B58, displacement: 3.0, idleRpm: 800, maxRpm: 7000, blowdown: 66, flowExp: 0.7,
      headerM: 0.5, headerRatio: 1.14, headerSpread: 0.12,
      pipeM: 2.2, pipeLp: 3200, chamberM: 0.3, mufflerHz: 2400, mufflerQ: 0.9,
      unev: 0.45, variance: 1.0, idleRip: 1.2,
      boomHz: 66, drive: 2.6, rasp: 0.04, pipeFb: 0.3, chamberFb: 0.2, cabinHz: 2700, boomDb: 9, midDb: 1.5, exhaust: 1.0, bark: 1.15, vib: 1.0, vibHz: 110, topDb: 6, gain: 4.0, orders: ORD_B58, asd: 0.35, growl: 0.6,
      turbo: 1.0, whistleHz: 2600, backfire: 1.0, rattle: 0.9
    },
    {
      // Vierzylinder-Boxer: ungleich lange Krümmer je Zylinderbank = das bekannte Grummeln
      id: 'boxer', name: 'Flat Four', desc: 'Grummelnd, ungleiche Krümmer',
      layout: B4, displacement: 2.2, idleRpm: 800, maxRpm: 6200, blowdown: 62, flowExp: 0.55,
      headerM: 0.7, headerRatio: 1.35, headerSpread: 0.15,
      pipeM: 3.0, pipeLp: 2200, chamberM: 0.36, mufflerHz: 1150, mufflerQ: 0.8,
      unev: 0.36, variance: 0.9,
      boomHz: 75, drive: 1.5, rasp: 0.015, pipeFb: 0.24, chamberFb: 0.24, cabinHz: 1600, boomDb: 5.5, midDb: -2.5, exhaust: 0.75, bark: 0.5, vib: 0.6, vibHz: 120, gain: 3.0, orders: ORD_B4, asd: 0.4, growl: 0.2
    },
    {
      // Sechszylinder-Boxer: je Bank gleichmäßig (240°), beide Bänke hörbar verschieden (ungleiche Krümmer, Motor hinten =
      // kurze Anlage): kehlig und sonor, dreht heiser hoch
      id: 'boxer6', name: 'Flat Six', desc: 'Sechszylinder-Boxer: kehlig, sonor, dreht frei hoch',
      layout: F6, displacement: 3.6, idleRpm: 750, maxRpm: 6500, blowdown: 62, flowExp: 0.55,
      headerM: 0.62, headerRatio: 1.3, headerSpread: 0.13,
      pipeM: 2.3, pipeLp: 2300, chamberM: 0.34, mufflerHz: 1250, mufflerQ: 0.85,
      unev: 0.36, variance: 0.8,
      boomHz: 80, drive: 1.55, rasp: 0.014, pipeFb: 0.26, chamberFb: 0.22, cabinHz: 1700, boomDb: 5, midDb: -2.5, exhaust: 0.8, bark: 0.6, vib: 0.6, vibHz: 130, gain: 5.0, asd: 0.35, growl: 0.2
    },
    {
      // Fünfzylinder: die ungerade Zündfolge (144°) gibt das typische Trällern, rau und kehlig
      id: 'turbo5', name: 'Rally Five', desc: 'Fünfzylinder: trällernd, rau und kehlig',
      layout: I5, displacement: 2.5, idleRpm: 800, maxRpm: 6500, blowdown: 64, flowExp: 0.6,
      headerM: 0.66, headerRatio: 1.12, headerSpread: 0.14,
      pipeM: 2.8, pipeLp: 2400, chamberM: 0.34, mufflerHz: 1400, mufflerQ: 0.85,
      unev: 0.32, variance: 0.9,
      boomHz: 85, drive: 1.65, rasp: 0.015, pipeFb: 0.26, chamberFb: 0.18, cabinHz: 1850, boomDb: 5, midDb: -2, exhaust: 0.85, bark: 0.75, vib: 0.55, vibHz: 135, gain: 3.2, asd: 0.4, growl: 0.25
    },
    {
      // Cross-Plane-V8: ungleichmäßige Impulsfolge je Bank = das typische Blubbern
      id: 'v8', name: 'Muscle V8', desc: 'Tiefes Blubbern, Bariton',
      layout: V8X, displacement: 4.4, idleRpm: 650, maxRpm: 5800, blowdown: 62, flowExp: 0.5,
      headerM: 0.8, headerRatio: 1.08, headerSpread: 0.12,
      pipeM: 2.8, pipeLp: 1800, chamberM: 0.42, mufflerHz: 1100, mufflerQ: 0.8,
      unev: 0.3, variance: 1.0,
      boomHz: 70, drive: 1.6, rasp: 0.015, pipeFb: 0.25, chamberFb: 0.24, cabinHz: 1500, boomDb: 6, midDb: -3, exhaust: 0.8, bark: 0.6, vib: 0.7, vibHz: 110, gain: 5.2, orders: ORD_V8, asd: 0.4, growl: 0.2
    },
    {
      // Cross-Plane-V8 ohne Schalldämpfer: donnernd, Fehlzündungen im Schub, scheppernde Bässe
      // 1.6.0: Zylinder-Ungleichheit 0,4 -> 0,3, Ordnungsschicht 0,3 -> 0,45 – bei 5000 U/min Vollgas führte sonst die
      // 0,5. Ordnung (41 Hz, klang nach Dröhnen statt V8), jetzt die 4.; 2. und Halbordnungen (Blubbern) bleiben (tomwrks_orders.js)
      id: 'v8x', name: 'V8 Brutal', desc: 'Offene Anlage: donnernd, knallt, scheppert',
      layout: V8X, displacement: 6.2, idleRpm: 650, maxRpm: 6400, blowdown: 66, flowExp: 0.55,
      headerM: 0.65, headerRatio: 1.1, headerSpread: 0.16,
      pipeM: 2.2, pipeLp: 2600, chamberM: 0.32, mufflerHz: 2000, mufflerQ: 0.9,
      unev: 0.3, variance: 1.1,
      boomHz: 62, drive: 2.5, rasp: 0.035, pipeFb: 0.28, chamberFb: 0.2, cabinHz: 2300, boomDb: 10, midDb: -1, exhaust: 1.0, bark: 1.1, vib: 1.1, vibHz: 100, topDb: 5, gain: 4.0, orders: ORD_V8, asd: 0.45, growl: 0.5,
      backfire: 1.0, rattle: 0.9
    },
    {
      // V10 mit Bank-Unterschieden: Halbordnungen machen ihn voll statt schrill; begrenztes Drehzahlband
      id: 'v10', name: 'Track V10', desc: 'Voll und dicht, Rennsound',
      layout: V10, displacement: 5.0, idleRpm: 900, maxRpm: 6800, blowdown: 64, flowExp: 0.5,
      headerM: 0.65, headerRatio: 1.1, headerSpread: 0.1,
      pipeM: 2.6, pipeLp: 2600, chamberM: 0.34, mufflerHz: 1800, mufflerQ: 0.8,
      unev: 0.35, variance: 0.8,
      boomHz: 90, drive: 1.5, rasp: 0.012, pipeFb: 0.26, chamberFb: 0.16, cabinHz: 1900, boomDb: 4, midDb: -3, exhaust: 0.8, bark: 0.7, vib: 0.55, vibHz: 150, gain: 9.5, asd: 0.35, growl: 0.15
    },
    {
      // V12: zwei Reihensechser auf einer Kurbelwelle, gleichmäßig alle 60°. Deutliche Bank-Unterschiede geben ihm die
      // 3. Ordnung als Grundton (sonst bliebe nur ein hoher, dünner Ton); begrenztes Drehzahlband
      id: 'v12', name: 'Grand V12', desc: 'Seidig und mächtig, singt oben heraus',
      layout: V12, displacement: 6.0, idleRpm: 700, maxRpm: 6000, blowdown: 64, flowExp: 0.5,
      headerM: 0.7, headerRatio: 1.16, headerSpread: 0.1,
      pipeM: 2.8, pipeLp: 2400, chamberM: 0.36, mufflerHz: 1500, mufflerQ: 0.85,
      unev: 0.4, variance: 0.7,
      boomHz: 80, drive: 1.5, rasp: 0.01, pipeFb: 0.26, chamberFb: 0.2, cabinHz: 1750, boomDb: 5, midDb: -2.5, exhaust: 0.8, bark: 0.6, vib: 0.65, vibHz: 135, gain: 9.5, asd: 0.35, growl: 0.1
    }
  ];

  // Eigener Sound: die Einstellungen (cfg.custom) ersetzen die Werte dieses Profils (siehe synth.js, applyCustom)
  var CUSTOM_LAYOUTS = { 4: I4, 5: I5, 6: I6, 8: V8X, 10: V10, 12: V12 };
  LIST.push({
    id: 'custom', name: 'Custom', desc: 'Dein Sound: Kachel antippen und einstellen',
    layout: I6, displacement: 3.0, idleRpm: 800, maxRpm: 6500, blowdown: 66, flowExp: 0.6,
    headerM: 0.5, headerRatio: 1.14, headerSpread: 0.12,
    pipeM: 2.2, pipeLp: 3200, chamberM: 0.3, mufflerHz: 2400, mufflerQ: 0.9,
    unev: 0.45, variance: 1.0, idleRip: 1.0,
    boomHz: 66, drive: 2.0, rasp: 0.03, pipeFb: 0.3, chamberFb: 0.2, cabinHz: 2700, boomDb: 8, midDb: 1, exhaust: 1.0, bark: 1.0, vib: 1.0, vibHz: 110, topDb: 5, gain: 4.0,
    turbo: 0.5, whistleHz: 2600, backfire: 0.5, rattle: 0.5, asd: 0.35, growl: 0.25
  });

  // Künstliche Klänge (kind 'electric'): voice = { lo, hi: Grundton in Hz bei Leerlauf / Höchstdrehzahl, step: Stufen je Oktave (Tonleiter),
  //   parts: [[Verhältnis, Pegel, Welle, mit Last]], trem: [Hz unten, Hz oben, Tiefe], noise, noiseHz, swell: Anstieg in s }
  var E1 = [[0, 0], [360, 1]];
  LIST.push(
    { id: 'cinema', name: 'Cinema', desc: 'Elektro: großes Kino, Blech und Chor schwellen an', kind: 'electric', layout: E1, displacement: 3, idleRpm: 800, maxRpm: 6000, boomHz: 70, boomDb: 4, cabinHz: 1700, drive: 1.6, gain: 2.2,
      voice: { lo: 41, hi: 110, swell: 0.35, parts: [[1, 0.5, 'brass', 1], [1.004, 0.4, 'brass', 1], [1.5, 0.2, 'brass', 1.5], [2, 0.3, 'saw'], [4, 0.12, 'sin', 1], [6, 0.07, 'sin', 1.5]], trem: [1, 5, 0.15] } },
    { id: 'ship', name: 'Raumschiff', desc: 'Elektro: schwebend, singt beim Beschleunigen', kind: 'electric', layout: E1, displacement: 3, idleRpm: 800, maxRpm: 6000, boomHz: 70, boomDb: 4, cabinHz: 1700, drive: 1.6, gain: 2.2,
      voice: { lo: 65, hi: 330, swell: 0.15, parts: [[1, 0.5, 'sin'], [1.012, 0.5, 'sin'], [0.5, 0.5, 'saw'], [1.5, 0.25, 'sin', 1.5], [2.01, 0.15, 'sin', 2]], trem: [3, 11, 0.35] } },
    { id: 'jet', name: 'Düsenjet', desc: 'Rauscht und heult wie eine Turbine', kind: 'electric', layout: E1, displacement: 3, idleRpm: 800, maxRpm: 6000, boomHz: 70, boomDb: 4, cabinHz: 1700, drive: 1.6, gain: 2.2,
      voice: { lo: 90, hi: 420, swell: 0.4, parts: [[1, 0.3, 'sin'], [2.03, 0.15, 'sin', 1], [0.25, 0.4, 'saw']], noise: 0.9, noiseHz: 600 } },
    { id: 'arcade', name: '8-Bit', desc: 'Spielhalle: die Drehzahl als Tonleiter', kind: 'electric', layout: E1, displacement: 3, idleRpm: 800, maxRpm: 6000, boomHz: 70, boomDb: 4, cabinHz: 1700, drive: 1.6, gain: 2.2,
      voice: { lo: 65, hi: 392, step: 12, parts: [[1, 0.6, 'sq'], [0.5, 0.35, 'sq'], [2, 0.15, 'sq', 1]], trem: [8, 16, 0.4] } },
    { id: 'orgel', name: 'Orgel', desc: 'Kirchenorgel mit vollem Werk', kind: 'electric', layout: E1, displacement: 3, idleRpm: 800, maxRpm: 6000, boomHz: 70, boomDb: 4, cabinHz: 1700, drive: 1.6, gain: 2.2,
      voice: { lo: 55, hi: 220, step: 12, swell: 0.12, parts: [[1, 0.5, 'organ'], [0.5, 0.4, 'sin'], [1.4983, 0.25, 'organ', 1], [2, 0.25, 'organ', 1], [1.2599, 0.18, 'organ', 1]], trem: [5, 6, 0.1] } },
    { id: 'furz', name: 'Furzmobil', desc: 'Flattert, knattert, peinlich', kind: 'electric', layout: E1, displacement: 3, idleRpm: 800, maxRpm: 6000, boomHz: 70, boomDb: 4, cabinHz: 1700, drive: 1.6, gain: 2.2,
      voice: { lo: 48, hi: 130, parts: [[1, 0.7, 'brass'], [1.07, 0.4, 'brass'], [0.5, 0.3, 'sq']], trem: [13, 34, 0.65], noise: 0.35, noiseHz: 350 } },
    { id: 'kater', name: 'Kater', desc: 'Schnurrt im Leerlauf, faucht beim Gasgeben', kind: 'electric', layout: E1, displacement: 3, idleRpm: 800, maxRpm: 6000, boomHz: 70, boomDb: 4, cabinHz: 1700, drive: 1.6, gain: 2.2,
      voice: { lo: 26, hi: 75, swell: 0.08, parts: [[2, 0.5, 'brass'], [3.02, 0.25, 'saw', 1.5]], trem: [22, 38, 0.8], noise: 0.8, noiseHz: 500 } },
    { // Wankel: schnelle, gleichmäßige Zündungen, im Leerlauf ungleich (Brap)
      id: 'wankel', name: 'Wankel', desc: 'Brap im Leerlauf, sägt oben heraus',
      layout: [[0, 0], [180, 1], [360, 0], [540, 1]], displacement: 2.6, idleRpm: 1500, maxRpm: 9000, blowdown: 90, flowExp: 0.6,
      headerM: 0.4, headerRatio: 1.15, headerSpread: 0.1, pipeM: 1.9, pipeLp: 2300, chamberM: 0.28, mufflerHz: 1250, mufflerQ: 0.9, unev: 0.3, variance: 0.5, idleRip: 0.6,
      boomHz: 85, drive: 2.0, rasp: 0.012, pipeFb: 0.3, chamberFb: 0.22, cabinHz: 1900, boomDb: 5, midDb: 0, exhaust: 1, bark: 0.9, vib: 0.5, vibHz: 130, topDb: 5, gain: 4.5, asd: 0.3, growl: 0.2 },
    { // Traktor: vier große Zylinder, langsam
      id: 'traktor', name: 'Traktor', desc: 'Vier große Zylinder, tuckert gemütlich',
      layout: [[0, 0], [180, 1], [360, 1], [540, 0]], displacement: 4.5, idleRpm: 900, maxRpm: 4000, blowdown: 60, flowExp: 0.6,
      headerM: 0.8, headerRatio: 1.2, headerSpread: 0.1, pipeM: 2.0, pipeLp: 2000, chamberM: 0.35, mufflerHz: 800, mufflerQ: 0.7, unev: 0.25, variance: 0.5, idleRip: 0.6,
      boomHz: 70, drive: 1.8, rasp: 0.01, pipeFb: 0.28, chamberFb: 0.22, cabinHz: 1500, boomDb: 6, midDb: -1, exhaust: 0.9, bark: 0.45, vib: 0.9, vibHz: 110, topDb: 4, gain: 3, orders: ORD_B4, asd: 0.35, growl: 0.15 }
  );

  var BY_ID = {};
  LIST.forEach(function (p, i) { p.index = i; BY_ID[p.id] = p; });

  /**
   * Ordnungskarte eines Profils: eigene (orders) oder aus der Zylinderzahl abgeleitet. Hauptordnung n/2, ihr Doppeltes,
   * Halbordnungen darunter und dazwischen (Zylindergruppen), das Dreifache als Glanz.
   */
  function ordersFor(p) {
    if (p.orders) return p.orders;
    var n = p.layout ? p.layout.length : 4, m = n / 2;
    return [[m, 1, 0.25], [2 * m, 0.45, 0.7], [m / 2, 0.24, 0.6], [1.5 * m, 0.24, 0.9], [3 * m, 0.13, 1.0]];
  }

  return {
    ordersFor: ordersFor,
    // c: { cyl, disp, maxRpm, boomHz, boomDb, drive, rasp, bark, open (0..100), turbo, backfire, rattle, whistle }
    applyCustom: function (c) {
      var p = BY_ID.custom;
      if (!c) return p;
      function n(v, d, lo, hi) { v = +v; if (!isFinite(v)) v = d; return Math.max(lo, Math.min(hi, v)); }
      var cyl = n(c.cyl, 6, 4, 12);
      p._prep = null;      // Zylinder und Hubraum neu berechnen (synth.js, prepare)
      p.layout = CUSTOM_LAYOUTS[cyl] || I6;
      p.displacement = n(c.disp, 3, 0.8, 9);
      p.maxRpm = n(c.maxRpm, 6500, 3500, 10000);
      p.idleRpm = Math.min(900, p.maxRpm * 0.2);
      p.boomHz = n(c.boomHz, 66, 35, 120);
      p.boomDb = n(c.boomDb, 8, 0, 16);
      p.drive = n(c.drive, 2, 1, 4);
      p.rasp = n(c.rasp, 30, 0, 100) / 1000;
      p.growl = n(c.rasp, 30, 0, 100) / 100 * 0.8;      // Rauheit: auch die Verbrennungs-Rauigkeit
      p.bark = n(c.bark, 100, 0, 160) / 100;
      var open = n(c.open, 70, 0, 100) / 100;      // 0 = Schalldämpfer, 100 = offene Anlage
      p.pipeLp = 1900 + 1500 * open; p.mufflerHz = 1300 + 1300 * open; p.cabinHz = 1800 + 1300 * open; p.exhaust = 0.8 + 0.2 * open;
      p.turbo = n(c.turbo, 50, 0, 160) / 100;
      p.whistleHz = n(c.whistle, 2600, 1200, 4000);
      p.backfire = n(c.backfire, 50, 0, 160) / 100;
      p.rattle = n(c.rattle, 50, 0, 150) / 100;
      return p;
    },
    DEFAULT: 'turbo4',
    list: LIST,
    ids: LIST.map(function (p) { return p.id; }),
    get: function (id) { return BY_ID[id] || BY_ID.turbo4; },
    next: function (id, step) {
      var i = (BY_ID[id] ? BY_ID[id].index : 0) + (step || 1);
      i = ((i % LIST.length) + LIST.length) % LIST.length;
      return LIST[i].id;
    }
  };
});
