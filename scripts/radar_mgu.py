#!/usr/bin/env python3
"""MGU 雷达: busca en GitHub las fuentes de MGU Store (repos con mgu-repo.json) y apps de iDrive 7/8, y anota lo nuevo.

    python3 scripts/radar_mgu.py              # actualiza radar/estado.json, radar/README.md, radar/cambios.md
    python3 scripts/radar_mgu.py --dry        # solo muestra los cambios

Token: GITHUB_TOKEN (o RADAR_TOKEN, un token personal de solo lectura, si el de Actions no puede buscar código).
Lo ejecuta cada día .github/workflows/mgu-radar.yml, que abre un issue en este repo cuando hay algo nuevo.
Solo lee repos públicos; no instala ni descarga nada que se ejecute.
"""
import datetime
import fnmatch
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'radar')
STATE = os.path.join(OUT, 'estado.json')
API = 'https://api.github.com'
SELF = '46Wen/apps'

# repos found by name or description (keywords that MGU / iDrive custom-app projects use)
REPO_QUERIES = ['mgu store', 'mgu-store', 'mgu apps', 'mgu-apps', 'idrive7', 'idrive 7 apps', 'idrive8 apps',
                'idrive-apps', 'topic:idrive7', 'topic:mgu', 'bmw mgu', 'mgu-repo']
# catalogues that list other sources (their components' "source" fields)
CATALOGUES = [('JackieZ123430/MGU-CN-XIAOBAI', 'catalog.json')]
MAX_REPOS = 400


class GH:
    def __init__(self):
        self.token = os.environ.get('RADAR_TOKEN') or os.environ.get('GITHUB_TOKEN') or os.environ.get('GH_TOKEN')
        self.calls = 0

    def get(self, url, raw=False, tries=3):
        if not url.startswith('http'):
            url = API + url
        h = {'Accept': 'application/vnd.github.raw' if raw else 'application/vnd.github+json',
             'User-Agent': 'mgu-radar', 'X-GitHub-Api-Version': '2022-11-28'}
        if self.token:
            h['Authorization'] = 'Bearer ' + self.token
        for i in range(tries):
            self.calls += 1
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=30) as r:
                    data = r.read()
                    return data.decode('utf-8', 'replace') if raw else json.loads(data)
            except urllib.error.HTTPError as e:
                limited = e.code == 429 or e.headers.get('Retry-After') or e.headers.get('X-RateLimit-Remaining') == '0'
                if limited and i < tries - 1:
                    reset = e.headers.get('Retry-After') or ''
                    if not reset and e.headers.get('X-RateLimit-Reset'):
                        reset = str(max(1, int(e.headers['X-RateLimit-Reset']) - int(time.time()) + 1))
                    wait = min(int(reset or 20), 90)
                    print('  rate limit: %d s' % wait, file=sys.stderr)
                    time.sleep(wait)
                    continue
                if e.code == 404:
                    return None
                raise
            except (urllib.error.URLError, TimeoutError):
                if i == tries - 1:
                    raise
                time.sleep(3)
        return None


def norm(full):
    return full.strip().strip('/').lower()


def repo_of(url):
    """'https://github.com/a/b/tree/x' -> 'a/b'"""
    if not url or 'github.com/' not in url:
        return None
    p = url.split('github.com/', 1)[1].split('/')
    return (p[0] + '/' + p[1]).replace('.git', '') if len(p) >= 2 and p[0] and p[1] else None


def discover(gh, notes):
    found = {}   # repo -> {'paths': set(), 'how': set()}

    def add(full, how, path=None, meta=None):
        if not full:
            return
        f = found.setdefault(norm(full), {'name': full, 'paths': set(), 'how': set(), 'meta': None})
        f['how'].add(how)
        if meta and not f['meta']:
            f['meta'] = meta
        if path:
            f['paths'].add(path)

    # 1. every repo with an mgu-repo.json: an MGU Store source (code search, at most 1000 results)
    try:
        for page in range(1, 11):
            r = gh.get('/search/code?q=' + urllib.parse.quote('filename:mgu-repo.json') + '&per_page=100&page=%d' % page)
            items = (r or {}).get('items') or []
            for it in items:
                add(it['repository']['full_name'], 'mgu-repo.json', it['path'])
            if len(items) < 100:
                break
            time.sleep(7)   # code search: 10 a minute
    except urllib.error.HTTPError as e:
        notes.append('búsqueda de código no disponible (%s): ponga un secreto RADAR_TOKEN' % e.code)
    # 2. repos by keyword, the recently updated first
    for q in REPO_QUERIES:
        try:
            r = gh.get('/search/repositories?q=' + urllib.parse.quote(q) + '&sort=updated&order=desc&per_page=100')
        except urllib.error.HTTPError as e:
            notes.append('búsqueda "%s": %s' % (q, e.code))
            continue
        for it in (r or {}).get('items') or []:
            add(it['full_name'], 'nombre', meta=it)
        print('  "%s": %d' % (q, len((r or {}).get('items') or [])), file=sys.stderr, flush=True)
        time.sleep(2)
    # 3. the sources other catalogues list
    for repo, path in CATALOGUES:
        add(repo, 'catálogo', None)
        try:
            text = gh.get('/repos/%s/contents/%s' % (repo, path), raw=True)
            for c in (json.loads(text or '{}').get('components') or []):
                add(repo_of(c.get('source')), 'catálogo ' + repo.split('/')[0])
        except (urllib.error.HTTPError, ValueError) as e:
            notes.append('catálogo %s: %s' % (repo, e))
    return found


