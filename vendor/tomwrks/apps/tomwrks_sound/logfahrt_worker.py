"""Passive Linux inventory, online statistics and streaming export. No vehicle bindings."""
import glob
import gzip
import html
import io
import json
import math
import os
from pathlib import Path
import re
import shutil
import sys
import subprocess
import tempfile
import time
import zipfile

try:
    import resource
except ImportError:  # Windows simulator
    resource = None


def encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':'))


def notify(**value):
    print(encode(value), flush=True)


def read_text(path, limit=65536):
    with open(path, encoding='utf-8', errors='replace') as stream:
        text = stream.read(limit + 1)
    if len(text) > limit:
        raise ValueError('Größenlimit überschritten')
    return text


def probe(fn):
    try:
        return {'result': fn()}
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        return {'error': str(exc)}


def catalog():
    db = json.loads(read_text('/etc/oap/someip/someip-interfaces.json', 32 << 20))
    return {name: {'fields': {field: [access for access in ('getter', 'notifier', 'setter') if access in attr]
                              for field, attr in entry.get('fields', {}).items() if isinstance(attr, dict)},
                   'ecuMetadata': {k: entry[k] for k in ('ecuID', 'ecuId', 'ecuName') if
                                   type(entry.get(k)) in (str, int) and entry[k] != ''},
                   'id': entry.get('id'), 'methods': sorted(entry.get('methods', {})),
                   'events': sorted(entry.get('events', {})), 'instances': db.get('instanceIDs', {}).get(name)}
            for name, entry in db['interfaces'].items()}


def linux_sensors():
    paths = sorted(glob.glob('/sys/class/hwmon/hwmon*/temp*_input') +
                   glob.glob('/sys/class/hwmon/hwmon*/in*_input') +
                   glob.glob('/sys/class/thermal/thermal_zone*/temp'))
    result = {}
    for name in paths:
        path = Path(name)
        label = path.with_name(path.name.replace('_input', '_label')) if path.name != 'temp' else path.with_name('type')
        result[name] = dict(label=probe(lambda: read_text(label, 256).strip()),
                            unit='mV' if path.name.startswith('in') else 'm°C')
    return result


def system_scan():
    def rings():
        script = '/var/opt/tomwrks-audiod/current/alsa_play.py'
        if not os.path.isfile(script):
            raise FileNotFoundError(script)
        # Existing "rings" subcommand opens shared memory O_RDONLY. Run as the app user.
        try:
            result = subprocess.run([sys.executable, '-B', script, 'rings'], stdout=subprocess.PIPE,
                                    stderr=subprocess.PIPE, timeout=8, check=True)
        except subprocess.SubprocessError as exc:
            raise ValueError(str(exc)) from exc
        return json.loads(result.stdout.decode('utf-8'))

    def clients():
        paths = glob.glob('/proc/asound/card*/pcm*/sub*/hw_params') + glob.glob('/proc/asound/card*/pcm*/sub*/status')
        return {p: probe(lambda: read_text(p)) for p in paths}

    def services():
        found = set()
        for p in glob.glob('/proc/[0-9]*/comm'):
            name = probe(lambda: read_text(p, 256)).get('result', '').strip()
            if re.search('audio|smartx|someip|dlt|journal|syslog|monitor|genivi|sensor|diagnos', name, re.I):
                found.add(name)
        return sorted(found)

    return {'linuxSensors': probe(linux_sensors), 'catalog': probe(catalog), 'serviceProcessesByName': probe(services),
            'networkInterfaces': probe(lambda: os.listdir('/sys/class/net')),
            'smartxEndpoints': probe(lambda: sorted(n[7:-13] for n in os.listdir('/dev/shm')
                                                     if n.startswith('smartx_') and n.endswith('_p_connection'))),
            'ringBuffers': probe(rings), 'alsaCards': probe(lambda: read_text('/proc/asound/cards')),
            'alsaPCM': probe(lambda: read_text('/proc/asound/pcm')), 'alsaSubstreams': probe(clients)}


class Moments:
    def __init__(self):
        self.n = 0
        self.mean = self.m2 = 0.
        self.low = self.high = None

    def add(self, x):
        self.n += 1
        delta = x - self.mean
        self.mean += delta / self.n
        self.m2 += delta * (x - self.mean)
        self.low = x if self.low is None else min(self.low, x)
        self.high = x if self.high is None else max(self.high, x)

    def report(self):
        return dict(n=self.n, mean=self.mean if self.n else None, min=self.low, max=self.high,
                    stddev=math.sqrt(max(0., self.m2 / self.n)) if self.n else None)


