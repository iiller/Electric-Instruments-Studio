const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function makeClassList(el) {
  const set = new Set();
  const sync = () => {
    el._attrs.set('class', [...set].join(' '));
  };
  return {
    add(...tokens) { tokens.forEach(t => t && set.add(t)); sync(); },
    remove(...tokens) { tokens.forEach(t => set.delete(t)); sync(); },
    toggle(token, force) {
      const has = set.has(token);
      const next = force === undefined ? !has : Boolean(force);
      if (next) set.add(token);
      else set.delete(token);
      sync();
      return next;
    },
    contains(token) { return set.has(token); },
    _syncFromString(str) {
      set.clear();
      String(str || '').trim().split(/\s+/).filter(Boolean).forEach(t => set.add(t));
    }
  };
}

function makeElement(tagName, id = '') {
  const el = {
    tagName: String(tagName).toUpperCase(),
    children: [],
    parentElement: null,
    style: { setProperty() {} },
    dataset: {},
    _attrs: new Map(),
    _listeners: new Map(),
    _text: '',
    _html: '',
    value: '',
    options: [],
    hidden: false,
    checked: true,
    setAttribute(k, v) {
      this._attrs.set(k, String(v));
      if (k === 'id') this.id = String(v);
      if (k === 'class') this.classList._syncFromString(v);
      if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v);
    },
    getAttribute(k) { return this._attrs.get(k) ?? null; },
    removeAttribute(k) { this._attrs.delete(k); },
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      const event = evt || {};
      event.target ??= this;
      event.preventDefault ??= () => {};
      event.stopPropagation ??= () => {};
      const list = this._listeners.get(event.type) || [];
      list.forEach(fn => fn.call(this, event));
      return true;
    },
    click() {
      this.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} });
    },
    focus() {},
    append(...nodes) {
      nodes.forEach(n => {
        if (!n) return;
        if (typeof n === 'string') return;
        n.parentElement = this;
        this.children.push(n);
      });
    },
    after(...nodes) {
      if (!this.parentElement) return;
      const idx = this.parentElement.children.indexOf(this);
      nodes.forEach((n, offset) => {
        n.parentElement = this.parentElement;
        this.parentElement.children.splice(idx + 1 + offset, 0, n);
      });
    },
    replaceChildren(...nodes) {
      this.children = [];
      this.append(...nodes);
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      const results = [];
      const match = node => {
        if (sel.startsWith('#')) return node.id === sel.slice(1);
        if (sel.startsWith('.')) return node.classList.contains(sel.slice(1));
        if (sel.startsWith('[') && sel.endsWith(']')) {
          const inner = sel.slice(1, -1);
          const [k, v] = inner.split('=');
          if (v !== undefined) return node.getAttribute(k) === v.replace(/['"]/g, '');
          return node._attrs.has(k) || (k.startsWith('data-') && Object.hasOwn(node.dataset, k.slice(5)));
        }
        return node.tagName === sel.toUpperCase();
      };
      const walk = node => {
        for (const child of node.children) {
          if (match(child)) results.push(child);
          walk(child);
        }
      };
      walk(this);
      return results;
    }
  };

  el.classList = makeClassList(el);
  if (id) el.id = id;

  Object.defineProperty(el, 'className', {
    get() { return el._attrs.get('class') || ''; },
    set(v) { el.setAttribute('class', v); }
  });

  Object.defineProperty(el, 'textContent', {
    get() { return el._text; },
    set(v) { el._text = String(v ?? ''); }
  });

  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; },
    set(v) {
      el._html = String(v ?? '');
      // Parse lightweight id/tag nodes needed for bassline_circle.js selectors
      el.children = [];
      const stack = [el];
      const regex = /<(\/?)([a-zA-Z0-9-]+)([^>]*)>/g;
      let m;
      while ((m = regex.exec(el._html))) {
        const [, closing, tName, attrs] = m;
        if (closing) { if (stack.length > 1) stack.pop(); continue; }
        const child = makeElement(tName);
        const attrRegex = /([a-zA-Z0-9-]+)=["']([^"']*)["']/g;
        let a;
        while ((a = attrRegex.exec(attrs))) child.setAttribute(a[1], a[2]);
        stack.at(-1).append(child);
        if (!['input', 'br', 'hr', 'img'].includes(tName) && !attrs.endsWith('/')) stack.push(child);
      }
    }
  });

  return el;
}

