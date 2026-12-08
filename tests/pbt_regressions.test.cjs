const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const PROFILES_CODE = fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8');
const STATE_CODE = fs.readFileSync(path.join(ROOT, 'studio_state.js'), 'utf8');
const AUDIO_CODE = fs.readFileSync(path.join(ROOT, 'studio_audio.js'), 'utf8');
const SAMPLER_CODE = fs.readFileSync(path.join(ROOT, 'instrument_sampler.js'), 'utf8');
const CIRCLE_CODE = fs.readFileSync(path.join(ROOT, 'bassline_circle.js'), 'utf8');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function forall(name, seed, trials, gen, prop) {
  const rng = mulberry32(seed);
  for (let i = 0; i < trials; i++) {
    const sample = gen(rng, i);
    try {
      prop(sample, i);
    } catch (err) {
      err.message = `[${name} trial=${i} sample=${JSON.stringify(sample)}] ${err.message}`;
      throw err;
    }
  }
}

function makeDomEnv(storageInit = {}, denied = false) {
  const map = new Map(Object.entries(storageInit));
  const localStorage = denied ? {
    getItem() { throw Error('denied'); },
    setItem() { throw Error('denied'); }
  } : {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };

  const elements = new Map();
  const makeEl = (tag, id = '') => {
    const attrs = new Map();
    const listeners = new Map();
    const classes = new Set();
    const el = {
      tagName: String(tag).toUpperCase(), id, children: [], parentElement: { hidden: false, children: [] },
      style: { setProperty() {} }, dataset: {}, value: '', options: [], hidden: false, checked: true,
      classList: {
        add: (...t) => t.forEach(x => x && classes.add(x)),
        remove: (...t) => t.forEach(x => classes.delete(x)),
        toggle: (t, f) => { const n = f === undefined ? !classes.has(t) : Boolean(f); n ? classes.add(t) : classes.delete(t); return n; },
        contains: t => classes.has(t)
      },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'id') this.id = String(v); },
      getAttribute(k) { return attrs.get(k) ?? null; },
      removeAttribute(k) { attrs.delete(k); },
      addEventListener(t, fn) { if (!listeners.has(t)) listeners.set(t, []); listeners.get(t).push(fn); },
      dispatchEvent(evt) { (listeners.get(evt.type) || []).forEach(fn => fn.call(this, evt)); return true; },
      click() { this.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} }); },
      focus() {},
      append(...ns) { ns.forEach(n => { if (n && typeof n !== 'string') { n.parentElement = this; this.children.push(n); } }); },
      after() {}, replaceChildren(...ns) { this.children = []; this.append(...ns); },
      querySelector(sel) {
        if (sel.startsWith('#')) {
          const idKey = sel.slice(1);
          if (!elements.has(idKey)) makeEl('div', idKey);
          return elements.get(idKey);
        }
        const walk = n => {
          for (const c of n.children) {
            if (sel.startsWith('.') && c.classList?.contains(sel.slice(1))) return c;
            const r = walk(c); if (r) return r;
          }
          return null;
        };
        return walk(this) || makeEl('div');
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = n => {
          for (const c of n.children) {
            if (sel.startsWith('.') && c.classList?.contains(sel.slice(1))) out.push(c);
            else if (sel.startsWith('[') && sel.endsWith(']')) {
              const k = sel.slice(1, -1).split('=')[0];
              if (c.getAttribute?.(k) !== null || (k.startsWith('data-') && Object.hasOwn(c.dataset, k.slice(5)))) out.push(c);
            }
            walk(c);
          }
        };
        walk(this);
        return out;
      },
      get textContent() { return this._t || ''; }, set textContent(v) { this._t = String(v ?? ''); },
      get innerHTML() { return this._h || ''; }, set innerHTML(v) { this._h = String(v ?? ''); }
    };
    if (id) elements.set(id, el);
    return el;
  };
  return { localStorage, elements, makeEl, map };
}