# Member names and sentinel/scaling rules from vehicle_feed.js and kit/runtime/car.js.
SCALE = {
    'actualValueRPMEngineCrankshaft': (0.25, 0, 65535, 'rpm'),
    'speedVehicleCentreOfGravity': (0.015625, 0, 65535, 'km/h'),
    'actualValueTorqueCrankshaft': (0.5, -1023.5, 4095, 'Nm'),
    'actualValueAngleAcceleratorPedal': (0.025, 0, 4081, '% (unbestätigt)'),
    'temperatureEngineDrive': (1, -48, 255, '°C'), 'temperatureEngineOilDrive': (1, -48, 255, '°C'),
    'longitudinalAccelerationCentreOfGravity': (0.002, -65, 65535, 'm/s²'),
    'lateralAccelerationCentreOfGravity': (0.002, -65, 65535, 'm/s²')}
PRIMARY = {'statusEngineSpeed2': 'actualValueRPMEngineCrankshaft', 'statusCarSpeed2': 'speedVehicleCentreOfGravity',
           'statusActualValueTorque2': 'actualValueTorqueCrankshaft', 'AngleAcceleratorPedal': 'actualValueAngleAcceleratorPedal'}


def leaves(value, prefix=''):
    if isinstance(value, dict) and value:
        for key, child in value.items():
            yield from leaves(child, (prefix + '.' if prefix else '') + key)
    elif isinstance(value, list) and value:
        for index, child in enumerate(value):
            yield from leaves(child, '%s[%d]' % (prefix, index))
    else:
        yield prefix, value


class Signal:
    def __init__(self):
        self.count = self.invalid = self.identical = 0
        self.intervals = Moments()
        self.prev = self.segment = self.at = None

    def update(self, row, name, raw):
        same = self.segment == row['segment']
        delta = row['at'] - self.at if same else None
        if same:
            self.intervals.add(delta)
            self.identical += int(self.prev == raw)
        self.count += 1
        value, unit, validity = raw, None, 'unknown' if raw is not None else 'invalid'
        if name in SCALE:
            scale, offset, sentinel, unit = SCALE[name]
            valid = type(raw) in (float, int) and 0 <= raw < sentinel
            validity = 'valid' if valid else 'invalid'
            value = raw * scale + offset if valid else None
        result = dict(value=value, unit=unit, validity=validity)
        if name == 'statusActualGearDrive':
            gear = None
            if type(raw) is int and 3 <= raw <= 12:
                gear = raw - 2
            elif isinstance(raw, str) and re.fullmatch(r'G(?:10|[1-9])', raw):
                gear = int(raw[1:])
            elif isinstance(raw, (int, str)):
                gear = {1: 'R', 2: 'N/P', 'R': 'R', 'N_OR_P': 'N/P'}.get(raw)
            result.update(value=gear, unit='Gang', validity='valid' if gear is not None else 'unknown')
            if same and self.prev != raw:
                result['previousRaw'] = self.prev
        if name == PRIMARY['statusEngineSpeed2'] and value is not None and delta and delta > 0 and type(self.prev) in (int, float) and 0 <= self.prev < 65535:
            result['rpmDelta'] = (raw - self.prev) * 0.25
            result['rpmPerSecond'] = result['rpmDelta'] * 1000 / delta
            if (self.prev == 0) != (raw == 0):
                result['rpmTransition'] = 'zero_to_running' if raw else 'running_to_zero'
        self.invalid += validity == 'invalid'
        self.at, self.prev, self.segment = row['at'], raw, row['segment']
        return result

    def report(self):
        inter = self.intervals.report()
        advice = 'Weitere Ereignisse für einen Intervallvergleich erfassen.'
        if inter['n']:
            advice = 'Ereignisabstand mit alternativen beobachteten Feldern und Socket-Alter vergleichen. Pollinggewinn unbelegt.'
        if self.invalid:
            advice += ' Ungültige Rohwerte vor der Verarbeitung prüfen.'
        return dict(samples=self.count, invalid=self.invalid, identical=self.identical, intervalMs=inter,
                    receptionHz=1000/inter['mean'] if inter['mean'] else None, missingUpdates=None,
                    sourceLatencyMs=None, recommendation=advice)