function boot(initial = {}, denied = false) {
const storage = new Map(Object.entries(initial));
const localStorage = {
  getItem(k) { if (denied) throw Error('storage denied'); return storage.get(k) ?? null; },
  setItem(k, v) { if (denied) throw Error('storage full'); storage.set(k, v); }
};
const timers = new Map();
let timerId = 0;
const setTimeout = fn => { timers.set(++timerId, fn); return timerId; };
const clearTimeout = id => timers.delete(id);
const setInterval = () => ++timerId;
const clearInterval = () => {};
const body = makeElement('body');
const main = makeElement('main');
const practiceZone = makeElement('section');
practiceZone.className = 'practice-zone';
const keySelect = makeElement('select', 'key');
['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].forEach(k => {
  keySelect.options.push({ value: k });
});
keySelect.value = 'C';

const modeSelect = makeElement('select', 'mode');
['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian', 'pentatonic', 'minorPentatonic', 'blues'].forEach(m => {
  modeSelect.options.push({ value: m });
});
modeSelect.value = 'major';

const metroBpm = makeElement('input', 'metroBpm');
metroBpm.value = '105';
const metroPillText = makeElement('span', 'metroPillText');

main.append(practiceZone, keySelect, modeSelect, metroBpm, metroPillText);
body.append(main);

const docListeners = new Map();
const document = {
  body,
  hidden: false,
  createElement(tag) { return makeElement(tag); },
  createElementNS(_ns, tag) { return makeElement(tag); },
  querySelector(sel) {
    if (sel === 'main') return main;
    return body.querySelector(sel);
  },
  addEventListener(type, fn) {
    if (!docListeners.has(type)) docListeners.set(type, []);
    docListeners.get(type).push(fn);
  }
};

const winListeners = new Map();
const dispatchedEvents = [];
const playedNotes = [];
const windowObj = {
  basslineSettings: { accidental: 'sharp', a4: 440 },
  InstrumentSampleEngine: {
    context: {
      currentTime: 0,
      destination: {},
      createBiquadFilter() { return { type: '', frequency: { value: 0 }, connect(n) { return n; }, disconnect() {} }; },
      createGain() { return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect(n) { return n; }, disconnect() {} }; },
      createOscillator() { return { type: '', frequency: { setValueAtTime() {} }, connect(n) { return n; }, start() {}, stop() {} }; }
    },
    async unlock() {},
    playNote(note) { playedNotes.push(note); }
  },
  getInstrumentTuning() {
    return { id: 'BEADG', names: ['G', 'D', 'A', 'E', 'B'], midis: [43, 38, 33, 28, 23] };
  },
  addEventListener(type, fn) {
    if (!winListeners.has(type)) winListeners.set(type, []);
    winListeners.get(type).push(fn);
  },
  dispatchEvent(evt) {
    dispatchedEvents.push(evt);
    (winListeners.get(evt.type) || []).forEach(fn => fn(evt));
  }
};

class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
}
class Event {
  constructor(type) { this.type = type; }
}
class MutationObserver {
  observe() {}
}

vm.runInNewContext(fs.readFileSync(require.resolve('../instrument_profiles.js'), 'utf8'), { window: windowObj });
windowObj.InstrumentProfile = windowObj.InstrumentProfiles.bass;
windowObj.StudioStorage = { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) };
vm.runInNewContext(fs.readFileSync(require.resolve('../bassline_circle.js'), 'utf8'), {
  localStorage, window: windowObj,
  document,
  CustomEvent,
  Event,
  MutationObserver,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval
});

return { engine: windowObj.BasslineCircleEngine, main, keySelect, modeSelect, metroBpm, dispatchedEvents, windowObj, storage, timers, playedNotes };
}

