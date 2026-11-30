"""Real WebView2 DOM/audio integration; uses a temporary profile, never user settings."""
import json
import sys
import threading
import traceback
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import electric_instruments_studio_app as app
import webview


class InstrumentedHandler(app.StaticHandler):
    def do_GET(self):
        if self.path == '/index.html':
            html = (app.ROOT / 'index.html').read_text(encoding='utf-8').replace('<head>', '''<head><script>
              window.testErrors=[];
              addEventListener('error', e => testErrors.push(e.message));
              addEventListener('unhandledrejection', e => testErrors.push(String(e.reason)));
            </script>''')
            data = html.encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()


def main():
    errors = []
    server = app.LocalHTTPServer(('127.0.0.1', 0), partial(InstrumentedHandler, directory=str(app.ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with TemporaryDirectory(prefix='electric-studio-test-') as profile:
        window = webview.create_window('Electric Instruments Studio · integration test', f'http://127.0.0.1:{server.server_port}/index.html', width=1440, height=940)
        finished = threading.Event()

        def execute():
            try:
                result = window.evaluate_js("JSON.stringify({errors:testErrors, profile:window.InstrumentProfile?.id, panels:document.querySelectorAll('[data-panel-id]').length})")
                snapshot = json.loads(result)
                print('BOOT', json.dumps(snapshot, ensure_ascii=False), flush=True)
                assert not snapshot['errors'], snapshot['errors']
                script = (Path(__file__).parent / 'webview_checks.js').read_text(encoding='utf-8')
                values = []
                window.evaluate_js(script, callback=lambda value: (values.append(value), finished.set()))
                if not finished.wait(45):
                    raise TimeoutError('WebView2 integration timed out')
                assert values[0].get('ok'), values[0]
                print('WEBVIEW', json.dumps(values[0], ensure_ascii=False), flush=True)
            except Exception:
                errors.append(traceback.format_exc())
                print(errors[-1], flush=True)
            finally:
                window.destroy()

        window.events.loaded += execute
        try:
            webview.start(gui='edgechromium', private_mode=True, storage_path=profile)
        finally:
            server.shutdown()
            server.server_close()
    return 1 if errors else 0


if __name__ == '__main__':
    raise SystemExit(main())
