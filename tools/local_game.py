"""Run Galaxy on loopback with local fixtures and no PHP or external map requests."""
import argparse
import json
import mimetypes
import os
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit
import zlib

ROOT = Path(__file__).resolve().parents[1]
STATIC = {'.js', '.css', '.html', '.woff2', '.svg', '.json', '.wasm', '.png', '.jpg',
          '.jpeg', '.gif', '.webp', '.ktx2', '.glb', '.gltf', '.bin', '.xml', '.hdr', '.basis'}


def tile():
    """One 256 px tile keeps the viewer working without online imagery."""
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))
    pixels = (b'\0' + b'\x10\x65\x70' * 256) * 256
    header = struct.pack('>IIBBBBB', 256, 256, 8, 2, 0, 0, 0)
    return (bytes.fromhex('89504e470d0a1a0a') + chunk(b'IHDR', header)
            + chunk(b'IDAT', zlib.compress(pixels)) + chunk(b'IEND', b''))


def catalog(count):
    scenarios = json.loads((ROOT / 'config/quick-scenarios.json').read_text(encoding='utf-8'))['scenarios']
    items = [{k: s['restaurant'][k] for k in ('id', 'slug', 'name', 'geo')} for s in scenarios]
    for i in range(count - len(items)):
        items.append(dict(id=8000+i, slug=f'prueba-{i}', name=f'Z Prueba {i:03}',
                          geo=dict(lat=20.82+(i//20)*0.004, lng=-86.92+(i%20)*0.003)))
    return json.dumps(dict(count=len(items), with_geo=len(items), items=items)).encode()


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *_):
        pass

    def do_GET(self):
        key = unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
        if key == 'api/establishments.php':
            data, mime = self.server.catalog, 'application/json'
        elif key.startswith('tiles/'):
            data, mime = self.server.tile, 'image/png'
        else:
            file = (ROOT / key).resolve()
            if (not file.is_relative_to(ROOT) or file.suffix not in STATIC or not file.is_file()
                    or any(p.startswith('.') for p in file.relative_to(ROOT).parts)):
                self.send_error(404)
                return
            data = file.read_bytes()
            mime = {'.js': 'text/javascript', '.wasm': 'application/wasm'}.get(file.suffix)
            mime = mime or mimetypes.guess_type(key)[0] or 'application/octet-stream'
            if key == 'geo.js':
                data = data.replace(b'https://tile.openstreetmap.org/', (self.server.origin + '/tiles/').encode())
        self.send_response(200)
        self.send_header('Content-Type', mime + ('; charset=utf-8' if mime.startswith('text/') else ''))
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Security-Policy', self.server.csp)
        self.end_headers()
        try:
            self.wfile.write(data)
        except (ConnectionResetError, BrokenPipeError):
            pass


def check(server):
    if not os.getenv('CHROME_BIN'):
        raise SystemExit('Set CHROME_BIN to the Chromium executable for --check.')
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with tempfile.TemporaryDirectory() as temp:
            env = dict(os.environ, RPM_ORIGIN=server.origin, RPM_BOOT_URL=server.origin, RPM_BROWSER_QA_DIR=temp)
            for gate in ('boot', 'release', 'timing'):
                subprocess.run(['node', f'tools/browser_{gate}_gate.mjs'], cwd=ROOT,
                               env=env, check=True, timeout=300)
    finally:
        server.shutdown()
        thread.join()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=None)
    parser.add_argument('--count', type=int, choices=(2, 222), default=2)
    parser.add_argument('--check', action='store_true', help='Run Chromium checks and exit')
    args = parser.parse_args()
    port = args.port if args.port is not None else (0 if args.check else 57980)
    ThreadingHTTPServer.request_queue_size = 100
    with ThreadingHTTPServer(('127.0.0.1', port), Handler) as server:
        server.origin = f'http://127.0.0.1:{server.server_port}'
        server.catalog = catalog(args.count)
        server.tile = tile()
        policy = re.search(r'Content-Security-Policy "([^"]+)"', (ROOT / '.htaccess').read_text()).group(1)
        server.csp = re.sub(' https://[^ ;]+', '', policy)
        print('Galaxy RC01 | ' + server.origin + ' | Catálogo local', flush=True)
        if args.check:
            check(server)
        else:
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == '__main__':
    main()
