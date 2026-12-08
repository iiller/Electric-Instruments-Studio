const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function extractScriptFromHtml(html) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  return scripts.join('\n');
}

function makeMinimalDom(storageMap = new Map()) {
  const elements = new Map();
  const makeEl = (tag, id = '') => {
    const el = {
      tagName: String(tag).toUpperCase(),
      id,
      children: [],
      parentElement: null,
      style: { setProperty() {}, cssText: '' },
      dataset: {},
      _attrs: new Map(),
      _listeners: new Map(),
      value: '',
      options: [],
      hidden: false,
      checked: true,
      width: 900,
      height: 390,
      classList: {
        add() {},
        remove() {},
        toggle() {},
        contains() { return false; }
      },
      setAttribute(k, v) { this._attrs.set(k, String(v)); if (k === 'id') this.id = String(v); },
      getAttribute(k) { return this._attrs.get(k) ?? null; },
      removeAttribute(k) { this._attrs.delete(k); },
      addEventListener(t, fn) {
        if (!this._listeners.has(t)) this._listeners.set(t, []);
        this._listeners.get(t).push(fn);
      },
      dispatchEvent() { return true; },
      focus() {},
      append(...ns) { ns.forEach(n => { if (n && typeof n !== 'string') { n.parentElement = this; this.children.push(n); } }); },
      before() {},
      after() {},
      replaceChildren(...ns) { this.children = []; this.append(...ns); },
      querySelector(sel) {
        if (sel.startsWith('#')) {
          const id = sel.slice(1);
          if (!elements.has(id)) {
            const child = makeEl('div', id);
            child.parentElement = makeEl('div');
          }
          return elements.get(id);
        }
        const d = makeEl('div');
        d.parentElement = makeEl('div');
        return d;
      },
      querySelectorAll(sel) {
        if (sel === 'button') return [makeEl('button'), makeEl('button'), makeEl('button'), makeEl('button')];
        return [];
      },
      getContext() {
        return {
          setTransform() {}, clearRect() {}, beginPath() {}, roundRect() {}, fill() {}, stroke() {},
          moveTo() {}, lineTo() {}, arc() {}, fillText() {}, createLinearGradient() { return { addColorStop() {} }; },
          measureText() { return { width: 10 }; }
        };
      },
      get textContent() { return ''; },
      set textContent(_) {},
      get innerHTML() { return ''; },
      set innerHTML(_) {}
    };
    if (id) elements.set(id, el);
    return el;
  };
  return { elements, makeEl };
}