def am_list(snapshot, method, keys):
    reply = snapshot.get(method, {}).get('reply')
    if isinstance(reply, list):
        return reply
    if isinstance(reply, dict):
        for key in keys:
            if isinstance(reply.get(key), list):
                return reply[key]
    return None


def route_evidence(definitions, snapshot, endpoints):
    sources = am_list(snapshot, 'getListMainSources', ['listMainSources'])
    sinks = am_list(snapshot, 'getListMainSinks', ['listMainSinks'])
    connections = am_list(snapshot, 'getListMainConnections', ['listMainConnections', 'listConnections'])
    result = {}
    for key, route in definitions.items():
        name = route['device'].split(':')[-1]
        eps = None if endpoints is None else [e for e in endpoints if e == name or e.startswith(name + '_')]
        match = None
        if sources is not None:
            match = [s for s in sources if isinstance(s, dict) and
                     (str(s.get('name', '')).lower() == str(route.get('sourceName') or '-').lower() or
                      (route.get('source') is not None and s.get('sourceID') == route['source']))]
        sink = route.get('sink')
        target = None if sinks is None else [s for s in sinks if isinstance(s, dict) and s.get('sinkID') == sink]
        ids = {s['sourceID'] for s in match or [] if 'sourceID' in s}
        if route.get('source') is not None:
            ids.add(route['source'])
        observed = None if connections is None else [c for c in connections if isinstance(c, dict) and
                                                     c.get('sourceID') in ids and c.get('sinkID') == sink]
        result[key] = dict(endpoints=eps, sources=match, sinks=target, connectionsAtScan=observed)
    return result


def coverage(series):
    # Search hints only. A matching name is insufficient to identify a sensor or ECU.
    groups = {'Öl-/Kühlmittel- und Ansauglufttemperatur': 'temp', 'Ladedruck/Saugrohrdruck': 'boost|pressure',
              'Luftmasse': 'airmass|massair', 'Zündung/Klemme 15': 'ignition|terminal|clamp',
              'Kraftstoff/Einspritzung': 'fuel|inject', 'Drehmoment/Motorlast': 'torque|load',
              'Gaspedal/Drosselklappe': 'pedal|throttle', 'Gang/Schaltzustände': 'gear|shift',
              'Raddrehzahlen': 'wheel', 'Bremse/DSC/ESP': 'brake|stability|dsc|espstatus', 'Lenkung': 'steer',
              'Bordnetz': 'voltage|battery', 'Karosserie/Klima': 'door|climate|ambient',
              'Fahrmodus': 'modedriving|drivingmode', 'Beschleunigung': 'acceleration',
              'Drehzahl/Motorzustand': 'rpm|enginespeed|enginestate'}
    return {group: sorted(k for k in series if re.search(pattern, k.rsplit('.', 1)[-1], re.I))
            for group, pattern in groups.items()}


def html_report(sections, stamp):
    style = """body{font:18px/1.5 system-ui,sans-serif;background:#10171e;color:#eef3f6;max-width:68rem;margin:auto;padding:2rem}
    h1{margin-bottom:0}header p{color:#abd9d1}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:.8rem}
    section{break-inside:avoid;padding:1rem;background:#1a2631;border:1px solid #344655;border-radius:.5rem}
    p,h2{overflow-wrap:anywhere;margin:.2rem 0}h2{font-size:1.04em;color:#8ce2d2}
    article section{margin:.5rem 0}@media print{body{background:white;color:black;padding:0}section{background:white}h2{color:#14584f}}"""
    def card(pair):
        return '<section><h2>%s</h2><p>%s</p></section>' % tuple(html.escape(v) for v in pair)
    return ('<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
            '<title>TomWrks Logfahrt</title><style>' + style + '</style></head><body><header><h1>TomWrks Logfahrt</h1><p>' +
            html.escape(stamp) + '</p></header><main>' + ''.join(map(card, sections[:6])) + '</main><article>' +
            ''.join(map(card, sections[6:])) + '</article></body></html>')


