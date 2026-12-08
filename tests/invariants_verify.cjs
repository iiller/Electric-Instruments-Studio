const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    _map: map
  };
}

function bootState(initial = {}) {
  const localStorage = makeStorage(initial);
  const win = {
    localStorage,
    addEventListener() {},
    dispatchEvent() {},
    CustomEvent: class { constructor(t, o = {}) { this.type = t; this.detail = o.detail; } },
    Event: class { constructor(t) { this.type = t; } }
  };
  win.window = win;
  const ctx = vm.createContext({
    window: win, localStorage, CustomEvent: win.CustomEvent, Event: win.Event,
    Object, Array, JSON, Number, String, Boolean, Error, Set, Map, RegExp, Date
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'studio_state.js'), 'utf8'), ctx);
  return { win, localStorage };
}

function checkI1() {
  console.log('\n[I1] State Round-Trip & Validation (studio_state.js)');
  const { win, localStorage } = bootState();
  const s = win.StudioStorage;

  // I1a: set('drum', 123) must be rejected before corrupting export->import
  assert.throws(() => s.set('drum', 123), /无效的配置项/);

  // I1b: savePreferences({ scale: 999 }) must reject invalid scale and preserve previous valid preferences
  s.savePreferences({ theme: 'midnight' });
  assert.throws(() => s.savePreferences({ scale: 999, theme: 'warm' }), /无效偏好/);
  const rawAfter = localStorage.getItem('electric-instruments-studio.v1');
  const reloaded = bootState({ 'electric-instruments-studio.v1': rawAfter }).win.StudioStorage;
  const prefs = reloaded.preferences({});
  assert.equal(prefs.theme, 'midnight', 'I1b failed: invalid scale in savePreferences corrupted valid theme on reload');
  assert(prefs.scale === undefined || (prefs.scale >= 85 && prefs.scale <= 115), 'I1b failed: out-of-range scale persisted');

  // Counterexample 1c: duplicate panel IDs in order
  let dupAccepted = false;
  try {
    s.import({
      version: 1, activeInstrument: 'bass',
      global: { preferences: { order: ['workbench', 'workbench'] } },
      instruments: { bass: { preferences: {} }, guitar: { preferences: {} } }
    });
    dupAccepted = true;
  } catch {}
  assert(!dupAccepted, 'I1c failed: validatePreferences accepted duplicate panel IDs in order');

  // Counterexample 1d: Array passed as modules
  let arrModulesAccepted = false;
  try {
    const arr = []; arr.circle = true; arr.drum = true;
    s.import({
      version: 1, activeInstrument: 'bass',
      global: { preferences: { modules: arr } },
      instruments: { bass: { preferences: {} }, guitar: { preferences: {} } }
    });
    arrModulesAccepted = true;
  } catch {}
  assert(!arrModulesAccepted, 'I1d failed: validatePreferences accepted Array for modules');

  // Positive round-trip proof
  const { win: w2 } = bootState();
  w2.StudioStorage.set('drum', JSON.stringify({ preset: 'rock', bpm: 120 }));
  w2.StudioStorage.savePreferences({ theme: 'nord', scale: 105, leftHanded: true });
  const exp1 = w2.StudioStorage.export();
  w2.StudioStorage.import(exp1);
  const exp2 = w2.StudioStorage.export();
  assert.deepEqual(exp2.global, exp1.global);
  assert.deepEqual(exp2.instruments, exp1.instruments);
  assert.equal(exp2.activeInstrument, exp1.activeInstrument);
  console.log('  PROVED: I1 round-trip idempotence & strict validation');
}

