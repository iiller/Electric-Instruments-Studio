"""Offline Windows workbench. Bind the server before opening WebView2."""
import ctypes
import errno
import os
import socket
import sys
import threading
from contextlib import ExitStack
from ctypes import wintypes
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(getattr(sys, '_MEIPASS', Path(__file__).resolve().parent))
APP_NAME = 'Electric Instruments Studio'
APP_DATA = Path(os.environ.get('LOCALAPPDATA', Path.home() / 'AppData/Local')) / APP_NAME
MUTEX_NAME = r'Global\ElectricInstrumentsStudioSingleInstance'
PREFERRED_PORTS = (42001, *range(42010, 42050))


def select_port(unavailable=()):
    """Pure policy: preferred origin, ordered fallbacks, then OS allocation."""
    return next((port for port in PREFERRED_PORTS if port not in unavailable), 0)


class LocalHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = False

    def server_bind(self):
        if os.name == 'nt':
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class StaticHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def _is_allowed_request(self):
        path = Path(self.translate_path(self.path)).resolve()
        root = Path(self.directory).resolve()
        allowed = {'.html', '.css', '.js', '.mp3', '.png', '.ico', '.woff', '.woff2', '.otf', '.txt'}
        if path == root:
            self.path = '/index.html'
            return True
        if not path.is_relative_to(root) or any(p.startswith('.') for p in path.relative_to(root).parts) or path.suffix.lower() not in allowed:
            self.send_error(404)
            return False
        return True

    def do_GET(self):
        if self._is_allowed_request():
            super().do_GET()

    def do_HEAD(self):
        if self._is_allowed_request():
            super().do_HEAD()

    def list_directory(self, _path):
        self.send_error(404)
        return None


def bind_local_server(root=ROOT):
    unavailable = set()
    while True:
        port = select_port(unavailable)
        try:
            return LocalHTTPServer(('127.0.0.1', port), partial(StaticHandler, directory=str(root)))
        except OSError as error:
            if port == 0 or error.errno not in (errno.EADDRINUSE, errno.EACCES, 10048, 10013):
                raise
            unavailable.add(port)


def acquire_single_instance():
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.CreateMutexW.argtypes = (ctypes.c_void_p, wintypes.BOOL, wintypes.LPCWSTR)
    kernel.CreateMutexW.restype = wintypes.HANDLE
    kernel.CloseHandle.argtypes = (wintypes.HANDLE,)
    kernel.CloseHandle.restype = wintypes.BOOL
    handle = kernel.CreateMutexW(None, False, MUTEX_NAME)
    if not handle:
        raise ctypes.WinError(ctypes.get_last_error())
    if ctypes.get_last_error() == 183:  # ERROR_ALREADY_EXISTS
        kernel.CloseHandle(handle)
        ctypes.windll.user32.MessageBoxW(None, '工作台已在运行，请切换到已打开的窗口。', APP_NAME, 0x40)
        return None
    return handle, kernel.CloseHandle


class DesktopAPI:
    def __init__(self):
        self._window = None

    def set_instrument_title(self, label):
        if label in ('电贝斯', '电吉他') and self._window is not None:
            self._window.set_title(f'{APP_NAME} · {label}')


def set_window_icons(window, icon_path, cleanup):
    user32 = ctypes.WinDLL("user32", use_last_error=True)
    load_image = user32.LoadImageW
    load_image.argtypes = (
        wintypes.HINSTANCE, wintypes.LPCWSTR, wintypes.UINT,
        ctypes.c_int, ctypes.c_int, wintypes.UINT,
    )
    load_image.restype = wintypes.HICON
    send_message = user32.SendMessageW
    send_message.argtypes = (wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM)
    send_message.restype = ctypes.c_ssize_t
    destroy_icon = user32.DestroyIcon
    destroy_icon.argtypes = (wintypes.HICON,)
    destroy_icon.restype = wintypes.BOOL

    hwnd = window.native.Handle.ToInt64()
    for role, width_metric, height_metric in ((0, 49, 50), (1, 11, 12)):  # ICON_SMALL, ICON_BIG
        width = user32.GetSystemMetrics(width_metric)
        height = user32.GetSystemMetrics(height_metric)
        icon = load_image(None, str(icon_path), 1, width, height, 0x0010)  # IMAGE_ICON, LR_LOADFROMFILE
        if not icon:
            raise ctypes.WinError(ctypes.get_last_error())
        cleanup.callback(destroy_icon, icon)
        send_message(hwnd, 0x0080, role, icon)  # WM_SETICON


def main():
    # Mutex precedes server binding and GUI import; retain handle until GUI exits.
    instance = acquire_single_instance()
    if instance is None:
        return
    with ExitStack() as cleanup:
        handle, close = instance
        cleanup.callback(close, handle)
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID('ElectricInstrumentsStudio.App')
        runtime = ROOT / 'WebView2Runtime'
        if (runtime / 'msedgewebview2.exe').is_file():
            os.environ['WEBVIEW2_BROWSER_EXECUTABLE_FOLDER'] = str(runtime)
        import webview

        server = bind_local_server()
        cleanup.callback(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cleanup.callback(server.shutdown)
        APP_DATA.mkdir(parents=True, exist_ok=True)
        api = DesktopAPI()
        window = webview.create_window(
            APP_NAME, f'http://127.0.0.1:{server.server_port}/index.html', js_api=api,
            width=1440, height=940, min_size=(980, 720),
        )
        api._window = window
        window.events.before_show += lambda: set_window_icons(window, ROOT / 'bassline-studio-icon.ico', cleanup)
        webview.start(icon=str(ROOT / 'bassline-studio-icon.ico'), gui='edgechromium',
                      private_mode=False, storage_path=str(APP_DATA / 'WebView2'))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        ctypes.windll.user32.MessageBoxW(None, f'桌面版启动失败。\n\n{error}', APP_NAME, 0x10)
        raise SystemExit(1)