function bootCircleAndState() {
  const storage = new Map();
  const { elements, makeEl } = makeMinimalDom(storage);
  const main = makeEl('main');
  const fbCard = makeEl('section');
  main.append(fbCard);
  const key = makeEl('select', 'key'); key.value = 'C';
  const mode = makeEl('select', 'mode'); mode.value = 'major';
  const metroBpm = makeEl('input', 'metroBpm'); metroBpm.value = '100';
  const cofSvg = makeEl('svg', 'cofSvg');
  const cofStaffSvg = makeEl('svg', 'cofStaffSvg');
  const cofSigText = makeEl('div', 'cofSigText');
  const cofModes = makeEl('div', 'cofModes');
  const circleHint = makeEl('div', 'circleHint');
  const circleCore = makeEl('button', 'circleCore');
  const cofTabPre = makeEl('pre', 'cofTabPre');
  const cofProgList = makeEl('div', 'cofProgList');
  const cofChords = makeEl('div', 'cofChords');

  const doc = {
    body: main,
    hidden: false,
    getElementById: id => elements.get(id) || null,
    createElement: t => {
      const el = makeEl(t);
      if (t === 'section') {
        el.querySelector = sel => {
          if (sel.startsWith('#')) {
            const id = sel.slice(1);
            const node = elements.get(id) || makeEl('div', id);
            if (!node.parentElement) node.parentElement = el;
            return node;
          }
          const d = makeEl('div');
          d.parentElement = el;
          return d;
        };
        el.querySelectorAll = () => [];
      }
      return el;
    },
    createElementNS: (_ns, t) => makeEl(t),
    querySelector: sel => {
      if (sel === 'main') return main;
      if (sel === '.fretboard-card') return fbCard;
      if (sel.startsWith('#')) return elements.get(sel.slice(1)) || null;
      return null;
    },
    querySelectorAll: () => [],
    addEventListener() {}
  };

  const win = {
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) },
    addEventListener() {},
    dispatchEvent() {},
    basslineSettings: { accidental: 'sharp', a4: 440 },
    playGuitarPluck() {},
    getGuitarAudioContext() { return { currentTime: 0 }; },
    getInstrumentTuning() { return { id: 'EADGBE', names: ['e', 'B', 'G', 'D', 'A', 'E'], midis: [64, 59, 55, 50, 45, 40] }; }
  };
  win.window = win;

  class CustomEvent { constructor(t, i = {}) { this.type = t; this.detail = i.detail; } }
  class Event { constructor(t) { this.type = t; } }
  class MutationObserver { observe() {} }

  const ctx = vm.createContext({
    window: win,
    localStorage: win.localStorage,
    document: doc,
    CustomEvent,
    Event,
    MutationObserver,
    setTimeout, clearTimeout, setInterval, clearInterval,
    console, Math, Array, Object, Set, Map, JSON, Number, String, Boolean, Error, RegExp, Date, Float32Array
  });

  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'studio_state.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'bassline_circle.js'), 'utf8'), ctx);

  // Ensure elements exist in doc
  void [cofSvg, cofStaffSvg, cofSigText, cofModes, circleHint, circleCore, cofTabPre, cofProgList, cofChords];
  return { win, eng: win.BasslineCircleEngine };
}

function makeFakeAudioContext() {
  const makeParam = (val = 0) => ({
    value: val,
    setTargetAtTime(v) { this.value = v; },
    setValueAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { this.value = v; },
    cancelAndHoldAtTime() {}
  });
  const makeNode = (extra = {}) => ({
    connect(dest) { return dest; },
    disconnect() {},
    ...extra
  });
  return {
    currentTime: 1.0,
    sampleRate: 48000,
    state: 'running',
    destination: makeNode(),
    resume: async () => {},
    createGain: () => makeNode({ gain: makeParam(1) }),
    createBiquadFilter: () => makeNode({ type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), gain: makeParam(0) }),
    createDynamicsCompressor: () => makeNode({ threshold: makeParam(-24), ratio: makeParam(4), attack: makeParam(0.01), release: makeParam(0.25) }),
    createWaveShaper: () => makeNode({ curve: null, oversample: 'none' }),
    createDelay: () => makeNode({ delayTime: makeParam(0) }),
    createConvolver: () => makeNode({ buffer: null }),
    createOscillator: () => makeNode({ type: 'sine', frequency: makeParam(440), start() {}, stop() {}, onended: null }),
    createBufferSource: () => makeNode({ buffer: null, playbackRate: makeParam(1), start() {}, stop() {}, onended: null }),
    createAnalyser: () => makeNode({ fftSize: 512, getFloatTimeDomainData() {} }),
    createBuffer: (ch, len, sr) => {
      const channels = Array.from({ length: ch }, () => new Float32Array(len));
      return { numberOfChannels: ch, length: len, sampleRate: sr, duration: len / sr, getChannelData: i => channels[i] };
    }
  };
}

