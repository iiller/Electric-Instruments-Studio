"""Verify both built PEs and every packaged asset against the project sources."""
import hashlib
from pathlib import Path

import pefile
from PyInstaller.archive.readers import CArchiveReader

ROOT = Path(__file__).resolve().parents[1]
NAME = 'Electric Instruments Studio'


def main():
    expected_version = {
        'ProductName': NAME,
        'FileDescription': NAME + ' - 电贝斯与电吉他练习与乐理工作台',
        'FileVersion': '1.0.0.0', 'ProductVersion': '1.0.0.0',
        'InternalName': 'ElectricInstrumentsStudio',
        'OriginalFilename': NAME + '.exe',
    }
    assets = [ROOT / 'index.html', *ROOT.glob('*.js'), ROOT / 'studio-redesign.css',
              ROOT / 'bassline-studio-icon.ico', ROOT / 'bassline-studio-icon.png',
              *(p for folder in ('vendor', 'alphatab', 'samples') for p in (ROOT / folder).rglob('*') if p.is_file())]
    for mode in ('onedir', 'onefile'):
        exe = ROOT / 'dist' / mode / (NAME if mode == 'onedir' else '') / (NAME + '.exe')
        with pefile.PE(str(exe)) as pe:
            version = {}
            for group in pe.FileInfo:
                for entry in group:
                    for table in getattr(entry, 'StringTable', []):
                        version.update({key.decode(): value.decode('utf-8') for key, value in table.entries.items()})
            for key, value in expected_version.items():
                assert version.get(key) == value, (mode, key, version.get(key))
            assert pe.VS_FIXEDFILEINFO[0].FileVersionMS == 0x10000
            assert pe.VS_FIXEDFILEINFO[0].FileVersionLS == 0
            assert {3, 14}.issubset({entry.id for entry in pe.DIRECTORY_ENTRY_RESOURCE.entries}), 'Missing icon'
        archive = CArchiveReader(str(exe)) if mode == 'onefile' else None
        for asset in assets:
            relative = asset.relative_to(ROOT)
            packaged = archive.extract(str(relative)) if archive else (exe.parent / '_internal' / relative).read_bytes()
            assert hashlib.sha256(packaged).digest() == hashlib.sha256(asset.read_bytes()).digest(), (mode, relative)
        print(f'{mode}: PE 1.0.0.0, Chinese description, icon, {len(assets)} assets byte-identical; SHA256 {hashlib.sha256(exe.read_bytes()).hexdigest()}')


if __name__ == '__main__':
    main()
