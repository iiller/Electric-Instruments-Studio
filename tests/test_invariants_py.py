import errno
import http.client
import threading
import unittest
from pathlib import Path

import electric_instruments_studio_app as app


class InvariantTests(unittest.TestCase):
    def test_i3_static_handler_get_and_head_symmetry(self):
        server = app.LocalHTTPServer(('127.0.0.1', 0), lambda *a, **kw: app.StaticHandler(*a, directory=str(app.ROOT), **kw))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_port
            for path in ('/', '/index.html', '/electric_instruments_studio_app.py', '/.git/config', '/../README.md'):
                conn = http.client.HTTPConnection('127.0.0.1', port, timeout=5)
                conn.request('GET', path)
                get_status = conn.getresponse().status
                conn.close()

                conn = http.client.HTTPConnection('127.0.0.1', port, timeout=5)
                conn.request('HEAD', path)
                head_status = conn.getresponse().status
                conn.close()

                self.assertEqual(get_status, head_status, f'GET/HEAD mismatch on {path}: GET={get_status}, HEAD={head_status}')
                if path in ('/', '/index.html'):
                    self.assertEqual(head_status, 200)
                else:
                    self.assertEqual(head_status, 404, f'Sensitive path {path} leaked via HEAD/GET: {head_status}')
        finally:
            server.shutdown()
            server.server_close()

    def test_i7_port_selection_total_order_and_uniqueness(self):
        ports = app.PREFERRED_PORTS
        self.assertEqual(len(ports), 41)
        self.assertEqual(len(set(ports)), 41)
        self.assertEqual(ports[0], 42001)
        self.assertEqual(ports[1:], tuple(range(42010, 42050)))
        for idx in range(len(ports)):
            self.assertEqual(app.select_port(set(ports[:idx])), ports[idx])
        self.assertEqual(app.select_port(set(ports)), 0)


if __name__ == '__main__':
    unittest.main()