class Trip:
    def __init__(self, root, init):
        root.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.init = init
        self.dir = Path(tempfile.mkdtemp(prefix='trip-' + init['utc'][:19].replace(':', '-') + '-', dir=str(root)))
        self.archive = 'TomWrks_Logfahrt_' + init['utc'][:16].replace('T', '_').replace(':', '-') + '.zip'
        self.spool = self.dir / 'vehicle_data.jsonl.gz'
        scan_utc = time.time()*1000
        self.inventory = system_scan()
        self.inventory['scanWindowUtcMs'] = [scan_utc, time.time()*1000]
        self.recording_at = None
        self.documented_ecus = {k: v['ecuMetadata'] for k, v in self.inventory['catalog'].get('result', {}).items()
                                if v['ecuMetadata'] and k in init['declared']}
        self.sensor_sample_at = None
        self.audio = {}
        self.sources = {}
        self.stats = {}
        self.errors = {}
        self.phases = []
        self.rows = self.events = self.raw_bytes = 0
        self.health_first = self.health_last = None
        self.peak_rss = 0
        self.process = Moments()
        self.socket = Moments()
        self.direct_socket = Moments()
        self.daemon_processing = Moments()
        self.round_trip = Moments()
        self.traced = 0
        self.active_playing_at = None
        self.input_wait = {}
        self.last_input = {}
        self.stats_omitted = 0
        self.clock_candidates = set()
        self.observed = set()
        self.previous_usage = sum(size for _, size in {(p.stat().st_ino, p.stat().st_size) for p in root.rglob('*') if p.is_file()})
        if shutil.disk_usage(str(root)).free < 16 << 20 or self.previous_usage > 96 << 20:
            raise OSError('Diagnosespeicher voll. Archivierte Fahrten sichern und Platz freigeben.')
        self.file = gzip.open(str(self.spool), 'wb', compresslevel=1)
        self.limit_hit = False

    def add(self, row):
        op = row.get('op')
        if op == 'inventory':
            self.recording_at = row['at']
            self.sources, self.audio = row['sources'], row['audio']
            return
        if op in ('pause', 'resume'):
            self.phases.append(row)
        kind = row.get('kind')
        if kind == 'vehicle':
            self.events += 1
            instance = row.get('instance', '1')
            base = row['iface'] + ('' if instance == '1' else '@' + instance) + '.' + row['field']
            self.observed.add(base)
            row['sourceAt'] = None
            row.setdefault('processedAt', None)
            values = {}
            for member, raw in leaves(row.get('value')):
                name = member or PRIMARY.get(row['field'], '')
                if re.search(r'timestamp|timeStamp|sequence(?:Number|Counter)|aliveCounter', name, re.I):
                    self.clock_candidates.add(base + '.' + name)
                key = base + ('.' + name if name else '')
                if key not in self.stats:
                    if len(self.stats) >= 8192:
                        self.stats_omitted += 1
                        continue
                    self.stats[key] = Signal()
                stat = self.stats[key]
                values[name] = stat.update(row, name.rsplit('.', 1)[-1], raw)
            row['decoded'] = values
            if row['processedAt'] is not None:
                self.process.add(row['processedAt'] - row['at'])
                for key, origin in row.get('inputs', {}).items():
                    if origin['seq'] != self.last_input.get(key):
                        self.last_input[key] = origin['seq']
                        if key not in self.input_wait:
                            self.input_wait[key] = Moments()
                        self.input_wait[key].add(row['processedAt'] - origin['at'])
        elif kind == 'daemon':
            self.daemon_processing.add(row['processingMs'])
            self.round_trip.add(row['roundTripMs'])
        elif kind == 'socket' and row.get('sent') and row.get('ageMs') is not None:
            self.socket.add(row['ageMs'])
            if row.get('immediate'):
                self.direct_socket.add(row['ageMs'])
        elif kind == 'error':
            key = row['source']
            info = self.errors.setdefault(key, dict(count=0))
            info.update(count=info['count']+1, last=row['reason'], lastAt=row['at'])
        elif kind == 'health':
            if self.sensor_sample_at is None or row['at'] - self.sensor_sample_at >= 5000:
                self.sensor_sample_at = row['at']
                row['linuxSensors'] = {'readUtcMs': time.time()*1000, 'workerMonotonicMs': time.monotonic()*1000,
                                      'values': {path: probe(lambda: int(read_text(path, 64)))
                                                 for path in self.inventory['linuxSensors'].get('result', {})}}
            row['linuxMemAvailable'] = probe(lambda: next((line for line in read_text('/proc/meminfo').splitlines()
                                                           if line.startswith('MemAvailable:')), None))
            self.health_first = self.health_first or row
            self.health_last = row
            self.peak_rss = max(self.peak_rss, row['rss'])
        status = row.get('audio') if kind == 'health' else row.get('value') if kind == 'audioStatus' else None
        if status and status.get('playing') and 'ActiveSoundMedia' in str(status.get('device')):
            self.active_playing_at = row['at']
        if kind == 'socket' and row.get('sent') and 'traceId' in row['value']:
            self.traced += 1
        data = (encode(row) + '\n').encode()
        self.rows += 1
        self.raw_bytes += len(data)
        self.file.write(data)
        if self.rows % 128 == 0 and not self.limit_hit:
            used = self.spool.stat().st_size
            if self.raw_bytes >= 256 << 20 or self.previous_usage + 3*used > 96 << 20 or shutil.disk_usage(str(self.dir)).free < 2*used+(8 << 20):
                self.limit_hit = True
                notify(stop=True)

    def finish(self, stop):
        self.file.close()
        self.sources.update(stop.get('sources', {}))
        for source in self.sources.values():
            if source.get('scanEvent'):
                source['status'] = 'observed_during_scan'
        for key in self.observed:
            self.sources.setdefault(key, {})['status'] = 'observed'
        timing = {k: v.report() for k, v in self.stats.items()}
        for key, metrics in timing.items():
            member = key.rsplit('.', 1)[-1]
            alternatives = {k: other['receptionHz'] for k, other in timing.items() if k != key and
                            k.rsplit('.', 1)[-1] == member and other['receptionHz'] and
                            metrics['receptionHz'] and other['receptionHz'] > metrics['receptionHz']}
            if alternatives:
                metrics['fasterSameNameCandidatesHz'] = alternatives
                metrics['recommendation'] = 'Schnellere gleichnamige Felder vorhanden. Einheit, Werteverlauf und Ausfälle vor einem Quellenwechsel vergleichen.'
            elif metrics['receptionHz']:
                metrics['recommendation'] += ' Kein schnellerer gleichnamiger Empfangspfad gemessen.'
            interval = metrics['intervalMs']['mean']
            if member == PRIMARY['statusEngineSpeed2'] and interval and self.process.n:
                metrics['recommendation'] += ' Empfang bis Motorsample %.2f ms bei %.2f ms Empfangsintervall.' % (self.process.mean, interval)
                if self.process.mean >= interval:
                    metrics['recommendation'] += ' VehicleFeed-Verarbeitung unter Last profilieren.'
                elif self.direct_socket.n and self.direct_socket.mean < interval:
                    metrics['recommendation'] += ' Direkte Übergabe im Mittel innerhalb eines Empfangsintervalls; Vorlauf und Daemon-Rundreise prüfen.'
            if member == PRIMARY['AngleAcceleratorPedal']:
                used = self.input_wait.get('pedal')
                if used:
                    metrics['recommendation'] += ' %.2f ms mittlere Wartezeit bis zur ersten Verwendung als Last am RPM-Ereignis.' % used.mean
                else:
                    metrics['recommendation'] += ' Keine Nutzung als Motorlast korreliert. Eingestellte Lastquelle beachten.'

        missing = [k for k in self.sources if k not in self.observed]
        vehicle = dict(description='BMW 420i Gran Coupé G26, 2021, B48, 184 PS, 4 Zylinder, MGU / iDrive 7',
                       evidence='Projektvorgabe', verified=False, simulator=self.init['simulator'])
        session = dict(schemaVersion=1, utcAnchor=self.init['utc'], monotonicAnchorMs=self.init['origin'],
                       timebase='at, processedAt in ms relativ zum monotonen App-Anker; seq lokale Empfangsfolge',
                       recordingStartedAtMs=self.recording_at, endReason=stop.get('reason'),
                       version=self.init['version'], simulator=self.init['simulator'], activeMs=stop['activeMs'],
                       wallElapsedMs=stop['at'], targetMs=stop['limitMs'], phases=self.phases, rawRows=self.rows,
                       vehicleEvents=self.events, droppedRows=stop['dropped'], dropsBySource=stop.get('dropReasons', {}), storageLimit=self.limit_hit,
                       transportComplete=stop['accepted'] == self.events and not stop['dropped'],
                       scanCompleted=bool(self.audio), omittedStatistics=self.stats_omitted)
        perf = dict(first=self.health_first, last=self.health_last, peakAppRssBytes=self.peak_rss or None,
                    workerPeakRssKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss if resource else None,
                    rawBytes=self.raw_bytes, peakWriterQueueBytes=stop.get('queuePeak'), cpuUnit='kumulative Prozess-Mikrosekunden, user/system')
        if self.health_first and self.health_last:
            elapsed = self.health_last['at'] - self.health_first['at']
            cpu_us = sum(self.health_last['cpu'].values()) - sum(self.health_first['cpu'].values())
            perf['appCpuPercentOfOneCore'] = cpu_us/(10*elapsed) if elapsed else None
        scan = self.inventory
        audio = dict(definedRoutes=self.init['routes'], audioManager=self.audio, smartx=scan['smartxEndpoints'], rings=scan['ringBuffers'],
                     alsa={k: v for k, v in scan.items() if k.startswith('alsa')},
                     lastDaemonStatus=(self.health_last or {}).get('audio'), outputLatencyMs=None)
        endpoints = audio['smartx'].get('result')
        audio['pathEvidence'] = route_evidence(self.init['routes'], self.audio, endpoints)
        audio['activeSoundEndpointPresent'] = None if endpoints is None else any(n.startswith('ActiveSoundMedia_CF_48_STEREO') for n in endpoints)
        audio['activeSoundDaemonPlayingAtMs'] = self.active_playing_at
        audio['supportedFormats'] = None
        audio['formatEvidence'] = 'Ring-/PCM-Zustände und Daemon-Status zeigen die beobachtete Konfiguration. Weitere unterstützte Formate ungeprüft.'
        audio['usageEvidence'] = 'Endpunktname allein belegt keine Nutzbarkeit. Daemon-Gerät, playing und AM-Verbindung gemeinsam prüfen.'
        providers = sorted({self.sources[k]['iface'] for k in self.observed if k in self.sources and 'iface' in self.sources[k]})
        detected = []
        for iface in providers:
            metadata = self.documented_ecus.get(iface)
            if metadata and metadata not in detected:
                detected.append(metadata)
        ecu = dict(detected=detected, observedProviders=providers,
                   documentedAssignments=self.documented_ecus,
                   identification='Katalogzuordnung zu empfangenden Providern: %d. Keine direkte ECU-Abfrage.' % len(detected))
        for source in self.sources.values():
            source['ecu'] = self.documented_ecus.get(source.get('iface'))
        chain = 'ECU unbekannt → SOME/IP → VehicleFeed (Last aus Moment/Pedal/RPM, RPM-Vorhersage, Gang/Schalteffekt) → AudioLink → Unix-Socket → audiod (Turbo, Pops, Synthese) → Player/SmartX bzw. ALSA.'
        def fmt(x):
            return 'unbekannt' if x is None else '%.2f' % x

        sections = [('Fahrzeug', vehicle['description'] + ' (Projektvorgabe)'),
                    ('Umgebung', 'Simulator' if vehicle['simulator'] else 'App-Laufzeit, Fahrzeugidentität ungeprüft'),
                    ('Aufzeichnung', '%.1f s · %d Fahrzeugereignisse · %d Messreihen' % (stop['activeMs']/1000, self.events, len(timing))),
                    ('Vollständigkeit', '%d verworfene Zeilen · %d Felder ohne Empfang' % (stop['dropped'], len(missing))),
                    ('Steuergeräte', ecu['identification']), ('Datenfluss', chain),
                    ('Empfang bis Motorsample', fmt(self.process.report()['mean']) + ' ms im Mittel'),
                    ('Empfang bis direkte Socket-Übergabe', fmt(self.direct_socket.report()['mean']) + ' ms im Mittel'),
                    ('Quell- und Ausgabelatenz', 'Unbekannt. Quelluhr, Quellsequenz und physische Ausgabezeit fehlen.'),
                    ('ActiveSoundMedia-Endpunkt', {True:'gefunden', False:'nicht gelistet', None:'unbekannt'}[audio['activeSoundEndpointPresent']]),
                    ('ActiveSoundMedia-Wiedergabe laut Dienst', 'während der Fahrt beobachtet' if self.active_playing_at is not None else 'ohne Wiedergabenachweis'),
                    ('SmartX-Kanäle', ', '.join(endpoints or []) or 'keine belegt'),
                    ('App-Speicher (Spitze)', fmt(self.peak_rss/1048576) + ' MiB' if self.peak_rss else 'unbekannt'),
                    ('Kommunikationsfehler', str(sum(e['count'] for e in self.errors.values()))),
                    ('RPM und Gaspedal', 'Empfangstakt unten je Feld. Pedalskalierung unbestätigt.')]
        for title, member in [('Motordrehzahl', PRIMARY['statusEngineSpeed2']), ('Gaspedal', PRIMARY['AngleAcceleratorPedal'])]:
            matches = [v for k, v in timing.items() if k.endswith('.' + member)]
            if matches:
                sections.append((title, ' · '.join('%s Hz, min/mittel/max %s/%s/%s ms, %d identisch' %
                    (fmt(v['receptionHz']), fmt(v['intervalMs']['min']), fmt(v['intervalMs']['mean']),
                     fmt(v['intervalMs']['max']), v['identical']) for v in matches)))
            else:
                sections.append((title, 'Kein passender Messwert empfangen'))
        sections.extend([('Audio-Dienst · Parameterverarbeitung', fmt(self.daemon_processing.report()['mean']) + ' ms'),
                         ('Socket-Hin- und Rückweg inkl. Verarbeitung', fmt(self.round_trip.report()['mean']) + ' ms'),
                         ('Bestätigte Parameterpakete', '%d von %d markierten Sendungen' % (self.round_trip.n, self.traced)),
                         ('App-CPU (ein Kern)', fmt(perf.get('appCpuPercentOfOneCore')) + ' %')])
        for name in [n for n in ('overlay', 'mixCarplay', 'mixAndroid', 'activeSound', 'media') if n in self.init.get('routes', {})]:
            evidence = audio['pathEvidence'].get(name, {})
            def count(part):
                return 'unbekannt' if evidence.get(part) is None else str(len(evidence[part]))
            sections.append((self.init['routes'][name]['label'], '%s SmartX-Endpunkte · %s AM-Quellen · %s passende Verbindungen beim Scan' %
                             (count('endpoints'), count('sources'), count('connectionsAtScan'))))
        for method, keys in [('getListMainSources', ['listMainSources']), ('getListMainSinks', ['listMainSinks']),
                             ('getListMainConnections', ['listMainConnections', 'listConnections'])]:
            items = am_list(self.audio, method, keys)
            if items is None:
                sections.append((method, self.audio.get(method, {}).get('error', 'Kein auswertbares Listenergebnis')))
            else:
                sections.append((method, '%d Einträge' % len(items)))
                for item in items:
                    sections.append((str(item.get('name', method)) if isinstance(item, dict) else method, encode(item)))
        for key, item in timing.items():
            sections.append((key, '%s Hz · Δ %s ms · Jitter %s ms · %d ungültig · %s' %
                             (fmt(item['receptionHz']), fmt(item['intervalMs']['mean']), fmt(item['intervalMs']['stddev']),
                              item['invalid'], item['recommendation'])))
        if audio['lastDaemonStatus']:
            status = audio['lastDaemonStatus']
            sections.append(('Letzter Dienststatus', '%s · %s Hz · %s Kanäle · Puffer %s ms · Vorlauf %s ms · %s Aussetzer' %
                             tuple(status.get(k, '?') for k in ('device', 'outRate', 'outCh', 'bufMs', 'leadMs', 'underruns'))))
        for k in missing:
            sections.append((k, self.sources[k].get('error') or 'ohne empfangenen Wert'))
        for k, e in self.errors.items():
            sections.append((k, '%d Fehler · %s' % (e['count'], e['last'])))
        topics = coverage(timing)
        without_candidates = [topic for topic, candidates in topics.items() if not candidates]
        if without_candidates:
            sections.append(('Ohne namentlich passenden Messwert', ', '.join(without_candidates)))
        report = html_report(sections, self.init['utc'])
        ai = ('TomWrks Sound erzeugt Motorsound aus Fahrzeugereignissen.\n' + vehicle['description'] + ' (Projektvorgabe).\n' +
              'Ablauf: passiver Systemscan, Ereignisabos, Aufzeichnung, Abschluss. ' + chain + '\n' +
              'Zuerst session_info und communication_errors prüfen. Katalogeinträge sind Dokumentation, observed bedeutet tatsächlichen Empfang. '
              'Physische ECU-Identitäten, Quellintervalle, verlorene Quellupdates und Lautsprecherlatenz sind unbekannt. '
              'Die lokale seq verbindet Motorsample und Socketzeile, traceId die optionale Bestätigung des Dienstes. '
              'Nach at zeitlich sortieren: Socketzeilen können vor ihrer Fahrzeugzeile geschrieben werden. '
              'daemon.synth ist eine Momentaufnahme beim Setzen der Parameter: turboSpool, shiftActive, dsgActive und '
              'popEnvelope beschreiben synthetische Effekte, keine Motorsensoren oder akustischen Messungen. '
              'Keepalives verwenden ältere Samples. Die Rundreise umfasst auch Socketpuffer und Scheduling. Keine Uhrdomänen mischen. '
              'Unbekannte Rohwerte haben keine bestätigte Einheit. Zeitabstände über Pausen sind ausgeschlossen. '
              'Trenne gemessene Tatsachen von technischen Vermutungen. Vergleiche RPM/Pedal je Empfangspfad, CPU, Puffer und Aussetzer.\n' +
              '\n'.join(k + ': ' + v for k, v in sections))
        files = {'session_info': session, 'vehicle_info': vehicle, 'ecu_inventory': ecu,
                 'available_signals': dict(fields=self.sources, nameBasedCandidates=topics, documentedCatalog=scan.pop('catalog'), system=scan),
                 'audio_diagnostics': audio, 'timing_analysis': dict(signals=timing, receiveToEngineMs=self.process.report(),
                 receiveToImmediateSocketMs=self.direct_socket.report(), sampleAgeAtSocketMs=self.socket.report(),
                 daemonParamsProcessingMs=self.daemon_processing.report(), socketRoundTripMs=self.round_trip.report(),
                 tracedSocketMessages=self.traced, unverifiedClockOrCounterFields=sorted(self.clock_candidates),
                 firstEngineUseMs={k: v.report() for k, v in self.input_wait.items()}),
                 'communication_errors': self.errors, 'performance_metrics': perf}
        tmp = self.dir / 'export.partial'
        with zipfile.ZipFile(str(tmp), 'w', compression=zipfile.ZIP_DEFLATED) as z:
            for name, value in files.items():
                with z.open(name + '.json', 'w') as stream, io.TextIOWrapper(stream, encoding='utf-8') as writer:
                    json.dump(value, writer, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
            z.writestr('summary_report.html', report)
            z.writestr('README_AI_ANALYSIS.txt', ai)
            with gzip.open(str(self.spool), 'rb') as src, z.open('vehicle_data.jsonl', 'w') as dst:
                shutil.copyfileobj(src, dst, 65536)
        with zipfile.ZipFile(str(tmp)) as z:
            if z.testzip():
                raise OSError('ZIP-Prüfung fehlgeschlagen')
        tmp.rename(self.dir / self.archive)
        # Native report view uses the same rows as the HTML export.
        index = self.dir / 'report.tmp'
        index.write_text(encode(dict(utc=self.init['utc'], archive=self.archive, sections=sections)), encoding='utf-8')
        index.rename(self.dir / 'report.json')
        index.write_text(encode(dict(utc=self.init['utc'], archive=self.archive)), encoding='utf-8')
        index.rename(self.dir / 'index.json')
        self.spool.unlink()
        notify(archive=str(self.dir / self.archive))


def main():
    if hasattr(os, 'nice'):
        os.nice(5)
    init = json.loads(sys.stdin.readline())
    trip = Trip(Path(sys.argv[1]), init)
    notify(ready=True, documentedEcus=trip.documented_ecus)
    for line in sys.stdin:
        row = json.loads(line)
        if row.get('op') == 'stop':
            trip.finish(row)
            return
        trip.add(row)
    trip.file.close()
    raise SystemExit('Aufzeichnung unterbrochen; Rohdaten liegen im Sitzungsordner.')


if __name__ == '__main__':
    main()