def text_of(v):
    if isinstance(v, dict):   # {"en": ..., "zh-CN": ...}
        v = v.get('es') or v.get('en') or v.get('zh-CN') or next(iter(v.values()), '')
    return ' '.join(str(v or '').split())


def entry(c, kind):
    return {'kind': c.get('kind') or kind, 'version': str(c.get('version') or ''),
            'title': text_of(c.get('title') or c.get('name') or c.get('id'))[:80],
            'description': text_of(c.get('description'))[:200]}


def globbed(gh, full, branch, doc, prev):
    """the glob form of mgu-repo.json ("apps": {"path": "apps/*", "manifest": "app.json", "exclude": [...]}): each
    folder's manifest, from the repo's tree; a manifest whose blob did not change since the last run is not read again"""
    specs = [(k, v) for k, v in doc.items() if isinstance(v, dict) and v.get('path')]
    # listed components with a folder but no version in the list: the version is in the folder's manifest
    listed = [c for k in ('components', 'apps', 'tools') for c in (doc.get(k) if isinstance(doc.get(k), list) else [])
              if isinstance(c, dict) and c.get('id') and c.get('path') and not c.get('version')]
    out = {}
    if not specs and not listed:
        return out
    tree = gh.get('/repos/%s/git/trees/%s?recursive=1' % (full, urllib.parse.quote(branch or 'HEAD')))
    blobs = {t['path']: t['sha'] for t in (tree or {}).get('tree') or [] if t.get('type') == 'blob'}
    old = {c.get('manifest'): (cid, c) for cid, c in (prev or {}).items() if c.get('manifest')}
    def read(p, sha, kind, fallback_id, base):
        if p in old and old[p][1].get('sha') == sha:
            out[old[p][0]] = old[p][1]
            return
        try:
            c = json.loads(gh.get('/repos/%s/contents/%s?ref=%s' % (full, urllib.parse.quote(p), urllib.parse.quote(branch or 'HEAD')), raw=True) or '{}')
        except (ValueError, urllib.error.HTTPError):
            return
        e = entry(dict(c, **{k: v for k, v in (base or {}).items() if v}), kind)   # the list's own title and kind first
        e['manifest'], e['sha'] = p, sha
        out[str((base or {}).get('id') or c.get('id') or fallback_id)] = e

    for c in listed:
        d = c['path'].strip('/')
        kind = c.get('kind') or 'app'
        for man in (['component.json', 'app.json'] if kind == 'tool' else ['app.json', 'component.json']):
            if d + '/' + man in blobs:
                read(d + '/' + man, blobs[d + '/' + man], kind, c['id'], c)
                break
    for key, spec in specs:
        pats = spec['path'] if isinstance(spec['path'], list) else [spec['path']]
        man = spec.get('manifest') or ('component.json' if key == 'tools' else 'app.json')
        skip = set(spec.get('exclude') or [])
        for p, sha in sorted(blobs.items()):
            d = os.path.dirname(p)
            if os.path.basename(p) != man or os.path.basename(d) in skip or not any(fnmatch.fnmatch(d, x) for x in pats):
                continue
            read(p, sha, 'tool' if key == 'tools' else 'app', os.path.basename(d), None)
    return out


def components(doc):
    """mgu-repo.json's listed components -> {id: {kind, version, title, description}}"""
    out = {}
    if not isinstance(doc, dict):
        return out
    lists = [doc.get('components'), doc.get('apps'), doc.get('tools')]
    for lst in lists:
        for c in lst if isinstance(lst, list) else []:
            if isinstance(c, dict) and c.get('id'):
                out[str(c['id'])] = entry(c, 'tool' if lst is doc.get('tools') else 'app')
    return out