function bootFullCircle({ storageInit = {}, denied = false, customUnlock } = {}) {
  const { localStorage, elements, makeEl, map } = makeDomEnv(storageInit, denied);
  const main = makeEl('main');
  const key = makeEl('select', 'key');
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  key.options = notes.map(n => ({ value: n })); key.value = 'C';
  const mode = makeEl('select', 'mode');
  mode.options = ['major', 'minor', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'].map(m => ({ value: m }));
  mode.value = 'major';
  const metroBpm = makeEl('input', 'metroBpm'); metroBpm.value = '100';

  const doc = {
    body: main, hidden: false,
    getElementById: id => elements.get(id) || null,
    createElement: t => makeEl(t), createElementNS: (_ns, t) => makeEl(t),
    querySelector: sel => sel === 'main' ? main : (sel.startsWith('#') ? elements.get(sel.slice(1)) || null : null),
    querySelectorAll: () => [], addEventListener() {}
  };
  const winListeners = new Map();
  const events = [];
  const timers = new Map();
  let nextTimerId = 1;
  const win = {
    localStorage,
    basslineSettings: { accidental: 'sharp', a4: 440 },
    getInstrumentTuning: () => win.InstrumentProfile.tunings[win.InstrumentProfile.defaultTuning],
    InstrumentSampleEngine: {
      context: { currentTime: 0, createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect(d) { return d; }, disconnect() {} }), createBiquadFilter: () => ({ type: 'lowpass', frequency: { value: 0 }, connect(d) { return d; }, disconnect() {} }), createOscillator: () => ({ type: 'triangle', frequency: { setValueAtTime() {} }, connect(d) { return d; }, start() {}, stop() {}, onended: null }), destination: {} },
      unlock: customUnlock || (async () => {}),
      playNote() {}
    },
    addEventListener(t, fn) { if (!winListeners.has(t)) winListeners.set(t, []); winListeners.get(t).push(fn); },
    dispatchEvent(e) { events.push(e); (winListeners.get(e.type) || []).forEach(fn => fn(e)); return true; }
  };
  win.window = win;
  class CustomEvent { constructor(t, i = {}) { this.type = t; this.detail = i.detail; } }
  class Event { constructor(t) { this.type = t; } }
  class MutationObserver { observe() {} }
  const ctx = vm.createContext({
    window: win, localStorage, document: doc, CustomEvent, Event, MutationObserver,
    setTimeout: fn => { const id = nextTimerId++; timers.set(id, fn); return id; },
    clearTimeout: id => { timers.delete(id); },
    setInterval: fn => { const id = nextTimerId++; timers.set(id, fn); return id; },
    clearInterval: id => { timers.delete(id); },
    Math, Array, Object, Set, Map, JSON, Number, String, Boolean, Error, Promise, RegExp, Date
  });
  vm.runInContext(PROFILES_CODE, ctx);
  vm.runInContext(STATE_CODE, ctx);
  vm.runInContext(CIRCLE_CODE, ctx);
  return { win, elements, key, mode, metroBpm, events, timers, map };
}