function bootFxAndSampler() {
  const storage = new Map();
  const { elements, makeEl } = makeMinimalDom(storage);
  const main = makeEl('main');
  const practice = makeEl('section');
  main.append(practice);

  const fxCreated = new Map();
  const makeRackEl = (tag) => {
    const el = makeEl(tag);
    el.querySelector = sel => {
      if (sel.startsWith('#')) {
        const id = sel.slice(1);
        if (!fxCreated.has(id)) fxCreated.set(id, makeEl('div', id));
        return fxCreated.get(id);
      }
      return makeEl('div');
    };
    el.querySelectorAll = sel => (sel === 'button' ? [makeEl('button'), makeEl('button'), makeEl('button'), makeEl('button')] : []);
    return el;
  };

  const doc = {
    body: main,
    hidden: false,
    getElementById: id => elements.get(id) || fxCreated.get(id) || null,
    createElement: makeRackEl,
    createElementNS: (_ns, t) => makeEl(t),
    querySelector: sel => sel === '.practice-zone' ? practice : (sel === 'main' ? main : null),
    querySelectorAll: () => [],
    addEventListener() {}
  };

  const audioCtx = makeFakeAudioContext();
  const win = {
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) },
    addEventListener() {},
    dispatchEvent() {},
    createStudioAudioContext: () => audioCtx
  };
  win.window = win;

  class CustomEvent { constructor(t, i = {}) { this.type = t; this.detail = i.detail; } }
  class Event { constructor(t) { this.type = t; } }

  const ctx = vm.createContext({
    window: win,
    localStorage: win.localStorage,
    document: doc,
    CustomEvent, Event,
    customElements: { get: () => null },
    Option: class { constructor(t = '', v = '') { this.text = t; this.value = v; } },
    crypto: { randomUUID: () => String(Math.random()) },
    setTimeout, clearTimeout, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    console, Math, Array, Object, Set, Map, WeakMap, JSON, Number, String, Boolean, Error, RegExp, Date, Float32Array, Promise
  });

  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_profiles.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'studio_state.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'instrument_sampler.js'), 'utf8'), ctx);
  const fxCode = fs.readFileSync(path.join(ROOT, 'bassline_fx.js'), 'utf8')
    .replace(/\}\)\(\);\s*$/, ';window.__fxTest = { effects, normaliseChain };})();');
  vm.runInContext(fxCode, ctx);

  return { win, audioCtx };
}

function extractFallbackAndMatching() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const script = extractScriptFromHtml(html);
  const fbMatch = script.match(/(?:let\s+(?:listenBuffer|coarseBuf|coarsePref|coarseScores)[^;]*;\s*)*function fallbackPitch\(buffer, sampleRate\)\s*\{[\s\S]*?\n\s{6}\}/);
  const mpMatch = script.match(/function matchingPositions\(freq\)\s*\{[\s\S]*?\n\s{6}\}/);
  if (!fbMatch || !mpMatch) throw new Error('Could not locate fallbackPitch or matchingPositions in index.html');

  const fftCode = fs.readFileSync(path.join(ROOT, 'vendor/fft.js'), 'utf8').replace(/\bexport\s+default\s+FFT\s*;/, '');
  const ctx = vm.createContext({
    profile: { minFrequency: 30, maxFrequency: 1200 },
    openFreqs: [98, 73.42, 55, 41.2, 30.87],
    stringCount: 5,
    frets: 24,
    a4Ratio: () => 1,
    window: { tunerTargetString: null },
    Math, Float32Array, Float64Array, Int32Array, Array, Number
  });
  vm.runInContext(fftCode, ctx);
  vm.runInContext(`let coarseBuf = null, coarsePref = null, coarseScores = null;\n${fbMatch[0].replace(/let\s+(?:listenBuffer|coarseBuf|coarsePref|coarseScores)[^;]*;\s*/g, '')}\n${mpMatch[0]}`, ctx);
  return {
    fallbackPitch: ctx.fallbackPitch,
    matchingPositions: ctx.matchingPositions
  };
}

function makeSineBuffer(freq, sampleRate = 48000, len = 8192) {
  const buf = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    buf[i] = 0.25 * Math.sin(2 * Math.PI * freq * i / sampleRate) +
             0.08 * Math.sin(4 * Math.PI * freq * i / sampleRate);
  }
  return buf;
}

