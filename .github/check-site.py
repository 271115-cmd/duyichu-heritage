"""Run after building. Check the files that will actually reach the preview."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
import sys

ROOT = Path('dist').resolve()
REQUIRED = 'index.html menu.html tour.html shop.html account.html visit.html reserve.html heritage.html process.html pagefind/pagefind.js duyichu-detail.glb sw.js 404.html zh/index.html zh/menu.html ja/index.html ja/menu.html ko/index.html ko/menu.html de/index.html de/menu.html fr/index.html fr/menu.html es/index.html es/menu.html ru/index.html ru/menu.html'.split()
issues = set()

redirects = {}
if (ROOT / '_redirects').is_file():
    for line in (ROOT / '_redirects').read_text().splitlines():
        fields = line.split()
        if len(fields) >= 2 and fields[0].startswith('/') and fields[1].startswith('/'):
            redirects[fields[0]] = fields[1]

class Page(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page
        self.title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'title':
            self.title = True
        if tag not in ('a', 'link', 'script', 'img', 'video', 'audio', 'source'):
            return
        if tag == 'link' and attrs.get('rel') not in ('stylesheet', 'modulepreload', 'icon', 'manifest', 'preload'):
            return
        for name in ('src', 'poster', 'href'):
            raw = attrs.get(name)
            if not raw or raw.startswith('#'):
                continue
            url = urlsplit(urljoin('/' + self.page, raw))
            if url.scheme or url.netloc or url.path.startswith('/api/'):
                continue
            route = redirects.get(url.path, url.path)
            dest = (ROOT / unquote(route).lstrip('/')).resolve()
            candidates = [dest, dest / 'index.html', Path(str(dest) + '.html')]
            if not any(f.is_relative_to(ROOT) and f.is_file() and f.stat().st_size for f in candidates):
                issues.add(f'{self.page} links to missing file {url.path}')

for route in REQUIRED:
    if not (ROOT / route).is_file():
        issues.add('Missing ' + route)

pages = sorted(ROOT.rglob('*.html'))
for path in pages:
    page = Page(path.relative_to(ROOT).as_posix())
    page.feed(path.read_text(encoding='utf-8'))
    page.close()
    if not page.title:
        issues.add(f'{page.page} has no title')

for path in ROOT.rglob('*'):
    if path.is_symlink() or path.name in ('_worker.js', '_routes.json', '.dev.vars') or path.name.startswith('.env'):
        issues.add('Unexpected preview file ' + str(path.relative_to(ROOT)))
    if path.is_file() and path.stat().st_size > 25 * 1024 * 1024:
        issues.add('Over 25 MiB ' + str(path.relative_to(ROOT)))

if issues:
    sys.exit('\n'.join(sorted(issues)))
print(f'Checked {len(pages)} HTML files, required routes and local assets.')
