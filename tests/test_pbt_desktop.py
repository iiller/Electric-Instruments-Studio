import errno
import http.client
import random
import threading
import unittest

import electric_instruments_studio_app as app


class DesktopPBTTests(unittest.TestCase):
    def test_p10_desktop_api_surface_isolation(self):
        rng = random.Random(1001)
        labels = ['电贝斯', '电吉他', '', 'invalid', 'Guitar', 'Bass', None, 123, '__proto__']
        for _ in range(200):
            class FakeWindow:
                def __init__(self):
                    self.titles = []
                def set_title(self, t):
                    self.titles.append(t)

            api = app.DesktopAPI()
            self.assertEqual([a for a in dir(api) if not a.startswith('_')], ['set_instrument_title'])
            self.assertFalse(hasattr(api, 'window'))
            # Calling before _window is attached must be a safe no-op
            lbl = rng.choice(labels)
            api.set_instrument_title(lbl)

            fake = FakeWindow()
            api._window = fake
            api.set_instrument_title(lbl)
            if lbl in ('电贝斯', '电吉他'):
                self.assertEqual(fake.titles, [f'{app.APP_NAME} · {lbl}'])
            else:
                self.assertEqual(fake.titles, [])

    def test_p11_select_port_total_order(self):
        rng = random.Random(2002)
        for _ in range(200):
            k = rng.randint(0, len(app.PREFERRED_PORTS))
            busy = set(rng.sample(app.PREFERRED_PORTS, k))
            chosen = app.select_port(busy)
            if len(busy) == len(app.PREFERRED_PORTS):
                self.assertEqual(chosen, 0)
            else:
                expected = next(p for p in app.PREFERRED_PORTS if p not in busy)
                self.assertEqual(chosen, expected)
                self.assertNotIn(chosen, busy)

    def test_p12_static_handler_fuzz_get_and_head(self):
        rng = random.Random(3003)
        server = app.LocalHTTPServer(('127.0.0.1', 0), lambda *a, **kw: app.StaticHandler(*a, directory=str(app.ROOT), **kw))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_port
            fuzz_paths = [
                '/', '/index.html', '/studio_state.js', '/studio-redesign.css',
                '/electric_instruments_studio_app.py', '/build_desktop.py',
                '/.git/config', '/.gitignore', '/../README.md', '/%2e%2e/README.md',
                '/tests/test_desktop.py', '/samples/bass-electric/E1.mp3',
                '/nonexistent.js', '/nonexistent.py', '/alphatab/font/Bravura.woff2'
            ]
            for _ in range(60):
                path = rng.choice(fuzz_paths)
                for method in ('GET', 'HEAD'):
                    conn = http.client.HTTPConnection('127.0.0.1', port, timeout=5)
                    conn.request(method, path)
                    status = conn.getresponse().status
                    conn.close()
                    if path in ('/electric_instruments_studio_app.py', '/build_desktop.py', '/.git/config', '/.gitignore', '/../README.md', '/%2e%2e/README.md', '/tests/test_desktop.py', '/nonexistent.py', '/nonexistent.js'):
                        self.assertEqual(status, 404, f'{method} {path} returned {status}')
                    else:
                        self.assertEqual(status, 200, f'{method} {path} returned {status}')
        finally:
            server.shutdown()
            server.server_close()


if __name__ == '__main__':
    unittest.main()
