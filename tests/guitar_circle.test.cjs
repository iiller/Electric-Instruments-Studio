const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function makeClassList(el) {
  const set = new Set();
  const sync = () => { el._attrs.set('class', [...set].join(' ')); };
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
      (this._listeners.get(event.type) || []).forEach(fn => fn.call(this, event));
      return true;
    },
    click() {
      this.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} });
    },
    focus() {},
    append(...nodes) {
      nodes.forEach(n => {
        if (!n || typeof n === 'string') return;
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
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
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
['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].forEach(k => keySelect.options.push({ value: k }));
keySelect.value = 'E';
const modeSelect = makeElement('select', 'mode');
['minorPentatonic', 'pentatonic', 'blues', 'major', 'minor', 'dorian', 'mixolydian', 'phrygian', 'lydian', 'locrian'].forEach(m => modeSelect.options.push({ value: m }));
modeSelect.value = 'minorPentatonic';
const metroBpm = makeElement('input', 'metroBpm');
metroBpm.value = '100';
const metroPillText = makeElement('span', 'metroPillText');
main.append(practiceZone, keySelect, modeSelect, metroBpm, metroPillText);
body.append(main);

const document = {
  body,
  hidden: false,
  createElement(tag) { return makeElement(tag); },
  createElementNS(_ns, tag) { return makeElement(tag); },
  querySelector(sel) { return sel === 'main' ? main : body.querySelector(sel); },
  addEventListener() {}
};

const winListeners = new Map();
const dispatchedEvents = [];
const plucks = [];
const windowObj = {
  basslineSettings: { accidental: 'sharp', a4: 440 },
  playGuitarPluck(freq, duration, when, gainScale) {
    plucks.push({ freq, duration, when, gainScale });
  },
  getGuitarAudioContext() { return { currentTime: 0 }; },
  getInstrumentTuning() {
    return { id: 'EADGBE', names: ['e', 'B', 'G', 'D', 'A', 'E'], midis: [64, 59, 55, 50, 45, 40] };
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

class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
class Event { constructor(type) { this.type = type; } }
class MutationObserver { observe() {} }

vm.runInNewContext(fs.readFileSync(require.resolve('../instrument_profiles.js'), 'utf8'), { window: windowObj });
windowObj.InstrumentProfile = windowObj.InstrumentProfiles.guitar;
windowObj.StudioStorage = { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) };
vm.runInNewContext(fs.readFileSync(require.resolve('../bassline_circle.js'), 'utf8'), {
  localStorage, window: windowObj, document, CustomEvent, Event, MutationObserver,
  setTimeout, clearTimeout, setInterval, clearInterval
});

return { engine: windowObj.GuitarCircleEngine, main, keySelect, modeSelect, metroBpm, dispatchedEvents, windowObj, storage, timers, plucks };
}

(async () => {
const { engine, main, keySelect, modeSelect, metroBpm, dispatchedEvents, windowObj, storage, timers, plucks } = boot();
assert(engine, 'GuitarCircleEngine must be exposed');
const arr = x => [...x];

// 1. All 12 roots x 7 modes = 84 contexts
const sharpSet = new Set(engine.SHARP_PCS);
for (let pc = 0; pc < 12; pc++) {
  for (const mode of engine.MODES) {
    const ctx = engine.getDiatonicContext(pc, mode.id, { seventh: true });
    assert.equal(ctx.chords.length, 7);
    const coords = new Set();
    ctx.chords.forEach(c => {
      assert(sharpSet.has(c.rootSharp));
      c.tonesPc.forEach(t => assert(sharpSet.has(t)));
      coords.add(`${c.wheelPos}:${c.wheelRing}`);
    });
    assert.equal(coords.size, 7);
  }
}

// 2. Guitar voicings & 6-string TAB across EADGBE and DADGBE
const stdTuning = { id: 'EADGBE', names: ['e', 'B', 'G', 'D', 'A', 'E'], midis: [64, 59, 55, 50, 45, 40] };
const dropDTuning = { id: 'DADGBE', names: ['e', 'B', 'G', 'D', 'A', 'D'], midis: [64, 59, 55, 50, 45, 38] };
const ctxE = engine.getDiatonicContext('E', 'minor', { seventh: true });

for (const style of ['strum', 'arpeggio', 'power', 'shell']) {
  for (const tuning of [stdTuning, dropDTuning]) {
    const bars = engine.generateGuitarBars(ctxE, engine.PROG_PRESETS.rock.minor, style, tuning);
    assert.equal(bars.length, 4);
    bars.forEach(bar => {
      assert(bar.voicing.notes.length >= 2);
      bar.voicing.notes.forEach(n => {
        assert(n.fret >= 0 && n.fret <= 15);
        assert.equal(tuning.midis[n.stringIndex - 1] + n.fret, n.midi);
      });
    });
    const tab = engine.mapGuitarBarsToTab(bars, style, tuning);
    assert.equal(tab.text.split('\n').length, 7, '6-string TAB must have header + 6 strings');
  }
}

// Every curated open grip must be hit in both chordal styles.
const openShapes = {
  C: 'x32010', Cmaj7: 'x32000', D: 'xx0232', D7: 'xx0212', Dm: 'xx0231', Dm7: 'xx0211',
  E: '022100', E7: '020100', Em: '022000', Em7: '020000', Fmaj7: 'xx3210',
  G: '320003', G7: '320001', A: 'x02220', A7: 'x02020', Am: 'x02210', Am7: 'x02010', B7: 'x21202'
};
const chords = [];
for (let root = 0; root < 12; root++) {
  for (const mode of engine.MODES) {
    for (const seventh of [true, false]) chords.push(...engine.getDiatonicContext(root, mode.id, { seventh }).chords);
  }
}
for (const [symbol, shape] of Object.entries(openShapes)) {
  const chord = chords.find(c => c.symbol === symbol);
  assert(chord, symbol);
  for (const style of ['strum', 'arpeggio']) {
    const v = engine.buildGuitarChordVoicing(chord, style, stdTuning);
    assert.equal([6, 5, 4, 3, 2, 1].map(string => v.notes.find(n => n.stringIndex === string)?.fret ?? 'x').join(''), shape, symbol);
    assert.deepEqual(new Set(v.notes.map(n => n.midi % 12)), new Set(chord.tonesPc.map(engine.pcIndex)), symbol);
  }
}
const ebTuning = { ...stdTuning, id: 'EB', midis: stdTuning.midis.map(m => m - 1) };
const dTuning = { ...stdTuning, id: 'DGCFAD', midis: stdTuning.midis.map(m => m - 2) };
const sevenTunings = ['BEADGBE', 'AEADGBE'].map(id => ({ id, ...windowObj.InstrumentProfiles.guitar.tunings[id] }));
const halfDimBassStrings = new Set();
for (const chord of chords) {
  for (const style of ['strum', 'arpeggio', 'power', 'shell']) {
    for (const tuning of [stdTuning, dropDTuning, ebTuning, dTuning, ...sevenTunings]) {
      const v = engine.buildGuitarChordVoicing(chord, style, tuning);
      assert(v.notes.length >= 2, `${chord.symbol} ${style} ${tuning.id}`);
      assert.equal(new Set(v.notes.map(n => n.stringIndex)).size, v.notes.length);
      for (const n of v.notes) {
        assert(n.stringIndex >= 1 && n.stringIndex <= tuning.midis.length);
        assert(n.fret >= 0 && n.fret <= 15);
        assert.equal(tuning.midis[n.stringIndex - 1] + n.fret, n.midi);
      }
      if (chord.quality === 'm7♭5' && tuning === stdTuning && style !== 'power') {
        const frets = v.notes.map(n => n.fret);
        assert(Math.max(...frets) - Math.min(...frets) <= 4, chord.symbol);
        assert.deepEqual(new Set(v.notes.map(n => n.midi % 12)), new Set(chord.tonesPc.map(engine.pcIndex)));
        halfDimBassStrings.add(v.bassString);
        assert(!(v.notes.some(n => n.stringIndex === 5) && v.notes.some(n => n.stringIndex === 6)));
      }
    }
  }
}
assert.deepEqual([...halfDimBassStrings].sort(), [5, 6]);
for (const tuning of sevenTunings) {
  const root = tuning.id === 'BEADGBE' ? 'B' : 'A';
  const ctx = engine.getDiatonicContext(root, 'minor', { seventh: true });
  for (const style of ['strum', 'arpeggio', 'power', 'shell']) {
    const bars = engine.generateGuitarBars(ctx, [{ d: 0 }], style, tuning);
    assert.equal(bars[0].voicing.bassString, 7, `${tuning.id} ${style}: use low seventh string`);
    assert.equal(bars[0].voicing.bassFret, 0);
    assert.equal(bars[0].voicing.notes[0].midi, tuning.midis[6]);
    assert.equal(engine.mapGuitarBarsToTab(bars, style, tuning).text.split('\n').length, 8, 'Header plus seven TAB rows');
  }
}

// 3. DOM checks: 36 wedges, pluck audition, chord mapping, CCW/CW Dorian, BPM cycling
const circleSection = main.querySelector('.circle-fifths');
assert(circleSection);
const wedges = circleSection.querySelectorAll('.cof-wedge');
assert.equal(wedges.length, 36);

const gMajorWedge = wedges.find(w => w.getAttribute('data-pos') === '1' && w.getAttribute('data-ring') === 'major');
gMajorWedge.click();
assert.equal(keySelect.value, 'G');
assert.equal(modeSelect.value, 'major');
assert(plucks.length >= 3, 'Clicking wedge should strum guitar chord via playGuitarPluck');

dispatchedEvents.length = 0;
circleSection.querySelectorAll('.circle-chord-chip')[4].click(); // D7 in G major
const ev = dispatchedEvents.find(e => e.type === 'basslinechordselect');
assert(ev);
assert.equal(ev.detail.root, 'D');
assert.deepEqual(arr(ev.detail.tones), ['D', 'F#', 'A', 'C']);
assert.equal(ev.detail.intervals.D, 'R');

// Dorian CCW/CW stepping
keySelect.value = 'A';
modeSelect.value = 'dorian';
keySelect.dispatchEvent(new Event('change'));
circleSection.querySelector('#cofStepCCW').click();
assert.equal(keySelect.value, 'D');
assert.equal(modeSelect.value, 'dorian');
circleSection.querySelector('#cofStepCW').click();
assert.equal(keySelect.value, 'A');

// BPM direct cycling
const bpmBefore = Number(metroBpm.value);
circleSection.querySelector('#cofBpmBadge').click();
assert.notEqual(Number(metroBpm.value), bpmBefore);

console.log('guitar_circle.test.cjs: all assertions passed');

// Saved custom progressions survive a new page context; malformed storage is safe.
const savedKey = 'circle.state';
const saved = JSON.parse(storage.get(savedKey));
assert(saved, 'Circle state must be persisted');
const custom = { ...saved, progPreset: '', progSpecs: [{ d: 1 }, { d: 4, forceDom7: true }],
  seventh: false, rotateToTop: true, guitarStyle: 'arpeggio', padEnabled: false };
const restored = boot({ [savedKey]: JSON.stringify(custom) });
const panel = restored.main.querySelector('.circle-fifths');
assert.equal(panel.querySelectorAll('.cof-bar-card').length, 2);
assert.equal(panel.querySelector('#cofRotateMode').getAttribute('aria-pressed'), 'true');
assert.equal(panel.querySelector('[data-seventh="0"]').getAttribute('aria-pressed'), 'true');
assert.equal(panel.querySelector('[data-style="arpeggio"]').getAttribute('aria-pressed'), 'true');
assert.deepEqual(JSON.parse(restored.storage.get(savedKey)).progSpecs, custom.progSpecs);
panel.querySelector('#cofProgClear').click();
assert.deepEqual(JSON.parse(restored.storage.get(savedKey)).progSpecs, []);
assert.equal(boot(Object.fromEntries(restored.storage)).main.querySelectorAll('.cof-bar-card').length, 0);
panel.querySelector('#cofProgReset').click();
assert.equal(JSON.parse(restored.storage.get(savedKey)).progSpecs.length, 4);
for (const bad of ['{bad', 'null', '[]', '{"progSpecs":[{"d":-1}],"progPreset":"__proto__","seventh":"yes"}',
  '{"progSpecs":[{"d":7}],"guitarStyle":"__proto__"}']) {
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
// With a sampler present, every style carries physical string metadata to it.
const sampled = boot();
const sampleNotes = [];
sampled.windowObj.InstrumentSampleEngine = {
  context: { currentTime: 0 }, async unlock() {},
  playNote(note, options) { sampleNotes.push({ note, options }); }
};
const samplePanel = sampled.main.querySelector('.circle-fifths');
for (const style of ['strum', 'arpeggio', 'power', 'shell']) {
  samplePanel.querySelector(`[data-style="${style}"]`).click();
  samplePanel.querySelector('#cofProgPlay').click();
  await new Promise(setImmediate);
  const sent = sampleNotes.splice(0);
  assert(sent.length);
  sent.forEach(({ note, options }) => {
    assert(note.stringIndex >= 1 && note.stringIndex <= 6);
    assert.equal(stdTuning.midis[note.stringIndex - 1] + note.fret, note.midi);
    assert(note.frequency > 0 && note.duration > 0);
    assert(Number.isFinite(options.when) && options.gainScale > 0);
  });
  samplePanel.querySelector('#cofProgPlay').click();
}
console.log('guitar_circle.test.cjs: persistence and playback regressions passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
