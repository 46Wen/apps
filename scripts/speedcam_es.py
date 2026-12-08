#!/usr/bin/env python3
"""SpeedCam's camera packs for this repository (46Wen): data/speedcam/packs/, read by the car every day.

    python3 scripts/speedcam_es.py            # fetch and rebuild (the daily workflow, .github/workflows/speedcam-es.yml)
    python3 scripts/speedcam_es.py --test     # the DGT parser and the merge on a small sample, no network

Spain (es.json) is built here from two sources:
  - the DGT's official list of fixed speed cameras, average-speed sections and radar cabins (NAP, DATEX II, CC-BY:
    https://nap.dgt.es/dataset/radares-fijos-dgt). It has no speed limit and leaves out Catalonia and the Basque
    Country, whose traffic is not the DGT's;
  - OpenStreetMap's highway=speed_camera nodes in Spain (Overpass, ODbL), with their limit and direction where mapped,
    which also covers Catalonia, the Basque Country and the cities.
A DGT camera within MERGE_M of an OpenStreetMap one is the same camera (the OpenStreetMap row is kept, it has the limit).
Every other country is mirrored from Zakh294/bmw-sugar-apps (monthly, OpenStreetMap), so the car's other packs keep
updating too. A source that does not answer leaves its part as it was (data/speedcam/cache/).

A pack is a JSON array: [meta, row, row, ...], row = [id, lat, lon, limit km/h or null, label, direction deg or null]
(SpeedCam's own format, apps/speedcam_ua/packs.js). index.json lists every pack with its sha256, which the car checks.
"""
import hashlib, json, math, os, re, sys, time, urllib.request
import xml.etree.ElementTree as ET
from datetime import date

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'data', 'speedcam', 'packs')
CACHE = os.path.join(ROOT, 'data', 'speedcam', 'cache')
UPSTREAM = 'https://raw.githubusercontent.com/Zakh294/bmw-sugar-apps/main/apps/speedcam_ua/packs/'
DGT = 'https://nap.dgt.es/datex2/dgt/PredefinedLocationsPublication/radares/content.xml'
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
            'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
OSM_Q = ('[out:json][timeout:240];area["ISO3166-1"="ES"][admin_level=2][boundary=administrative]->.c;'
         'node(area.c)[highway=speed_camera];out qt;')
MERGE_M = 80
LIMIT_M = 25            # a camera's limit: the nearest road with a maxspeed within this many metres
LIMIT_RETRY_DAYS = 30   # a camera no road gave a limit for is looked up again after this many days
LIMIT_BUDGET_S = 900    # at most this long looking up limits per run; the rest the next morning
MADRID = (39.88, -4.58, 41.17, -3.05)     # Comunidad de Madrid (lat, lon, lat, lon): looked up first
UA = {'User-Agent': '46Wen-apps speedcam (github.com/46Wen/apps)'}


def log(s):
    print(s, flush=True)