def inspect(gh, key, f, prev):
    meta = f.get('meta')
    if meta and not relevant({'source': False, 'repo': meta['full_name'], 'description': meta.get('description') or ''}) \
            and 'mgu-repo.json' not in f['how']:
        return None   # found by keyword only, nothing MGU / iDrive in its name or description: not even read
    meta = meta or gh.get('/repos/' + f['name'])
    if not meta:
        return None
    full = meta['full_name']
    info = {'repo': full, 'url': meta['html_url'], 'description': ' '.join((meta.get('description') or '').split())[:200],
            'stars': meta.get('stargazers_count', 0), 'pushed': meta.get('pushed_at'), 'fork': bool(meta.get('fork')),
            'archived': bool(meta.get('archived')), 'branch': meta.get('default_branch'), 'how': sorted(f['how']),
            'source': False, 'components': {}}
    # MGU Store reads mgu-repo.json at the root; one found elsewhere (a monorepo) is read too
    for path in ['mgu-repo.json'] + sorted(p for p in f['paths'] if p != 'mgu-repo.json'):
        text = gh.get('/repos/%s/contents/%s' % (full, urllib.parse.quote(path)), raw=True)
        if not text:
            continue
        try:
            doc = json.loads(text)
        except ValueError:
            continue
        comps = components(doc)
        comps.update(globbed(gh, full, info['branch'], doc, (prev or {}).get('components')))
        info['source'] = True
        info['path'] = path
        info['components'].update(comps)
        break
    return info


def relevant(info):
    if info['source']:
        return True
    text = (info['repo'] + ' ' + info['description']).lower()
    return any(k in text for k in ('mgu', 'idrive', 'i-drive', 'bmw'))


def diff(old, new):
    ch = {'fuentes': [], 'apps': [], 'versiones': [], 'quitadas': [], 'candidatos': []}
    for k, n in new.items():
        o = old.get(k)
        if o is None:
            (ch['fuentes'] if n['source'] else ch['candidatos']).append(n)
            if n['source']:
                for cid, c in sorted(n['components'].items()):
                    ch['apps'].append((n, cid, c))
            continue
        if n['source'] and not o.get('source'):
            ch['fuentes'].append(n)
        oc = o.get('components') or {}
        for cid, c in sorted(n['components'].items()):
            if cid not in oc:
                ch['apps'].append((n, cid, c))
            elif c['version'] and c['version'] != oc[cid].get('version'):
                ch['versiones'].append((n, cid, oc[cid].get('version'), c))
        for cid in sorted(set(oc) - set(n['components'])):
            ch['quitadas'].append((n, cid, oc[cid]))
    return ch


def esc(s):
    return str(s).replace('|', '\\|').replace('\n', ' ')


def changes_md(ch, first):
    if first:
        return ''
    out = []
    if ch['fuentes']:
        out.append('## 新的商店源 (%d)\n' % len(ch['fuentes']))
        for n in ch['fuentes']:
            out.append('- [%s](%s) ★%d · %d 个组件 · %s' % (n['repo'], n['url'], n['stars'], len(n['components']), esc(n['description']) or '—'))
        out.append('')
    apps = [a for a in ch['apps'] if a[2]['kind'] != 'tool']
    tools = [a for a in ch['apps'] if a[2]['kind'] == 'tool']
    if apps:
        out.append('## 新的 App (%d)\n' % len(apps))
        out.append('| App | 版本 | 来源 | 说明 |\n|---|---|---|---|')
        for n, cid, c in apps:
            out.append('| **%s** `%s` | %s | [%s](%s) | %s |' % (esc(c['title']), cid, c['version'], n['repo'], n['url'], esc(c['description'])))
        out.append('')
    if tools:
        out.append('## 新的后台组件 (%d)\n' % len(tools))
        for n, cid, c in tools:
            out.append('- **%s** `%s` %s · [%s](%s) · %s' % (esc(c['title']), cid, c['version'], n['repo'], n['url'], esc(c['description'])))
        out.append('')
    if ch['versiones']:
        out.append('## 更新 (%d)\n' % len(ch['versiones']))
        out.append('| App | 旧 → 新 | 来源 |\n|---|---|---|')
        for n, cid, ov, c in ch['versiones']:
            out.append('| %s `%s` | %s → **%s** | [%s](%s) |' % (esc(c['title']), cid, ov or '?', c['version'], n['repo'], n['url']))
        out.append('')
    if ch['quitadas']:
        out.append('## 被移除 (%d)\n' % len(ch['quitadas']))
        for n, cid, c in ch['quitadas']:
            out.append('- %s `%s` · %s' % (esc(c.get('title') or cid), cid, n['repo']))
        out.append('')
    if ch['candidatos']:
        out.append('## 可能相关的新仓库（还没有 mgu-repo.json）(%d)\n' % len(ch['candidatos']))
        for n in ch['candidatos']:
            out.append('- [%s](%s) ★%d · %s' % (n['repo'], n['url'], n['stars'], esc(n['description']) or '—'))
        out.append('')
    return '\n'.join(out)


