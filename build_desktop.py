"""Build both formats without adding any frontend framework or online asset."""
import argparse
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP_NAME = 'Electric Instruments Studio'


def build_command(mode):
    if mode not in ('onedir', 'onefile'):
        raise ValueError('Unknown packaging mode')
    command = [sys.executable, '-m', 'PyInstaller', '--noconfirm', '--clean', '--windowed',
               '--' + mode, '--name', APP_NAME, '--icon', str(ROOT / 'bassline-studio-icon.ico'),
               '--version-file', str(ROOT / 'version_info.txt'),
               '--distpath', str(ROOT / 'dist' / mode), '--workpath', str(ROOT / 'build' / mode),
               '--specpath', str(ROOT / 'build'), '--collect-all', 'webview']
    assets = [ROOT / 'index.html', *sorted(ROOT.glob('*.js')), ROOT / 'studio-redesign.css',
              ROOT / 'bassline-studio-icon.ico', ROOT / 'bassline-studio-icon.png',
              ROOT / 'vendor', ROOT / 'alphatab', ROOT / 'samples']
    if (ROOT / 'WebView2Runtime').is_dir():
        assets.append(ROOT / 'WebView2Runtime')
    for asset in assets:
        if not asset.exists():
            raise FileNotFoundError(asset)
        command.extend(['--add-data', f'{asset};{asset.name if asset.is_dir() else "."}'])
    return [*command, str(ROOT / 'electric_instruments_studio_app.py')]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mode', choices=('onedir', 'onefile'), default='onedir')
    args = parser.parse_args()
    started = time.perf_counter()
    subprocess.run(build_command(args.mode), cwd=ROOT, check=True)
    output = ROOT / 'dist' / args.mode / APP_NAME
    if args.mode == 'onefile':
        output = output.with_suffix('.exe')
    files = [output] if output.is_file() else [p for p in output.rglob('*') if p.is_file()]
    size = sum(path.stat().st_size for path in files)
    print(f'Output: {output}\nSize: {size / 1024**2:.2f} MiB ({len(files)} files)\nElapsed: {time.perf_counter() - started:.2f} s')


if __name__ == '__main__':
    main()