function bench(name, iterations, fn) {
  // Warmup
  for (let i = 0; i < Math.min(5, iterations); i++) fn(i);
  const t0 = performance.now();
  for (let i = 0; i < iterations; i++) fn(i);
  const elapsed = performance.now() - t0;
  const perOpUs = (elapsed / iterations) * 1000;
  console.log(`${name.padEnd(42)} ${String(iterations).padStart(7)} iters | ${elapsed.toFixed(2).padStart(8)} ms | ${perOpUs.toFixed(2).padStart(9)} us/op`);
  return { name, iterations, elapsed, perOpUs };
}

(function main() {
  console.log('=== Electric Instruments Studio Performance Benchmark ===');

  // 1. Pitch detection & matchingPositions
  const { fallbackPitch, matchingPositions } = extractFallbackAndMatching();
  const bassE1 = makeSineBuffer(41.203, 48000, 8192);
  const guitarA2 = makeSineBuffer(110.0, 48000, 8192);
  const [fE1] = fallbackPitch(bassE1, 48000);
  const [fA2] = fallbackPitch(guitarA2, 48000);
  if (Math.abs(fE1 - 41.203) / 41.203 > 0.015 || Math.abs(fA2 - 110.0) / 110.0 > 0.015) {
    throw new Error(`fallbackPitch accuracy regression: E1=${fE1}, A2=${fA2}`);
  }
  bench('fallbackPitch (8192 samples, E1+A2)', 200, i => fallbackPitch(i & 1 ? bassE1 : guitarA2, 48000));
  bench('matchingPositions (5-str x 24-fret)', 5000, i => matchingPositions(41.2 + (i % 100) * 2.5));

  // 2. FX Reverb & WaveShaper
  const { win: fxWin, audioCtx } = bootFxAndSampler();
  const fxEffects = fxWin.__fxTest?.effects;
  if (fxEffects) {
    const revParams = { decay: 1.5, mix: 18 };
    const revRt = fxEffects.reverb.build(audioCtx, revParams);
    bench('FX reverb.update (mix tweak)', 50, i => { revParams.mix = 10 + (i % 50); revRt.update(); });
    revRt.dispose();

    const drvParams = { drive: 32, tone: 2600, level: 80 };
    const drvRt = fxEffects.drive.build(audioCtx, drvParams);
    bench('FX drive.update (tone/level tweak)', 5000, i => { drvParams.tone = 1000 + (i % 4000); drvRt.update(); });
    drvRt.dispose();
  }

  // 3. Sampler nearest-sample lookup & playNote
  const sampler = fxWin.InstrumentSampleEngine;
  sampler.context; // init context
  const bank = sampler.bank();
  bank.samples.forEach(s => { s.buffer = { duration: 4.0 }; });
  bench('sampler.playNote (cached sample)', 5000, i => {
    sampler.playNote({ stringIndex: (i % 4) + 1, fret: i % 12, midi: 28 + (i % 24), frequency: 41.2 * Math.pow(2, (i % 24) / 12), duration: 0.5 });
  });
  sampler.stopAll();

  // 4. Circle theory & voicing
  const { win: cWin, eng } = bootCircleAndState();
  const tuning = cWin.InstrumentProfiles.guitar.tunings.EADGBE;
  bench('getDiatonicContext (repeated queries)', 10000, i => eng.getDiatonicContext(i % 12, eng.MODES[i % 7].id, { seventh: (i & 1) === 0 }));
  const ctxC = eng.getDiatonicContext(0, 'major', { seventh: true });
  bench('buildGuitarChordVoicing (repeated)', 10000, i => eng.buildGuitarChordVoicing(ctxC.chords[i % 7], ['strum', 'arpeggio', 'power', 'shell'][i % 4], tuning));
})();