def readme_md(state, when, notes):
    srcs = sorted((s for s in state.values() if s['source']), key=lambda s: s.get('pushed') or '', reverse=True)
    others = sorted((s for s in state.values() if not s['source']), key=lambda s: s.get('pushed') or '', reverse=True)
    napps = sum(1 for s in srcs for c in s['components'].values() if c['kind'] != 'tool')
    out = ['# MGU 雷达', '',
           '每天自动搜索 GitHub 上的 MGU Store 商店源（有 `mgu-repo.json` 的仓库）和 iDrive 相关仓库。'
           '有新东西时会在本仓库开一个 issue。最近一次：%s。' % when, '',
           '共 **%d** 个商店源、**%d** 个 App。最新变化见 [cambios.md](cambios.md)。' % (len(srcs), napps), '']
    if notes:
        out += ['> ' + '; '.join(notes), '']
    out += ['## 商店源（最近更新的在前）', '', '| 仓库 | 最近更新 | ★ | App | 组件 |', '|---|---|---|---|---|']
    for s in srcs:
        apps = sorted(c['title'] for c in s['components'].values() if c['kind'] != 'tool')
        flag = (' (fork)' if s['fork'] else '') + (' (archived)' if s['archived'] else '')
        out.append('| [%s](%s)%s | %s | %d | %d | %s |' % (s['repo'], s['url'], flag, (s.get('pushed') or '')[:10], s['stars'],
                                                         len(apps), esc(', '.join(apps)[:300]) or '—'))
    out += ['', '## 其他相关仓库（没有 mgu-repo.json）', '']
    for s in others[:150]:
        out.append('- [%s](%s) · %s · ★%d · %s' % (s['repo'], s['url'], (s.get('pushed') or '')[:10], s['stars'], esc(s['description']) or '—'))
    return '\n'.join(out) + '\n'


def main():
    dry = '--dry' in sys.argv
    gh = GH()
    notes = []
    try:
        with open(STATE, encoding='utf-8') as fh:
            old = json.load(fh).get('repos', {})
    except (OSError, ValueError):
        old = {}
    first = not old
    found = discover(gh, notes)
    print('candidatos: %d (%d llamadas)' % (len(found), gh.calls), file=sys.stderr, flush=True)
    # the ones with mgu-repo.json first, then the rest by name
    order = sorted(found, key=lambda k: ('mgu-repo.json' not in found[k]['how'], k))[:MAX_REPOS]
    new = {}
    for i, k in enumerate(order):
        if i % 50 == 0:
            print('  %d/%d (%d llamadas)' % (i, len(order), gh.calls), file=sys.stderr, flush=True)
        if k == norm(SELF):
            continue
        try:
            info = inspect(gh, k, found[k], old.get(k))
        except urllib.error.HTTPError as e:
            notes.append('%s: %s' % (k, e.code))
            continue
        if not info or not relevant(info):
            continue
        prev = old.get(norm(info['repo']))
        info['first_seen'] = (prev or {}).get('first_seen') or datetime.date.today().isoformat()
        new[norm(info['repo'])] = info
    # a repo not found this time (search hiccup) is kept as it was: never reported as new again
    for k, o in old.items():
        new.setdefault(k, o)
    ch = diff(old, new)
    md = changes_md(ch, first)
    when = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
    print('llamadas a la API: %d; fuentes %d; nuevas fuentes %d, apps %d, versiones %d' % (
        gh.calls, sum(1 for s in new.values() if s['source']), len(ch['fuentes']), len(ch['apps']), len(ch['versiones'])), file=sys.stderr)
    if dry:
        print(md or '(sin cambios)')
        return
    os.makedirs(OUT, exist_ok=True)
    with open(STATE, 'w', encoding='utf-8') as fh:
        json.dump({'updated': when, 'repos': new}, fh, ensure_ascii=False, indent=1, sort_keys=True)
        fh.write('\n')
    with open(os.path.join(OUT, 'README.md'), 'w', encoding='utf-8') as fh:
        fh.write(readme_md(new, when, notes))
    with open(os.path.join(OUT, 'cambios.md'), 'w', encoding='utf-8') as fh:
        fh.write(('# %s\n\n' % when) + (md or ('第一次运行：已记录现有的一切，下次起只报新的。\n' if first else '没有新变化。\n')))
    # for the workflow: the issue's body, only when something changed
    body = os.environ.get('RADAR_ISSUE_FILE')
    if body and md:
        with open(body, 'w', encoding='utf-8') as fh:
            fh.write(md + '\n\n—— 完整列表：[radar/README.md](https://github.com/46Wen/apps/blob/main/radar/README.md)\n')


if __name__ == '__main__':
    main()
