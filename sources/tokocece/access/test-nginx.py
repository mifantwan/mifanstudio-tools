"""Run the actual snippets against release assets on a temporary loopback port."""
from http.client import HTTPConnection
from pathlib import Path
from shutil import copyfile
from socket import socket
from subprocess import Popen, run
from tempfile import TemporaryDirectory
from time import sleep

access = Path(__file__).resolve().parent
release = access.parents[2] / 'dists/tokocece'
asset = '/assets/tokocece-elements.js'


def request(path='/', host='tokocece.com', **headers):
    conn = HTTPConnection('127.0.0.1', port, timeout=3)
    try:
        conn.request('GET', path, headers={'Host': host, **headers})
        res = conn.getresponse()
        return res.status, res.headers, res.read()
    finally:
        conn.close()


def check():
    for host in ['tokocece.com', 'WWW.TOKOCECE.COM:443', 'a.b.tokocece.com', 'shop.example.org']:
        status, headers, body = request(asset, host, Referer='https://' + host + '/catalog')
        assert status == 200 and body and not headers.get('X-Robots-Tag'), host
    for host in ['eviltokocece.com', 'tokocece.com.example.org', 'example.org',
                 'a.shop.example.org', '127.0.0.1', 'themes.mifan.my.id']:
        assert request(host=host)[0] == 421, host
        assert request(asset, host)[0] == 421, host
    assert request(Referer='https://external.example/')[0] == 200
    for ref in ['https://tokocece.com.example.org/a', 'https://tokocece.com@other.org/',
                'https://other.org/tokocece.com', 'null', 'https://a.shop.example.org/']:
        assert request(asset, Referer=ref)[0] == 403, ref
    for origin in ['null', 'https://other.org', 'https://tokocece.com.other.org',
                   'https://tokocece.com:443.other.org', 'https://tokocece.com/path']:
        assert request(asset, Origin=origin, Referer='https://tokocece.com/')[0] == 403, origin
    origin = 'https://shop.tokocece.com'
    status, headers, _ = request(asset, Origin=origin)
    assert status == 200 and headers['Access-Control-Allow-Origin'] == origin
    assert request(asset, Origin=origin, Referer='https://example.org/')[0] == 403
    for site in ['cross-site', 'same-site', 'none']:
        assert request(asset, **{'Sec-Fetch-Site': site})[0] == 403
    assert request(asset, **{'Sec-Fetch-Site': 'same-origin'})[0] == 200
    for agent in ['HTTrack', 'Cyotek WebCopy', 'WebCopier', 'SiteSucker']:
        assert request(asset, **{'User-Agent': agent})[0] == 403
    for agent in ['Googlebot', 'bingbot']:
        for path in ['/', '/robots.txt', asset]:
            assert request(path, **{'User-Agent': agent})[0] == 200
    assert b'User-agent: *\nAllow: /' in request('/robots.txt')[2]
    for path in ['/assets/entrypoints.json', '/assets/manifest.json', asset + '.map']:
        assert request(path)[0] == 404
    assert any(request('/favicon.ico')[0] == 429 for _ in range(60))
    assert request(asset)[0] == 200
    print('Nginx host, asset, crawler and rate checks passed')


with TemporaryDirectory() as temp:
    root = Path(temp)
    root.chmod(0o755)
    public = root / 'public'
    (public / 'assets').mkdir(parents=True)
    for name in ['robots.txt', 'favicon.ico', asset[1:], 'assets/entrypoints.json', 'assets/manifest.json']:
        copyfile(release / name, public / name)
    (public / (asset[1:] + '.map')).write_text('private')
    folder = root / 'tokocece'
    folder.mkdir()
    for name in ['http.conf', 'server.conf']:
        copyfile(access / name, folder / name)
    (folder / 'hosts.map').write_text((access / 'hosts.map').read_text() + 'shop.example.org 1;\n')
    with socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    (root / 'nginx.conf').write_text(f'''
        daemon off;
        error_log stderr crit;
        pid {root}/test.pid;
        events {{}}
        http {{
            access_log off;
            include tokocece/http.conf;
            server {{
                listen 127.0.0.1:{port};
                root {public};
                include tokocece/server.conf;
                location / {{ return 200 "storefront"; }}
            }}
        }}
    ''')
    args = ['nginx', '-p', temp, '-c', 'nginx.conf']
    run([*args, '-t'], check=True)
    server = Popen(args)
    try:
        for _ in range(100):
            if server.poll() is not None:
                raise RuntimeError('Nginx exited early')
            try:
                request()
                break
            except ConnectionRefusedError:
                sleep(.02)
        check()
    finally:
        server.terminate()
        server.wait(timeout=5)