function checkI2() {
  console.log('\n[I2] Web Audio Envelope Safety (instrument_sampler.js)');
  const makeParam = (val = 0) => ({
    value: val,
    _events: [],
    setValueAtTime(v, t) { this._events.push(['set', v, t]); this.value = v; },
    linearRampToValueAtTime(v, t) { this._events.push(['lin', v, t]); this.value = v; },
    exponentialRampToValueAtTime(v, t) {
      if (this.value <= 0 || v <= 0) throw new RangeError(`WebAudio exponentialRamp invalid: from=${this.value} to=${v}`);
      this._events.push(['exp', v, t]); this.value = v;
    },
    cancelAndHoldAtTime() {}
  });
  const audioCtx = {
    currentTime: 0, sampleRate: 48000, state: 'running',
    destination: { connect() {}, disconnect() {} },
    resume: async () => {},
    createGain: () => ({ gain: makeParam(1), connect(d) { return d; }, disconnect() {} }),
    createBiquadFilter: () => ({ type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), connect(d) { return d; }, disconnect() {} }),
    createOscillator: () => ({ type: 'sine', frequency: makeParam(440), connect(d) { return d; }, start() {}, stop() {}, onended: null }),
    createBufferSource: () => ({ buffer: null, playbackRate: makeParam(1), connect(d) { return d; }, start() {}, stop() {}, onended: null })
  };
  const win = {
    addEventListener() {}, dispatchEvent() {},
    createStudioAudioContext: () => audioCtx
  };
  win.window = win;
  const ctx = vm.createContext({
    window: win,
    document: { addEventListener() {} },
    Math, Number, Set, Map, WeakMap, Object, Error, Promise
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8'), ctx);
  win.InstrumentProfile = win.InstrumentProfiles.bass;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_sampler.js'), 'utf8'), ctx);

  const sampler = win.InstrumentSampleEngine;
  sampler.context;
  // Counterexample: fallback synth (no sample.buffer) with gainScale: 0
  sampler.playNote({ stringIndex: 1, fret: 0, midi: 43, frequency: 98, duration: 0.5 }, { gainScale: 0 });
  // Also test future-scheduled stopAll
  sampler.playNote({ stringIndex: 1, fret: 0, midi: 43, frequency: 98, duration: 0.5 }, { when: 5.0, gainScale: 0.8 });
  sampler.stopAll();
  console.log('  PROVED: I2 Web Audio envelope safety (gainScale=0 & future stopAll)');
}

function checkI4() {
  console.log('\n[I4] Exhaustive Music Theory & Fretboard Voicing Proof (bassline_circle.js)');
  const storage = new Map();
  const makeEl = (tag, id = '') => ({
    tagName: String(tag).toUpperCase(), id, children: [], parentElement: { hidden: false, children: [] },
    style: { setProperty() {} }, dataset: {}, _attrs: new Map(), value: '', options: [], hidden: false, checked: true,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute(k, v) { this._attrs.set(k, String(v)); }, getAttribute(k) { return this._attrs.get(k) ?? null; },
    removeAttribute(k) { this._attrs.delete(k); }, addEventListener() {}, dispatchEvent() { return true; },
    focus() {}, append() {}, after() {}, replaceChildren() {},
    querySelector(sel) { return makeEl('div', sel.slice(1)); }, querySelectorAll() { return []; },
    get textContent() { return ''; }, set textContent(_) {}, get innerHTML() { return ''; }, set innerHTML(_) {}
  });
  const main = makeEl('main');
  const byId = { key: makeEl('select', 'key'), mode: makeEl('select', 'mode'), metroBpm: makeEl('input', 'metroBpm') };
  byId.key.value = 'C'; byId.mode.value = 'major'; byId.metroBpm.value = '100';
  const doc = {
    body: main, hidden: false,
    getElementById: id => byId[id] || null,
    createElement: t => makeEl(t), createElementNS: (_ns, t) => makeEl(t),
    querySelector: sel => sel === 'main' ? main : makeEl('div'),
    querySelectorAll: () => [], addEventListener() {}
  };
  const win = {
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) },
    addEventListener() {}, dispatchEvent() {},
    basslineSettings: { accidental: 'sharp', a4: 440 },
    playGuitarPluck() {}, getGuitarAudioContext() { return { currentTime: 0 }; },
    getInstrumentTuning() { return { id: 'EADGBE', names: ['e', 'B', 'G', 'D', 'A', 'E'], midis: [64, 59, 55, 50, 45, 40] }; }
  };
  win.window = win;
  win.StudioStorage = { get: k => storage.get(k) ?? null, set: (k, v) => storage.set(k, v) };
  class CustomEvent { constructor(t, i = {}) { this.type = t; this.detail = i.detail; } }
  class Event { constructor(t) { this.type = t; } }
  class MutationObserver { observe() {} }
  const ctx = vm.createContext({
    window: win, localStorage: win.localStorage, document: doc, CustomEvent, Event, MutationObserver,
    setTimeout, clearTimeout, setInterval, clearInterval, Math, Array, Object, Set, Map, JSON, Number, String, Boolean, Error
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8'), ctx);
  win.InstrumentProfile = win.InstrumentProfiles.guitar;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'bassline_circle.js'), 'utf8'), ctx);

  const eng = win.GuitarCircleEngine;
  let contextsChecked = 0;
  for (let root = 0; root < 12; root++) {
    for (const mode of eng.MODES) {
      for (const seventh of [false, true]) {
        const d = eng.getDiatonicContext(root, mode.id, { seventh });
        assert.equal(d.chords.length, 7);
        assert(Math.abs(d.sigCount) <= 7);
        const scaleSet = new Set(d.chords.map(c => c.rootSharp));
        assert.equal(scaleSet.size, 7);
        const slots = new Set();
        for (const c of d.chords) {
          slots.add(`${c.wheelPos}:${c.wheelRing}`);
          for (const pc of c.tonesPc) assert(scaleSet.has(pc), `Non-diatonic tone ${pc} in root=${root} mode=${mode.id}`);
        }
        assert.equal(slots.size, 7);
        contextsChecked++;
      }
    }
  }

  let guitarChordsChecked = 0;
  for (const tuning of Object.values(win.InstrumentProfiles.guitar.tunings)) {
    for (let root = 0; root < 12; root++) {
      for (const mode of eng.MODES) {
        for (const seventh of [false, true]) {
          const d = eng.getDiatonicContext(root, mode.id, { seventh });
          for (const style of ['strum', 'arpeggio', 'power', 'shell']) {
            for (const chord of d.chords) {
              const v = eng.buildGuitarChordVoicing(chord, style, tuning);
              const usedStrings = new Set();
              assert(v.notes.length >= 2, `Empty/tiny voicing for ${chord.symbol} ${style} ${tuning.id}`);
              for (const n of v.notes) {
                assert(n.stringIndex >= 1 && n.stringIndex <= tuning.names.length);
                assert(n.fret >= 0 && n.fret <= 24, `Fret out of range: ${n.fret}`);
                assert.equal(tuning.midis[n.stringIndex - 1] + n.fret, n.midi);
                assert(!usedStrings.has(n.stringIndex), `Duplicate string ${n.stringIndex}`);
                usedStrings.add(n.stringIndex);
              }
              guitarChordsChecked++;
            }
          }
        }
      }
    }
  }
  console.log(`  PROVED: I4 (${contextsChecked} diatonic contexts, ${guitarChordsChecked} guitar chord voicings, 0 counterexamples)`);
}