(async () => {
const { engine, main, keySelect, modeSelect, metroBpm, dispatchedEvents, windowObj, storage, timers, playedNotes } = boot();
assert(engine, 'BasslineCircleEngine should be exposed on window');

// 1. Verify 12 circle positions & canonical spellings
const expectedMajors = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
const expectedMinors = ['Am', 'Em', 'Bm', 'F♯m', 'C♯m', 'G♯m', 'D♯m', 'B♭m', 'Fm', 'Cm', 'Gm', 'Dm'];
for (let pos = 0; pos < 12; pos++) {
  const slot = engine.getWheelSlotLabels(pos, false);
  assert.equal(slot.majorDisplay, expectedMajors[pos], `Major at pos ${pos}`);
  assert.equal(slot.minorDisplay, expectedMinors[pos], `Minor at pos ${pos}`);
}
assert.equal(engine.getWheelSlotLabels(6, true).majorDisplay, 'G♭');
assert.equal(engine.getWheelSlotLabels(6, true).minorDisplay, 'E♭m');
assert.equal(engine.getWheelSlotLabels(6, true).dimDisplay, 'F°');

// 2. Verify Diatonic Context accuracy across key/mode combinations
const arr = x => [...x];
const cMaj = engine.getDiatonicContext('C', 'major', { seventh: true });
assert.deepEqual(arr(cMaj.chords.map(c => c.symbol)), ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5']);
assert.deepEqual(arr(cMaj.chords.map(c => c.roman)), ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
assert.deepEqual(arr(cMaj.chords.map(c => c.func)), ['T', 'S', 'T', 'S', 'D', 'T', 'D']);

const aMin = engine.getDiatonicContext('A', 'minor', { seventh: true });
assert.deepEqual(arr(aMin.chords.map(c => c.symbol)), ['Am7', 'Bm7♭5', 'Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7']);
assert.deepEqual(arr(aMin.chords.map(c => c.roman)), ['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII']);

const aDorian = engine.getDiatonicContext('A', 'dorian', { seventh: true });
assert.equal(aDorian.sigCount, 1);
assert.deepEqual(arr(aDorian.chords.map(c => c.symbol)), ['Am7', 'Bm7', 'Cmaj7', 'D7', 'Em7', 'F♯m7♭5', 'Gmaj7']);
assert.deepEqual(arr(aDorian.chords.map(c => c.roman)), ['i', 'ii', '♭III', 'IV', 'v', 'vi°', '♭VII']);

const ebMaj = engine.getDiatonicContext('D#', 'major', { seventh: true });
assert.equal(ebMaj.sigCount, -3);
assert.deepEqual(arr(ebMaj.scaleNotesDisplay), ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D']);
assert.deepEqual(arr(ebMaj.chords.map(c => c.symbol)), ['E♭maj7', 'Fm7', 'Gm7', 'A♭maj7', 'B♭7', 'Cm7', 'Dm7♭5']);

const dMix = engine.getDiatonicContext('D', 'mixolydian', { seventh: true });
assert.equal(dMix.sigCount, 1);
assert.deepEqual(arr(dMix.chords.map(c => c.symbol)), ['D7', 'Em7', 'F♯m7♭5', 'Gmaj7', 'Am7', 'Bm7', 'Cmaj7']);

const fsMaj = engine.getDiatonicContext('F#', 'major', { seventh: true, flat6: false });
const gbMaj = engine.getDiatonicContext('F#', 'major', { seventh: true, flat6: true });
assert.equal(fsMaj.sigCount, 6);
assert.equal(gbMaj.sigCount, -6);
assert.equal(fsMaj.chords[6].symbol, 'E♯m7♭5');
assert.equal(gbMaj.chords[6].symbol, 'Fm7♭5');

// 3. Exhaustive check across all 12 roots x 7 modes = 84 contexts
const sharpSet = new Set(engine.SHARP_PCS);
for (let pc = 0; pc < 12; pc++) {
  for (const mode of engine.MODES) {
    const ctx = engine.getDiatonicContext(pc, mode.id, { seventh: true });
    assert.equal(ctx.chords.length, 7);
    const wheelCoords = new Set();
    ctx.chords.forEach(chord => {
      assert(sharpSet.has(chord.rootSharp), `Invalid rootSharp ${chord.rootSharp}`);
      chord.tonesPc.forEach(t => assert(sharpSet.has(t), `Invalid tonePc ${t}`));
      wheelCoords.add(`${chord.wheelPos}:${chord.wheelRing}`);
      const dPos = (chord.wheelPos - ctx.parentPos + 12) % 12;
      assert(dPos === 0 || dPos === 1 || dPos === 11, `Wheel coord ${chord.wheelPos} outside keyhole of parent ${ctx.parentPos}`);
    });
    assert.equal(wheelCoords.size, 7, `All 7 chords must map to distinct keyhole wedges (${pc} ${mode.id})`);
  }
}

// 4. Walking Bass & TAB generator invariants
const fourStringTuning = { id: 'EADG', names: ['G', 'D', 'A', 'E'], midis: [43, 38, 33, 28] };
const fiveStringTuning = { id: 'BEADG', names: ['G', 'D', 'A', 'E', 'B'], midis: [43, 38, 33, 28, 23] };

for (const preset of Object.values(engine.PROG_PRESETS)) {
  for (const modeId of ['major', 'minor', 'dorian', 'mixolydian']) {
    const ctx = engine.getDiatonicContext('G', modeId, { seventh: true });
    const specs = (preset[modeId] || (engine.MODES.find(m => m.id === modeId).isMinorFamily ? preset.minor : preset.major));
    const bars = engine.generateBasslineBars(ctx, specs, 'walking', fiveStringTuning);
    assert.equal(bars.length, specs.length);
    for (let i = 0; i < bars.length; i++) {
      const cur = bars[i];
      const next = bars[(i + 1) % bars.length];
      assert.equal(cur.beats.length, 4);
      assert.equal(Math.abs(cur.beats[3].midi - next.beats[0].midi), 1, 'Walking beat 4 must be ±1 semitone chromatic approach to next root');
      cur.beats.forEach(b => assert(b.midi >= 23 && b.midi <= 56, `MIDI ${b.midi} in playable bass range`));
    }
    const tab4 = engine.mapNotesToBassTab(engine.generateBasslineBars(ctx, specs, 'walking', fourStringTuning), fourStringTuning);
    const tab5 = engine.mapNotesToBassTab(bars, fiveStringTuning);
    assert.equal(tab4.text.split('\n').length, 5); // header + 4 strings
    assert.equal(tab5.text.split('\n').length, 6); // header + 5 strings
    tab4.bars.forEach(bar => bar.beats.forEach(b => {
      assert(b.fret >= 0 && b.fret <= 15);
      assert.equal(fourStringTuning.midis[b.stringIndex - 1] + b.fret, b.midi);
    }));
  }
}

// 5. DOM mount, 36 wedges, click interactions & fretboard events
const circleSection = main.querySelector('.circle-fifths');
assert(circleSection, 'circle-fifths section should mount in main');
const wedges = circleSection.querySelectorAll('.cof-wedge');
assert.equal(wedges.length, 36, 'Wheel should render 36 wedges (12 positions x 3 rings)');

// Click D major wedge (pos = 2, ring = major)
const dMajorWedge = wedges.find(w => w.getAttribute('data-pos') === '2' && w.getAttribute('data-ring') === 'major');
assert(dMajorWedge);
dMajorWedge.click();
assert.equal(keySelect.value, 'D');
assert.equal(modeSelect.value, 'major');
assert(playedNotes.length >= 1, 'Clicking wedge should audition bass root');

// Click 2nd diatonic chord card (Em7 in D major)
const chordChips = circleSection.querySelectorAll('.circle-chord-chip');
assert.equal(chordChips.length, 7);
dispatchedEvents.length = 0;
chordChips[1].click();
const chordEvent = dispatchedEvents.find(e => e.type === 'basslinechordselect');
assert(chordEvent, 'Clicking chord card should dispatch basslinechordselect');
assert.equal(chordEvent.detail.root, 'E');
assert.equal(chordEvent.detail.keyRoot, 'D');
assert.deepEqual(arr(chordEvent.detail.tones), ['E', 'G', 'B', 'D']);
assert.equal(chordEvent.detail.intervals.E, 'R');
assert.equal(chordEvent.detail.intervals.G, '♭3');

// Append chord via '+' button
const addBtns = circleSection.querySelectorAll('.chord-add-btn');
const beforeBars = circleSection.querySelectorAll('.cof-bar-card').length;
addBtns[2].click();
const afterBars = circleSection.querySelectorAll('.cof-bar-card').length;
assert.equal(afterBars, beforeBars + 1, 'Clicking + should add a bar to progression');

// Regression: CCW/CW stepping in Dorian mode must advance strictly by +5 / +7 semitones
keySelect.value = 'A';
modeSelect.value = 'dorian';
keySelect.dispatchEvent(new Event('change'));
circleSection.querySelector('#cofStepCCW').click();
assert.equal(keySelect.value, 'D', 'A Dorian CCW step must move to D Dorian');
assert.equal(modeSelect.value, 'dorian');
circleSection.querySelector('#cofStepCW').click();
assert.equal(keySelect.value, 'A', 'D Dorian CW step must return to A Dorian');

// Regression: BPM chip click must advance tempo directly even without metronome focus
const bpmBefore = Number(metroBpm.value);
circleSection.querySelector('#cofBpmBadge').click();
assert.notEqual(Number(metroBpm.value), bpmBefore, 'Clicking BPM chip should change BPM');

console.log('bassline_circle.test.cjs: all assertions passed');

// Saved custom progressions survive a new page context; malformed storage is safe.
const savedKey = 'circle.state';
const saved = JSON.parse(storage.get(savedKey));
assert(saved, 'Circle state must be persisted');
const custom = { ...saved, progPreset: '', progSpecs: [{ d: 1 }, { d: 4, forceDom7: true }],
  seventh: false, rotateToTop: true, bassStyle: 'root5', padEnabled: false };
const restored = boot({ [savedKey]: JSON.stringify(custom) });
const panel = restored.main.querySelector('.circle-fifths');
assert.equal(panel.querySelectorAll('.cof-bar-card').length, 2);
assert.equal(panel.querySelector('#cofRotateMode').getAttribute('aria-pressed'), 'true');
assert.equal(panel.querySelector('[data-seventh="0"]').getAttribute('aria-pressed'), 'true');
assert.equal(panel.querySelector('[data-style="root5"]').getAttribute('aria-pressed'), 'true');
assert.deepEqual(JSON.parse(restored.storage.get(savedKey)).progSpecs, custom.progSpecs);
panel.querySelector('#cofProgClear').click();
assert.deepEqual(JSON.parse(restored.storage.get(savedKey)).progSpecs, []);
assert.equal(boot(Object.fromEntries(restored.storage)).main.querySelectorAll('.cof-bar-card').length, 0);
panel.querySelector('#cofProgReset').click();
assert.equal(JSON.parse(restored.storage.get(savedKey)).progSpecs.length, 4);
for (const bad of ['{bad', 'null', '[]', '{"progSpecs":[{"d":-1}],"progPreset":"__proto__","seventh":"yes"}',
  '{"progSpecs":[{"d":7}],"bassStyle":"__proto__"}']) {
  const app = boot({ [savedKey]: bad });
  assert.equal(app.main.querySelectorAll('.cof-bar-card').length, 4);
}
boot({}, true);

// Exercise scheduled beat highlight, then stop with and without a manual chord.
for (const selected of [false, true]) {
  const app = boot();
  const p = app.main.querySelector('.circle-fifths');
  if (selected) p.querySelectorAll('.circle-chord-chip')[1].click();
  const original = app.dispatchedEvents.filter(e => e.type === 'basslinechordselect').at(-1);
  p.querySelector('#cofProgPlay').click();
  await new Promise(setImmediate);
  for (const fn of [...app.timers.values()]) fn();
  assert(app.dispatchedEvents.some(e => e.type === 'basslinechordselect'), 'Playback highlights chord');
  app.dispatchedEvents.length = 0;
  p.querySelector('#cofProgPlay').click();
  const last = app.dispatchedEvents.at(-1);
  assert.equal(last?.type, selected ? 'basslinechordselect' : 'basslinechordclear');
  if (selected) assert.deepEqual(last.detail, original.detail);
}
// Stopping while AudioContext unlock is pending must cancel startup.
const pending = boot();
let resumeAudio;
pending.windowObj.InstrumentSampleEngine.unlock = () => new Promise(resolve => { resumeAudio = resolve; });
const pendingPlay = pending.main.querySelector('#cofProgPlay');
pendingPlay.click();
assert.equal(pendingPlay.getAttribute('aria-pressed'), 'true');
pendingPlay.click();
resumeAudio();
await new Promise(setImmediate);
assert.equal(pendingPlay.getAttribute('aria-pressed'), 'false');
assert.equal(pending.timers.size, 0);
console.log('bassline_circle.test.cjs: persistence and playback regressions passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