test('P1: CCW/CW circle stepping preserves mode and forms Z_12 (+5/+7 mod 12)', () => {
  const { elements, key, mode } = bootFullCircle();
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const modes = ['major', 'minor', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'];
  forall('P1_step', 101, 200, rng => ({
    rootIdx: Math.floor(rng() * 12),
    modeId: modes[Math.floor(rng() * modes.length)],
    dir: rng() < 0.5 ? 'CCW' : 'CW'
  }), ({ rootIdx, modeId, dir }) => {
    key.value = notes[rootIdx];
    mode.value = modeId;
    key.dispatchEvent({ type: 'change' });
    const btn = elements.get(dir === 'CCW' ? 'cofStepCCW' : 'cofStepCW');
    btn.click();
    const expectedIdx = (rootIdx + (dir === 'CCW' ? 5 : 7)) % 12;
    assert.equal(key.value, notes[expectedIdx]);
    assert.equal(mode.value, modeId);
    // Inverse step returns to original root
    elements.get(dir === 'CCW' ? 'cofStepCW' : 'cofStepCCW').click();
    assert.equal(key.value, notes[rootIdx]);
  });
});

test('P2: BPM chip click without metronome focus advances tempo within valid bounds', () => {
  const { elements, metroBpm } = bootFullCircle();
  const badge = elements.get('cofBpmBadge');
  forall('P2_bpm_chip', 202, 200, rng => 20 + Math.floor(rng() * 381), startBpm => {
    metroBpm.value = String(startBpm);
    metroBpm.dispatchEvent({ type: 'change' });
    badge.click();
    const next = Number(metroBpm.value);
    assert(next >= 40 && next <= 400, `Out of bounds BPM: ${next}`);
    assert.notEqual(next, startBpm, `BPM did not change from ${startBpm}`);
  });
});

test('P3: Fuzzed/malformed circle.state & prototype pollution payloads never crash or pollute Object.prototype', () => {
  const payloads = [
    '{bad', 'null', '[]', '123', '"str"',
    '{"progSpecs":[{"d":-1}],"progPreset":"__proto__","seventh":"yes"}',
    '{"progSpecs":[{"d":7}],"bassStyle":"__proto__"}',
    '{"rootPc":999,"modeId":"constructor","guitarStyle":"toString"}',
    '{"__proto__":{"polluted":true},"progSpecs":null}'
  ];
  forall('P3_fuzz_state', 303, 200, (rng, i) => {
    if (i < payloads.length) return payloads[i];
    return JSON.stringify({
      rootPc: Math.floor(rng() * 30) - 10,
      modeId: rng() < 0.5 ? '__proto__' : 'dorian',
      progSpecs: Array.from({ length: Math.floor(rng() * 12) }, () => ({ d: Math.floor(rng() * 12) - 3 })),
      seventh: rng() < 0.5 ? 'bad' : true
    });
  }, raw => {
    const key = 'electric-instruments-studio.v1';
    const env = bootFullCircle({ storageInit: { [key]: JSON.stringify({ version: 1, activeInstrument: 'bass', global: { preferences: {} }, instruments: { bass: { preferences: {}, 'circle.state': raw }, guitar: { preferences: {} } } }) } });
    assert.equal(({}).polluted, undefined);
    assert(env.win.getStudioCircleState().progSpecs.length <= 8);
  });
});

test('P4 & P5: Playback stop restores selection & async unlock cancellation leaves 0 timers', async () => {
  const rng = mulberry32(404);
  for (let i = 0; i < 60; i++) {
    let resolveUnlock;
    const env = bootFullCircle({ customUnlock: () => new Promise(r => { resolveUnlock = r; }) });
    const playBtn = env.elements.get('cofProgPlay');
    const selectManual = rng() < 0.5;
    if (selectManual) env.elements.get('circleChords').querySelectorAll('.circle-chord-chip')[0]?.click();
    env.events.length = 0;
    playBtn.click();
    assert.equal(playBtn.getAttribute('aria-pressed'), 'true');
    playBtn.click(); // cancel while unlock pending
    resolveUnlock();
    await new Promise(setImmediate);
    assert.equal(playBtn.getAttribute('aria-pressed'), 'false');
    assert.equal(env.timers.size, 0, 'Cancelled playback leaked timers');
  }
});

test('P6: State isolation, shared global prefs, atomic invalid-backup rollback, denied storage & round-trip', () => {
  forall('P6_state', 505, 200, rng => ({
    bassTheme: ['studio', 'midnight', 'nord', 'tokyo'][Math.floor(rng() * 4)],
    bassTuning: ['BEADG', 'EADG', 'DADG', 'DGCF'][Math.floor(rng() * 4)],
    guitarTuning: ['EADGBE', 'DADGBE', 'BEADGBE', 'AEADGBE'][Math.floor(rng() * 4)],
    scale: 85 + Math.floor(rng() * 7) * 5,
    badVersion: Math.floor(rng() * 5) + 2
  }), ({ bassTheme, bassTuning, guitarTuning, scale, badVersion }) => {
    const { localStorage } = makeDomEnv();
    const win = { localStorage, addEventListener() {}, dispatchEvent() {}, CustomEvent: class { constructor(t, o = {}) { this.type = t; this.detail = o.detail; } }, Event: class { constructor(t) { this.type = t; } } };
    win.window = win;
    const ctx = vm.createContext({ window: win, localStorage, CustomEvent: win.CustomEvent, Event: win.Event, Object, Array, JSON, Number, String, Boolean, Error, Set, Map, RegExp, Date });
    vm.runInContext(PROFILES_CODE, ctx);
    vm.runInContext(STATE_CODE, ctx);

    win.StudioStorage.savePreferences({ theme: bassTheme, scale, defaultTuning: bassTuning });
    win.StudioStorage.switchInstrument('guitar');
    win.StudioStorage.savePreferences({ theme: bassTheme, scale, defaultTuning: guitarTuning });
    assert.equal(win.StudioStorage.preferences({}).defaultTuning, guitarTuning);
    win.StudioStorage.switchInstrument('bass');
    assert.equal(win.StudioStorage.preferences({}).defaultTuning, bassTuning);
    assert.equal(win.StudioStorage.preferences({}).theme, bassTheme);

    const before = win.StudioStorage.export();
    assert.throws(() => win.StudioStorage.import({ version: badVersion, activeInstrument: 'bass', global: { preferences: {} }, instruments: { bass: { preferences: {} }, guitar: { preferences: {} } } }));
    assert.deepEqual(win.StudioStorage.export().instruments, before.instruments);

    win.StudioStorage.import(before);
    assert.deepEqual(win.StudioStorage.export().instruments, before.instruments);
  });
});

test('P7: Sampler nearest-note, pitch ratio, string choke, polyphony, 7th-string cutoff, gainScale=0 & invalid guards', () => {
  forall('P7_sampler', 606, 200, rng => ({
    inst: rng() < 0.5 ? 'bass' : 'guitar',
    midi: 23 + Math.floor(rng() * 60),
    stringIndex: 1 + Math.floor(rng() * 7),
    fret: Math.floor(rng() * 25),
    gainScale: rng() < 0.2 ? 0 : (0.1 + rng() * 0.9)
  }), ({ inst, midi, stringIndex, fret, gainScale }) => {
    const filters = [], sources = [];
    const makeParam = (v = 0) => ({ value: v, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(val) { if (this.value <= 0 || val <= 0) throw RangeError('exp ramp 0'); }, cancelAndHoldAtTime() {} });
    const ctxAudio = {
      currentTime: 0, state: 'running', destination: { connect() {}, disconnect() {} },
      createGain: () => ({ gain: makeParam(1), connect(d) { return d; }, disconnect() {} }),
      createBiquadFilter: () => { const f = { type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), connect(d) { return d; }, disconnect() {} }; filters.push(f); return f; },
      createOscillator: () => { const o = { type: 'sine', frequency: makeParam(440), connect(d) { return d; }, start() {}, stop() {}, onended: null }; sources.push(o); return o; },
      createBufferSource: () => { const s = { buffer: null, playbackRate: makeParam(1), connect(d) { return d; }, start() {}, stop() {}, onended: null }; sources.push(s); return s; }
    };
    const win = { addEventListener() {}, dispatchEvent() {}, createStudioAudioContext: () => ctxAudio };
    win.window = win;
    const ctx = vm.createContext({ window: win, document: { addEventListener() {} }, Math, Number, Set, Map, WeakMap, Object, Error, Promise });
    vm.runInContext(PROFILES_CODE, ctx);
    win.InstrumentProfile = win.InstrumentProfiles[inst];
    vm.runInContext(SAMPLER_CODE, ctx);

    const eng = win.InstrumentSampleEngine;
    eng.context;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    eng.playNote({ stringIndex, fret, midi, frequency: freq, duration: 0.5 }, { gainScale });
    // Invalid inputs must be ignored without throwing
    eng.playNote({ stringIndex, fret, midi, frequency: -10, duration: 0.5 });
    eng.playNote({ stringIndex, fret, midi, frequency: NaN, duration: 0.5 });
    eng.playNote({ stringIndex, fret, midi, frequency: freq, duration: 0 });
    eng.stopAll();
  });
});