function checkI6() {
  console.log('\n[I6] Closed-Form matchingPositions Equivalence (index.html)');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const mpMatch = html.match(/function matchingPositions\(freq\)\s*\{[\s\S]*?\n\s{6}\}/);
  assert(mpMatch, 'Could not find matchingPositions in index.html');
  const profiles = {};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8'), { window: profiles });

  for (const inst of ['bass', 'guitar']) {
    for (const tuning of Object.values(profiles.InstrumentProfiles[inst].tunings)) {
      const openFreqs = tuning.midis.map(m => 440 * Math.pow(2, (m - 69) / 12));
      const refMatching = freq => {
        const matches = [];
        for (let string = 1; string <= tuning.midis.length; string++) {
          for (let fret = 0; fret <= 24; fret++) {
            const target = openFreqs[string - 1] * Math.pow(2, fret / 12);
            const cents = Math.abs(1200 * Math.log2(freq / target));
            if (cents <= 50) matches.push({ string, fret, cents, target });
          }
        }
        return matches;
      };
      const ctx = vm.createContext({
        openFreqs, stringCount: tuning.midis.length, frets: 24,
        a4Ratio: () => 1, window: { tunerTargetString: null }, Math
      });
      vm.runInContext(mpMatch[0], ctx);
      for (let midi = 23; midi <= 88; midi++) {
        for (const offset of [-0.45, 0, 0.45]) {
          const freq = 440 * Math.pow(2, (midi + offset - 69) / 12);
          const expected = refMatching(freq);
          const actual = ctx.matchingPositions(freq);
          assert.equal(actual.length, expected.length, `Mismatch at ${inst} ${tuning.id} midi=${midi}+${offset}`);
          for (let i = 0; i < expected.length; i++) {
            assert.equal(actual[i].string, expected[i].string);
            assert.equal(actual[i].fret, expected[i].fret);
            assert(Math.abs(actual[i].cents - expected[i].cents) < 1e-9);
          }
        }
      }
    }
  }
  console.log('  PROVED: I6 matchingPositions exact equivalence across all tunings & MIDI 23..88');
}