def fetch(url, data=None, timeout=300):
    req = urllib.request.Request(url, data=data, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def dist_m(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742000 * math.asin(math.sqrt(h))


# ---------------- DGT (DATEX II 1.0) ----------------

def local(tag):
    return tag.rsplit('}', 1)[-1]


def kind_of(loc_id, set_name):
    s = (loc_id + ' ' + set_name).upper()
    if 'VELOCIDADMEDIA' in s or re.search(r'(^|_)CVM', s) or 'TRAMO' in s:
        return 'section'
    if 'CABINA' in s:
        return 'cabin'
    if 'SEMAFORO' in s or 'ROJO' in s:
        return 'redlight'
    return 'fixed'


def first_text(el, name):
    for e in el.iter():
        if local(e.tag) == name and (e.text or '').strip():
            return e.text.strip()
    return ''


def coords(el):
    """[(lat, lon), ...] of every pointCoordinates under el, in document order."""
    out = []
    for e in el.iter():
        if local(e.tag) == 'pointCoordinates':
            lat = lon = None
            for c in e:
                if local(c.tag) == 'latitude':
                    lat = float(c.text)
                elif local(c.tag) == 'longitude':
                    lon = float(c.text)
            if lat is not None and lon is not None:
                out.append((lat, lon))
    return out


def under(el, name):
    for e in el.iter():
        if local(e.tag) == name:
            return e
    return None


def parse_dgt(xml_bytes):
    """[{id, lat, lon, kind, road, km}]: one per fixed camera or cabin, and a start and an end per section."""
    root = ET.fromstring(xml_bytes)
    out = []
    for st in root.iter():
        if local(st.tag) != 'predefinedLocationSet':
            continue
        set_name = ''
        for c in st:
            if local(c.tag) == 'predefinedLocationSetName':
                set_name = first_text(c, 'value')
        for loc in st.iter():
            if local(loc.tag) != 'predefinedLocation' or not loc.get('id'):
                continue
            lid = loc.get('id')
            kind = kind_of(lid, set_name)
            road = first_text(loc, 'roadNumber') or first_text(loc, 'roadName')
            d = first_text(loc, 'referencePointDistance')
            km = round(float(d) / 1000, 1) if re.match(r'^-?\d+(\.\d+)?$', d) else None
            f, t = under(loc, 'from'), under(loc, 'to')
            if kind == 'section' and f is not None and t is not None and coords(f) and coords(t):
                pts = [('start', coords(f)[0]), ('end', coords(t)[0])]
            else:
                c = coords(loc)
                if not c:
                    continue
                pts = [('', c[0])]
            for part, (lat, lon) in pts:
                if not (27 <= lat <= 44.5 and -19 <= lon <= 5):
                    continue
                out.append({'id': lid + (':' + part if part else ''), 'lat': round(lat, 6), 'lon': round(lon, 6),
                            'kind': kind, 'part': part, 'road': road, 'km': km})
    return out


def label(c):
    name = {'fixed': 'Radar fijo', 'cabin': 'Radar fijo', 'redlight': 'Semáforo', 'section': 'Tramo'}[c['kind']]
    if c['kind'] == 'section':
        name += ' (inicio)' if c['part'] == 'start' else ' (fin)'
    where = ' '.join(x for x in [c['road'], ('km %g' % c['km']) if c['km'] is not None else ''] if x)
    return (name + ' ' + where).strip() + ' · DGT'


# ---------------- OpenStreetMap ----------------

def parse_osm(js):
    rows = []
    for e in js.get('elements', []):
        tg = e.get('tags', {})
        lim = None
        m = re.match(r'^\s*(\d{2,3})\s*$', tg.get('maxspeed', ''))
        if m:
            lim = int(m.group(1))
        d = None
        m = re.match(r'^\s*(\d{1,3}(\.\d+)?)\s*$', tg.get('direction', ''))
        if m:
            d = int(float(m.group(1))) % 360
        rows.append(['o%d' % e['id'], round(e['lat'], 6), round(e['lon'], 6), lim, 'España', d])
    return rows


def overpass():
    for u in OVERPASS:
        try:
            js = json.loads(fetch(u, ('data=' + urllib.request.quote(OSM_Q)).encode(), 300))
            rows = parse_osm(js)
            if len(rows) > 500:
                return rows
            log('overpass %s: only %d cameras' % (u, len(rows)))
        except Exception as e:
            log('overpass %s: %s' % (u, e))
    return None


def merge(osm, dgt):
    """The OpenStreetMap rows, then every DGT camera that is not within MERGE_M of one of them."""
    grid = {}
    for r in osm:
        grid.setdefault((round(r[1], 2), round(r[2], 2)), []).append(r)
    rows, dup = list(osm), 0
    for c in dgt:
        near = False
        for dy in (-0.01, 0, 0.01):
            for dx in (-0.01, 0, 0.01):
                for r in grid.get((round(c['lat'] + dy, 2), round(c['lon'] + dx, 2)), []):
                    if dist_m((c['lat'], c['lon']), (r[1], r[2])) <= MERGE_M:
                        near = True
        if near:
            dup += 1
            continue
        rows.append(['d' + hashlib.sha1(c['id'].encode()).hexdigest()[:10], c['lat'], c['lon'], None, label(c), None])
    return rows, dup


# ---------------- the limits OpenStreetMap's roads have ----------------

ES_IMPLICIT = {'es:motorway': 120, 'es:trunk': 100, 'es:rural': 90, 'es:urban': 50, 'es:zone30': 30, 'es:zone20': 20,
               'es:living_street': 20}
NOT_ROADS = {'footway', 'cycleway', 'path', 'pedestrian', 'steps', 'bridleway', 'track', 'service', 'construction',
             'proposed', 'platform', 'corridor'}


def maxspeed(v):
    """km/h from an OSM maxspeed ('80', 'ES:urban'), or None (signals, mph, ranges, 'none')."""
    v = (v or '').strip().lower()
    if re.match(r'^\d{2,3}$', v):
        return int(v)
    return ES_IMPLICIT.get(v)


def seg_dist_m(p, a, b):
    """Metres from point p to segment a-b (lat, lon), on a local flat projection."""
    k = math.cos(math.radians(p[0]))
    ax, ay = (a[1] - p[1]) * k * 111320, (a[0] - p[0]) * 111320
    bx, by = (b[1] - p[1]) * k * 111320, (b[0] - p[0]) * 111320
    dx, dy = bx - ax, by - ay
    t = 0 if dx == dy == 0 else max(0, min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy)))
    return math.hypot(ax + t * dx, ay + t * dy)