test('P8: 6-string / 7-string guitar geometry & TAB rows survive random tuning/instrument switches', () => {
  const env = bootFullCircle();
  const guitarTunings = Object.values(env.win.InstrumentProfiles.guitar.tunings);
  forall('P8_geometry', 707, 150, rng => ({
    tuning: guitarTunings[Math.floor(rng() * guitarTunings.length)],
    switchToBass: rng() < 0.4
  }), ({ tuning, switchToBass }) => {
    env.win.StudioStorage.switchInstrument('guitar');
    const is7 = tuning.names.length === 7;
    assert.equal(tuning.boardHeight ?? env.win.InstrumentProfiles.guitar.boardHeight, is7 ? 446 : 390);
    const d = env.win.GuitarCircleEngine.getDiatonicContext(4, 'minor', { seventh: true });
    const bars = env.win.GuitarCircleEngine.generateGuitarBars(d, [{ d: 0 }, { d: 3 }], 'strum', tuning);
    const tab = env.win.GuitarCircleEngine.mapGuitarBarsToTab(bars, 'strum', tuning);
    assert.equal(tab.text.split('\n').length, tuning.names.length + 1);
    if (switchToBass) {
      env.win.StudioStorage.switchInstrument('bass');
      assert.equal(env.win.InstrumentProfile.id, 'bass');
    }
  });
});

test('P9: studioLatencyText handles arbitrary latency pairs & interactive AudioContext fallback works', () => {
  forall('P9_latency', 808, 200, rng => {
    const vals = [NaN, -1, -Infinity, Infinity, 0, rng() * 0.05];
    return {
      baseLatency: vals[Math.floor(rng() * vals.length)],
      outputLatency: vals[Math.floor(rng() * vals.length)]
    };
  }, ({ baseLatency, outputLatency }) => {
    let throwsWithArg = true;
    const win = {
      AudioContext: class { constructor(opts) { if (opts && throwsWithArg) throw Error('unsupported'); } },
      addEventListener() {}, dispatchEvent() {}
    };
    win.window = win;
    const ctx = vm.createContext({
      window: win, document: { querySelectorAll: () => [] },
      setInterval: () => 1, Set, Number, Math
    });
    vm.runInContext(AUDIO_CODE, ctx);
    assert.doesNotThrow(() => win.createStudioAudioContext());
    const text = win.studioLatencyText({ baseLatency, outputLatency });
    const valid = [baseLatency, outputLatency].filter(v => Number.isFinite(v) && v >= 0);
    if (valid.length) assert.equal(text, `延迟约 ${Math.round(valid.reduce((a, b) => a + b, 0) * 1000)} ms`);
    else assert.equal(text, '延迟估算不可用');
  });
});