function checkI5() {
  console.log('\n[I5] FX Parameter Bounds & Cleanup (bassline_fx.js)');
  const storage = new Map();
  const makeEl = (tag, id = '') => ({
    tagName: String(tag).toUpperCase(), id, children: [], parentElement: null,
    style: { setProperty() {} }, dataset: {}, _attrs: new Map(), value: '', options: [], hidden: false,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute(k, v) { this._attrs.set(k, String(v)); }, getAttribute(k) { return this._attrs.get(k) ?? null; },
    removeAttribute(k) { this._attrs.delete(k); }, addEventListener() {}, dispatchEvent() { return true; },
    focus() {}, append() {}, before() {}, after() {}, replaceChildren() {},
    querySelector: sel => makeEl('div', sel.slice(1)),
    querySelectorAll: sel => (sel === 'button' ? [makeEl('button'), makeEl('button'), makeEl('button'), makeEl('button')] : []),
    get textContent() { return ''; }, set textContent(_) {}, get innerHTML() { return ''; }, set innerHTML(_) {}
  });
  const main = makeEl('main');
  const practice = makeEl('section');
  main.append(practice);
  const doc = {
    body: main, hidden: false,
    getElementById: () => makeEl('div'),
    createElement: t => makeEl(t), createElementNS: (_ns, t) => makeEl(t),
    querySelector: sel => sel === '.practice-zone' ? practice : (sel === 'main' ? main : makeEl('div')),
    querySelectorAll: () => [], addEventListener() {}
  };
  let disconnected = 0;
  let clearedTimers = 0;
  let stoppedOscs = 0;
  const makeParam = (val = 0) => ({ value: val, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const makeNode = (extra = {}) => ({ connect(d) { return d; }, disconnect() { disconnected++; }, ...extra });
  const audioCtx = {
    currentTime: 0, sampleRate: 48000, state: 'running', destination: makeNode(),
    createGain: () => makeNode({ gain: makeParam(1) }),
    createBiquadFilter: () => makeNode({ type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), gain: makeParam(0) }),
    createDynamicsCompressor: () => makeNode({ threshold: makeParam(-24), ratio: makeParam(4), attack: makeParam(0.01), release: makeParam(0.25) }),
    createWaveShaper: () => makeNode({ curve: null, oversample: 'none' }),
    createDelay: () => makeNode({ delayTime: makeParam(0) }),
    createConvolver: () => makeNode({ buffer: null }),
    createOscillator: () => makeNode({ type: 'sine', frequency: makeParam(440), start() {}, stop() { stoppedOscs++; } }),
    createAnalyser: () => makeNode({ fftSize: 512, getFloatTimeDomainData() {} }),
    createBuffer: (ch, len, sr) => ({ numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: () => new Float32Array(len) })
  };
  const win = {
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) },
    addEventListener() {}, dispatchEvent() {}, createStudioAudioContext: () => audioCtx
  };
  win.window = win;
  const ctx = vm.createContext({
    window: win, localStorage: win.localStorage, document: doc,
    CustomEvent: class { constructor(t, i = {}) { this.type = t; this.detail = i.detail; } },
    Event: class { constructor(t) { this.type = t; } },
    customElements: { get: () => null },
    Option: class { constructor(t = '', v = '') { this.text = t; this.value = v; } },
    crypto: { randomUUID: () => String(Math.random()) },
    setTimeout, clearTimeout, setInterval: () => 1, clearInterval() { clearedTimers++; },
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    Math, Array, Object, Set, Map, WeakMap, JSON, Number, String, Boolean, Error, Float32Array
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'studio_state.js'), 'utf8'), ctx);
  const fxCode = fs.readFileSync(path.join(ROOT, 'bassline_fx.js'), 'utf8')
    .replace(/\}\)\(\);\s*$/, ';window.__fxInv = { effects, normaliseChain };})();');
  vm.runInContext(fxCode, ctx);

  const { effects, normaliseChain } = win.__fxInv;
  const names = Object.keys(effects);
  assert.equal(names.length, 12);
  for (const name of names) {
    const fx = effects[name];
    for (const [k, spec] of Object.entries(fx.controls)) {
      assert(spec.min <= spec.value && spec.value <= spec.max, `${name}.${k} default out of bounds`);
      assert(spec.step > 0, `${name}.${k} non-positive step`);
    }
    const defaults = Object.fromEntries(Object.entries(fx.controls).map(([k, s]) => [k, s.value]));
    const rt = fx.build(audioCtx, defaults);
    rt.dispose();
  }
  assert(disconnected >= 12 && clearedTimers >= 1 && stoppedOscs >= 4, 'dispose() must disconnect nodes, clear timers, and stop LFOs');

  // normaliseChain idempotence & clamping
  const dirty = [{ id: '1', type: 'drive', params: { drive: 9999, tone: -50, level: NaN } }, { type: 'nonexistent' }];
  const once = normaliseChain(dirty);
  const twice = normaliseChain(once);
  assert.equal(once.length, 1);
  assert.equal(once[0].params.drive, 100);
  assert.equal(once[0].params.tone, 200);
  assert.equal(once[0].params.level, 80);
  assert.deepEqual(once, twice);
  console.log('  PROVED: I5 all 12 FX bounds, normaliseChain idempotence & dispose() cleanup');
}

checkI1();
checkI2();
checkI4();
checkI5();
checkI6();