def nearest_limit(cam, ways):
    """The limit of the road nearest the camera (within LIMIT_M), from Overpass ways with geometry; or None."""
    best = None
    for w in ways:
        tg = w.get('tags', {})
        lim = maxspeed(tg.get('maxspeed'))
        if lim is None or tg.get('highway') in NOT_ROADS:
            continue
        g = [(n['lat'], n['lon']) for n in w.get('geometry') or [] if n]
        for a, b in zip(g, g[1:]):
            d = seg_dist_m(cam, a, b)
            if d <= LIMIT_M and (best is None or d < best[0]):
                best = (d, lim)
    return best[1] if best else None


def lookup_limits(cams, log=log):
    """{id: limit or None} for [(id, lat, lon)], 20 to a query, until LIMIT_BUDGET_S has passed."""
    out, start = {}, time.time()
    for i in range(0, len(cams), 20):
        if time.time() - start > LIMIT_BUDGET_S:
            log('limits: out of time, %d left for tomorrow' % (len(cams) - i))
            break
        chunk = cams[i:i + 20]
        q = '[out:json][timeout:120];(' + ''.join('way(around:%d,%.6f,%.6f)[highway][maxspeed];' % (LIMIT_M, c[1], c[2])
                                                  for c in chunk) + ');out tags geom;'
        ways = None
        for attempt in range(3):            # a busy Overpass: every server, then again after a pause
            for u in OVERPASS:
                try:
                    ways = json.loads(fetch(u, ('data=' + urllib.request.quote(q)).encode(), 180)).get('elements', [])
                    break
                except Exception as e:
                    log('limits %s: %s' % (u, e))
            if ways is not None:
                break
            time.sleep(20 * (attempt + 1))
        if ways is None:
            continue
        for c in chunk:
            out[c[0]] = nearest_limit((c[1], c[2]), ways)
        time.sleep(1)
    return out


def in_madrid(r):
    return MADRID[0] <= r[1] <= MADRID[2] and MADRID[1] <= r[2] <= MADRID[3]


def fill_limits(rows, cache, today, lookup=lookup_limits):
    """Gives every row without a limit the one its road has in OpenStreetMap, Madrid first; cache keeps what was
    found (and when nothing was) so each camera is looked up once. Returns how many rows got a limit."""
    todo = []
    for r in rows:
        if r[3] is not None:
            continue
        c = cache.get(r[0])
        if c and (c['l'] is not None or (date.fromisoformat(today) - date.fromisoformat(c['t'])).days < LIMIT_RETRY_DAYS):
            continue
        todo.append(r)
    todo.sort(key=lambda r: (not in_madrid(r), r[0]))
    if todo:
        found = lookup([(r[0], r[1], r[2]) for r in todo])
        for k, v in found.items():
            cache[k] = {'l': v, 't': today}
        log('limits: %d looked up (%d in Madrid), %d found' % (len(found), sum(1 for r in todo if in_madrid(r) and r[0] in found),
                                                             sum(1 for v in found.values() if v is not None)))
    n = 0
    for r in rows:
        if r[3] is None and cache.get(r[0], {}).get('l') is not None:
            r[3] = cache[r[0]]['l']
            n += 1
    return n


# ---------------- packs ----------------

def dump(arr):
    return ('[' + ',\n'.join(json.dumps(x, ensure_ascii=False, sort_keys=isinstance(x, dict)) for x in arr) + ']\n').encode('utf-8')


