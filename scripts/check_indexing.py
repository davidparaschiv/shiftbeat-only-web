#!/usr/bin/env python3
"""Validate static indexing files; --live also checks public GET/HEAD and redirects."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import sys
import urllib.parse
import urllib.request
import urllib.robotparser
import xml.etree.ElementTree as ET

NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'


def require(condition, message):
    if not condition:
        raise ValueError(message)


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.canonicals = []
        self.refresh = []
        self.noindex = False
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and 'canonical' in attrs.get('rel', '').lower().split():
            self.canonicals.append(attrs.get('href'))
        if tag == 'meta' and attrs.get('name', '').lower() in ('robots', 'googlebot'):
            self.noindex |= any(value in attrs.get('content', '').lower()
                                for value in ('noindex', 'none'))
        if tag == 'meta' and attrs.get('http-equiv', '').lower() == 'refresh':
            self.refresh.append(attrs.get('content', ''))


def check_files(root, origin):
    require((root / 'CNAME').read_text().strip() == urllib.parse.urlsplit(origin).hostname,
            'CNAME mismatch')
    robots = (root / 'robots.txt').read_text(encoding='utf-8')
    directives = []
    for line in robots.splitlines():
        line = line.split('#', 1)[0].strip()
        if line:
            require(':' in line, 'Invalid robots directive')
            name, value = line.split(':', 1)
            require(name.lower() in ('user-agent', 'allow', 'disallow', 'sitemap'),
                    f'Unsupported robots directive: {name}')
            directives.append((name.lower(), value.strip()))
    require(directives == [('user-agent', '*'), ('allow', '/'),
                           ('sitemap', origin + '/sitemap.xml')], 'Unexpected crawler rules')
    crawler = urllib.robotparser.RobotFileParser()
    crawler.parse(robots.splitlines())
    sitemap = ET.parse(root / 'sitemap.xml').getroot()
    require(sitemap.tag == NS + 'urlset', 'Wrong sitemap namespace/root')
    urls = []
    for entry in sitemap:
        require(entry.tag == NS + 'url' and len(entry) == 1 and entry[0].tag == NS + 'loc',
                'Sitemap must contain only url/loc; no invented dates or optional settings')
        urls.append(entry[0].text)
    expected = {}
    for source in sorted(root.rglob('*.html')):
        page = Page(source.read_text(encoding='utf-8'))
        require(len(page.canonicals) == 1, f'{source.name}: expected one canonical')
        relative = source.relative_to(root).as_posix()
        path = '/' + relative
        if source.name == 'index.html':
            path = path[:-len('index.html')]
        url = origin + path
        if page.refresh:
            target = page.canonicals[0]
            parsed = urllib.parse.urlsplit(target)
            require(parsed.scheme == 'https' and parsed.hostname and target != url
                    and page.refresh == [f'0; url={target}'],
                    f'{relative}: expected an instant redirect to its HTTPS canonical')
            require(crawler.can_fetch('Googlebot', url), f'Crawler blocked: {path}')
            continue
        require(page.canonicals == [url], f'{source.name}: canonical mismatch')
        if not page.noindex:
            expected[url] = relative
    require(set(urls) == set(expected) and len(urls) == len(expected),
            'Sitemap must match all existing indexable pages, without duplicates')
    resource_paths = [
        '/' + resource.relative_to(root).as_posix()
        for resource in sorted(root.glob('*')) + sorted((root / 'assets').rglob('*'))
        if resource.is_file() and resource.suffix in ('.css', '.js', '.png', '.svg', '.webp')
    ]
    for url in [*urls, *(origin + path for path in resource_paths)]:
        require(crawler.can_fetch('Googlebot', url), f'Crawler blocked: {url}')
    print(f'PASS local: robots rules, XML namespace, {len(urls)} canonical pages, public resources.')
    return expected


def fetch(url, method):
    request = urllib.request.Request(url, method=method, headers={'User-Agent': 'StaticSite-Indexing-Check/1.0'})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.status, response.url, response.headers, response.read() if method == 'GET' else b''


def check_live(root, pages, origin):
    files = {'/robots.txt': ('robots.txt', 'text/plain'),
             '/sitemap.xml': ('sitemap.xml', 'application/xml')}
    files.update({urllib.parse.urlsplit(url).path: (name, 'text/html')
                  for url, name in pages.items()})
    for path, (filename, mime) in files.items():
        for method in ('GET', 'HEAD'):
            status, final, headers, body = fetch(origin + path, method)
            require(status == 200 and final == origin + path, f'{method} {path}: status/URL mismatch')
            require(headers.get_content_type() == mime, f'{method} {path}: expected {mime}')
            require('noindex' not in headers.get('X-Robots-Tag', '').lower(), f'{path}: noindex header')
            if method == 'GET':
                require(body == (root / filename).read_bytes(), f'{path}: live differs from release')
            print(f'PASS live: {method} {path} 200 {mime}')
    host = urllib.parse.urlsplit(origin).hostname
    for variant in (f'http://{host}', f'http://www.{host}', f'https://www.{host}'):
        for path in [urllib.parse.urlsplit(url).path for url in pages]:
            for method in ('GET', 'HEAD'):
                status, final, _, _ = fetch(variant + path, method)
                require(status == 200 and final == origin + path,
                        f'{method} {variant + path}: redirect must preserve path and use canonical host')
        print(f'PASS live: GET/HEAD {variant} redirects home/terms to canonical HTTPS URLs.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--live', action='store_true')
    args = parser.parse_args()
    try:
        origin = 'https://shift-beat.com'
        pages = check_files(args.root, origin)
        if args.live:
            check_live(args.root, pages, origin)
    except (OSError, ValueError, ET.ParseError) as error:
        print(f'FAIL indexing: {error}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
