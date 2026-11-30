const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const storage = new Map();
function boot(denied = false) {
  const listeners = new Map();
  const window = {
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); },
    dispatchEvent(event) { (listeners.get(event.type) || []).forEach(fn => fn(event)); }
  };
  const context = vm.createContext({ window, CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init.detail; } }, localStorage: {
    getItem(key) { if (denied) throw Error('denied'); return storage.get(key) ?? null; },
    setItem(key, value) { if (denied) throw Error('full'); storage.set(key, value); }
  } });
  for (const name of ['instrument_profiles.js', 'studio_state.js']) vm.runInContext(fs.readFileSync(require.resolve('../' + name), 'utf8'), context);
  return window;
}
const window = boot();
const state = window.StudioStorage;
state.savePreferences({ theme: 'midnight', volume: 0.4, defaultTuning: 'DADG', fretSpan: 12, leftHanded: true });
state.set('fx.live', '[{"type":"amp","params":{"gain":2}}]');
state.set('circle.state', '{"bassStyle":"walking"}');
state.set('fretboard', '{"key":"D"}');
state.set('metronome', '{"bpm":117}');
let before, after;
window.addEventListener('instrumentwillchange', () => { before = window.InstrumentProfile.id; });
window.addEventListener('instrumentchange', () => { after = window.InstrumentProfile.id; });
state.switchInstrument('guitar');
assert.equal(before, 'bass'); assert.equal(after, 'guitar');
assert.equal(window.instrumentChanging, false);
assert.equal(window.InstrumentProfile.tunings.EADGBE.midis.length, 6);
assert.equal(state.get('fx.live'), null);
assert.equal(state.get('circle.state'), null);
assert.equal(state.get('fretboard'), null);
assert.equal(state.get('metronome'), '{"bpm":117}');
assert.equal(state.preferences({ defaultTuning: 'EADGBE' }).defaultTuning, 'EADGBE');
assert.equal(state.preferences({}).theme, 'midnight');
state.savePreferences({ theme: 'nord', defaultTuning: 'DADGBE', fretSpan: 24, leftHanded: false });
state.set('fx.live', '[{"type":"drive"}]');
state.set('circle.state', '{"guitarStyle":"shell"}');
state.switchInstrument('bass');
assert.equal(state.preferences({}).defaultTuning, 'DADG');
assert.equal(state.preferences({}).fretSpan, 12);
assert.equal(state.preferences({}).leftHanded, true);
assert.equal(state.preferences({}).theme, 'nord');
assert.equal(JSON.parse(state.get('fx.live'))[0].type, 'amp');
assert.equal(JSON.parse(state.get('circle.state')).bassStyle, 'walking');
const backup = JSON.stringify(state.export());
state.switchInstrument('guitar');
state.import(JSON.parse(backup));
assert.equal(state.activeInstrument, 'bass');
assert.equal(JSON.stringify(state.export().instruments), JSON.stringify(JSON.parse(backup).instruments));
assert.equal(boot().StudioStorage.preferences({}).defaultTuning, 'DADG');
const beforeBad = JSON.stringify(state.export());
for (const invalid of [null, {}, { version: 1, activeInstrument: '__proto__' }, { ...JSON.parse(backup), instruments: {} }]) {
  assert.throws(() => state.import(invalid));
  assert.equal(JSON.stringify(state.export().instruments), JSON.stringify(JSON.parse(beforeBad).instruments));
}
assert.throws(() => state.switchInstrument('__proto__'));
state.switchInstrument('guitar');
for (const [id, lowestMidi] of [['BEADGBE', 35], ['AEADGBE', 33]]) {
  const tuning = window.InstrumentProfile.tunings[id];
  assert.equal(tuning.names.length, 7);
  assert.equal(tuning.midis[6], lowestMidi);
  assert(tuning.freqs[6] >= window.InstrumentProfile.minFrequency, 'Low string passes tuner gate');
  state.savePreferences({ ...state.preferences({}), defaultTuning: id });
  state.switchInstrument('bass');
  assert.equal(state.preferences({}).defaultTuning, 'DADG', 'Seven-string choice leaves bass tuning intact');
  state.switchInstrument('guitar');
  assert.equal(state.preferences({}).defaultTuning, id);
  const restored = boot().StudioStorage;
  assert.equal(restored.activeInstrument, 'guitar');
  assert.equal(restored.preferences({}).defaultTuning, id, 'Seven-string tuning survives reload');
  const bundle = state.export();
  state.savePreferences({ ...state.preferences({}), defaultTuning: 'EADGBE' });
  state.import(bundle);
  assert.equal(state.preferences({}).defaultTuning, id, 'Backup restores seven-string tuning');
}
state.savePreferences({ ...state.preferences({}), defaultTuning: 'EADGBE' });
assert.equal(boot().StudioStorage.preferences({}).defaultTuning, 'EADGBE', 'Switch back to six strings persists');
const denied = boot(true).StudioStorage;
denied.switchInstrument('guitar'); denied.set('fx.live', '[]');
assert.equal(denied.activeInstrument, 'guitar');
console.log('instrument_switch.test.cjs: isolation, shared preferences, reload, backup, invalid input and denied storage passed');
