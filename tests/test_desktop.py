import ctypes
import json
import socket
import threading
import unittest
import uuid
from urllib.error import HTTPError
from urllib.request import urlopen
from unittest.mock import patch

import electric_instruments_studio_app as app


class PortPolicyTests(unittest.TestCase):
    def test_preferred_and_every_conflict_fallback(self):
        unavailable = set()
        for expected in app.PREFERRED_PORTS:
            self.assertEqual(app.select_port(unavailable), expected)
            unavailable.add(expected)
        self.assertEqual(app.select_port(unavailable), 0)

    def test_external_ports_do_not_change_policy(self):
        unavailable = {80, 42002, 42009, 42050}
        self.assertEqual(app.select_port(unavailable), 42001)
        self.assertEqual(unavailable, {80, 42002, 42009, 42050})

    def test_bind_retries_and_holds_socket(self):
        calls = []
        def factory(address, handler):
            calls.append(address)
            if address[1] in (42001, 42010):
                raise OSError(10048, 'occupied')
            return 'bound'
        with patch.object(app, 'LocalHTTPServer', side_effect=factory):
            self.assertEqual(app.bind_local_server(), 'bound')
        self.assertEqual([p for _, p in calls], [42001, 42010, 42011])
        self.assertTrue(all(host == '127.0.0.1' for host, _ in calls))

    def test_all_busy_uses_system_port(self):
        def factory(address, handler):
            if address[1]:
                raise OSError(10048, 'occupied')
            return 'ephemeral'
        with patch.object(app, 'LocalHTTPServer', side_effect=factory):
            self.assertEqual(app.bind_local_server(), 'ephemeral')

    def test_unrelated_bind_error_is_not_swallowed(self):
        with patch.object(app, 'LocalHTTPServer', side_effect=OSError(10049, 'invalid address')):
            with self.assertRaises(OSError):
                app.bind_local_server()

    def test_real_conflict_and_static_assets(self):
        with socket.socket() as occupied:
            occupied.bind(('127.0.0.1', 0))
            port = occupied.getsockname()[1]
            with patch.object(app, 'PREFERRED_PORTS', (port,)):
                server = app.bind_local_server()
            self.assertNotEqual(server.server_port, port)
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                origin = f'http://127.0.0.1:{server.server_port}'
                self.assertIn(b'Electric Instruments Studio', urlopen(origin + '/index.html').read())
                for path in ('/.git/config', '/tests/test_desktop.py', '/samples/'):
                    with self.assertRaises(HTTPError):
                        urlopen(origin + path)
            finally:
                server.shutdown()
                server.server_close()

    @unittest.skipUnless(app.os.name == 'nt', 'Windows named mutex')
    def test_named_mutex_duplicate_and_release(self):
        with patch.object(app, 'MUTEX_NAME', 'Global\\ElectricInstrumentsStudioTest' + uuid.uuid4().hex), patch.object(app.ctypes.windll.user32, 'MessageBoxW') as message:
            first = app.acquire_single_instance()
            self.assertIsNotNone(first)
            try:
                self.assertIsNone(app.acquire_single_instance())
                message.assert_called_once()
            finally:
                first[1](first[0])
            second = app.acquire_single_instance()
            self.assertIsNotNone(second)
            second[1](second[0])

    def test_desktop_api_does_not_expose_window_publicly(self):
        class FakeWindow:
            def __init__(self):
                self.titles = []

            def set_title(self, title):
                self.titles.append(title)

        api = app.DesktopAPI()
        fake = FakeWindow()
        api._window = fake

        public_attrs = [name for name in dir(api) if not name.startswith('_')]
        self.assertEqual(public_attrs, ['set_instrument_title'])
        self.assertFalse(hasattr(api, 'window'))

        api.set_instrument_title('电贝斯')
        api.set_instrument_title('电吉他')
        api.set_instrument_title('ignored')
        self.assertEqual(
            fake.titles,
            [f'{app.APP_NAME} · 电贝斯', f'{app.APP_NAME} · 电吉他'],
        )


if __name__ == '__main__':
    unittest.main()
