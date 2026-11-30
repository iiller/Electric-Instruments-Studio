import unittest
from pathlib import Path

import build_desktop


class BuildTests(unittest.TestCase):
    def test_both_modes_include_version_icon_and_all_resources(self):
        for mode in ('onedir', 'onefile'):
            command = build_desktop.build_command(mode)
            self.assertIn('--' + mode, command)
            self.assertIn('--version-file', command)
            self.assertIn('--icon', command)
            resources = [command[i + 1] for i, item in enumerate(command) if item == '--add-data']
            for name in ('index.html', 'instrument_profiles.js', 'instrument_sampler.js', 'studio_state.js', 'studio_audio.js', 'vendor', 'alphatab', 'samples'):
                self.assertTrue(any(Path(item.split(';')[0]).name == name for item in resources), name)
            self.assertTrue(all(Path(item.split(';')[0]).exists() for item in resources))

    def test_unknown_mode_rejected(self):
        with self.assertRaises(ValueError):
            build_desktop.build_command('invalid')