def read_json(p, default):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return default


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(CACHE, exist_ok=True)
    today = date.today().isoformat()
    old_index = read_json(os.path.join(OUT, 'index.json'), {'packs': {}})

    # the other countries, as Zakh294 has them
    index = {'schema': 1, 'checked': today, 'packs': {}}
    try:
        up = json.loads(fetch(UPSTREAM + 'index.json', timeout=60))
        for code, meta in up['packs'].items():
            if code == 'es':
                continue
            f = os.path.join(OUT, code + '.json')
            have = open(f, 'rb').read() if os.path.exists(f) else b''
            if hashlib.sha256(have).hexdigest() != meta.get('sha256'):
                raw = fetch(UPSTREAM + code + '.json', timeout=120)
                if hashlib.sha256(raw).hexdigest() != meta.get('sha256'):
                    log('%s: checksum differs from its index, kept as it was' % code)
                    if code in old_index['packs']:
                        index['packs'][code] = old_index['packs'][code]
                    continue
                open(f, 'wb').write(raw)
                log('%s: updated (%s)' % (code, meta.get('updated')))
            index['packs'][code] = meta
    except Exception as e:
        log('upstream: %s; the other countries kept as they were' % e)
        index['packs'].update({k: v for k, v in old_index['packs'].items() if k != 'es'})

    # Spain: each source, or its copy from the last day it answered
    osm = overpass()
    if osm is None:
        osm = read_json(os.path.join(CACHE, 'osm-es.json'), [])
        log('OpenStreetMap: no answer, %d cameras from the cache' % len(osm))
    else:
        json.dump(osm, open(os.path.join(CACHE, 'osm-es.json'), 'w'), separators=(',', ':'))
        log('OpenStreetMap: %d cameras' % len(osm))
    try:
        dgt = parse_dgt(fetch(DGT, timeout=120))
        if len(dgt) < 200:
            raise ValueError('only %d cameras' % len(dgt))
        json.dump(dgt, open(os.path.join(CACHE, 'dgt-es.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
        log('DGT: %d cameras (%s)' % (len(dgt), ', '.join('%s %d' % (k, sum(1 for c in dgt if c['kind'] == k))
                                                          for k in ('fixed', 'section', 'cabin', 'redlight'))))
    except Exception as e:
        dgt = read_json(os.path.join(CACHE, 'dgt-es.json'), [])
        log('DGT: %s, %d cameras from the cache' % (e, len(dgt)))
    if not osm and not dgt:
        sys.exit('no camera from either source')

    rows, dup = merge(osm, dgt)
    rows.sort(key=lambda r: r[0])
    lim_file = os.path.join(CACHE, 'limits-es.json')
    cache = read_json(lim_file, {})
    filled = fill_limits(rows, cache, today)
    json.dump(dict(sorted(cache.items())), open(lim_file, 'w'), separators=(',', ':'))
    left = [r for r in rows if r[3] is None]
    log('limits: %d cameras got their road\'s limit; %d still without one (%d in Madrid)'
        % (filled, len(left), sum(1 for r in left if in_madrid(r))))
    log('Spain: %d cameras (%d from OpenStreetMap, %d DGT ones it did not have, %d DGT ones it had)'
        % (len(rows), len(osm), len(rows) - len(osm), dup))
    lats, lons = [r[1] for r in rows], [r[2] for r in rows]
    prev = read_json(os.path.join(OUT, 'es.json'), [{}])
    same = prev[1:] == rows
    meta = {'bbox': [min(lats), min(lons), max(lats), max(lons)], 'code': 'es', 'count': len(rows), 'en': 'Spain',
            'fetched': today, 'group': 'eu', 'iso': 'ES', 'legal': 'ok', 'name': 'España', 'uk': 'Іспанія',
            'units': 'kmh', 'updated': prev[0].get('updated', today) if same else today,
            'source': 'DGT (NAP, radares fijos) + OpenStreetMap (Overpass)',
            'license': 'DGT, CC-BY (https://nap.dgt.es/dataset/radares-fijos-dgt); '
                       'OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright)'}
    if same:
        meta['fetched'] = prev[0].get('fetched', today)
    raw = dump([meta] + rows)
    open(os.path.join(OUT, 'es.json'), 'wb').write(raw)
    em = {k: meta[k] for k in meta if k != 'code'}
    em.update({'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()})
    index['packs']['es'] = em
    index['packs'] = dict(sorted(index['packs'].items()))
    open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8').write(json.dumps(index, ensure_ascii=False, indent=1) + '\n')


SAMPLE = b'''<?xml version="1.0" encoding="UTF-8"?>
<d2LogicalModel xmlns="http://datex2.eu/schema/1_0/1_0" modelBaseVersion="1.0"><payloadPublication>
<predefinedLocationSet><predefinedLocationSetName><value>CinemometrosVelocidadMedia</value></predefinedLocationSetName>
<predefinedLocation id="CVM_1"><predefinedLocationName><value>CVM A-4</value></predefinedLocationName>
<predefinedLocation><tpeglinearLocation><to><pointCoordinates><latitude>40.10</latitude><longitude>-3.60</longitude></pointCoordinates></to>
<from><pointCoordinates><latitude>40.00</latitude><longitude>-3.62</longitude></pointCoordinates></from></tpeglinearLocation>
<referencePointLinear><referencePointPrimaryLocation><referencePoint><roadNumber>A-4</roadNumber><referencePointDistance>26600.0</referencePointDistance></referencePoint></referencePointPrimaryLocation></referencePointLinear>
</predefinedLocation></predefinedLocation></predefinedLocationSet>
<predefinedLocationSet><predefinedLocationSetName><value>Cinemometros</value></predefinedLocationSetName>
<predefinedLocation id="GUID_CABINACINEMOMETRO_120364"><predefinedLocation><point><pointCoordinates><latitude>41.5</latitude><longitude>-4.7</longitude></pointCoordinates></point>
<referencePoint><roadNumber>A-62</roadNumber><referencePointDistance>120300</referencePointDistance></referencePoint></predefinedLocation></predefinedLocation>
<predefinedLocation id="GUID_CINEMOMETRO_9"><predefinedLocation><point><pointCoordinates><latitude>40.4168</latitude><longitude>-3.7038</longitude></pointCoordinates></point></predefinedLocation></predefinedLocation>
</predefinedLocationSet></payloadPublication></d2LogicalModel>'''


def test():
    d = parse_dgt(SAMPLE)
    assert [(c['kind'], c['part']) for c in d] == [('section', 'start'), ('section', 'end'), ('cabin', ''), ('fixed', '')], d
    assert d[0]['lat'] == 40.0 and d[1]['lat'] == 40.1 and d[0]['road'] == 'A-4' and d[0]['km'] == 26.6, d[0]
    assert label(d[0]) == 'Tramo (inicio) A-4 km 26.6 · DGT', label(d[0])
    assert label(d[2]) == 'Radar fijo A-62 km 120.3 · DGT', label(d[2])
    osm = [['o1', 40.41685, -3.70385, 50, 'España', 90]]          # ~6 m from GUID_CINEMOMETRO_9
    rows, dup = merge(osm, d)
    assert dup == 1 and len(rows) == 4 and rows[0] == osm[0], rows
    assert parse_osm({'elements': [{'id': 5, 'lat': 1, 'lon': 2, 'tags': {'maxspeed': '80', 'direction': '270'}}]}) == [['o5', 1, 2, 80, 'España', 270]]
    assert maxspeed('80') == 80 and maxspeed('ES:urban') == 50 and maxspeed('signals') is None and maxspeed('50 mph') is None
    ways = [{'tags': {'highway': 'motorway', 'maxspeed': '120'}, 'geometry': [{'lat': 40.0, 'lon': -3.7}, {'lat': 40.001, 'lon': -3.7}]},
            {'tags': {'highway': 'motorway_link', 'maxspeed': '60'}, 'geometry': [{'lat': 40.0005, 'lon': -3.6998}, {'lat': 40.001, 'lon': -3.6997}]},
            {'tags': {'highway': 'service', 'maxspeed': '20'}, 'geometry': [{'lat': 40.0005, 'lon': -3.7}, {'lat': 40.0006, 'lon': -3.7}]}]
    assert nearest_limit((40.0005, -3.70001), ways) == 120          # on the motorway, the slip road 15 m away
    assert nearest_limit((40.0005, -3.6999), ways) == 60            # nearer the slip road
    assert nearest_limit((40.01, -3.7), ways) is None               # no road within LIMIT_M
    rows = [['a', 40.4, -3.7, None, '', None], ['b', 37.0, -5.0, None, '', None], ['c', 40.4, -3.7, 50, '', None],
            ['e', 41.0, -4.0, None, '', None]]
    cache = {'e': {'l': None, 't': '2026-12-01'}}
    asked = []
    def fake(cams):
        asked.extend(c[0] for c in cams)
        return {'a': 50, 'b': None}
    assert fill_limits(rows, cache, '2026-12-08', fake) == 1 and asked == ['a', 'b'], asked   # Madrid first, 'e' too recent
    assert rows[0][3] == 50 and rows[1][3] is None and cache['b'] == {'l': None, 't': '2026-12-08'}
    print('ok')


if __name__ == '__main__':
    test() if '--test' in sys.argv else main()
