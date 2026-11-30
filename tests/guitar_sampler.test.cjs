const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function boot(allMissing = false) {
  const sources = [], requests = [], envelopes = [], filters = [];
  let releaseLoading, firstClick;
  const gate = new Promise(resolve => { releaseLoading = resolve; });
  const param = () => ({
    value: 0, events: [],
    setValueAtTime(...args) { this.events.push(['set', ...args]); },
    linearRampToValueAtTime(...args) { this.events.push(['ramp', ...args]); },
    exponentialRampToValueAtTime(...args) { this.events.push(['exp', ...args]); },
    cancelAndHoldAtTime(...args) { this.events.push(['hold', ...args]); }
  });
  const node = () => ({ connect(next) { return next; }, disconnect() { this.disconnected = true; } });
  class AudioContext {
    currentTime = 0;
    state = 'suspended';
    destination = node();
    async resume() { this.state = 'running'; }
    async decodeAudioData(url) {
      if (url.endsWith('/C3.mp3')) throw Error('broken audio');
      return { duration: 5, url };
    }
    createGain() { const gain = param(); envelopes.push(gain); return { ...node(), gain }; }
    createBiquadFilter() { const filter = { ...node(), frequency: param(), Q: param() }; filters.push(filter); return filter; }
    createOscillator() { return this.createSource('synth'); }
    createBufferSource() { return this.createSource('recording'); }
    createSource(kind) {
      const source = {
        ...node(), kind, frequency: param(), playbackRate: param(),
        start(...args) { this.started = args; }, stop(when) { this.end = when; }
      };
      sources.push(source);
      return source;
    }
  }
  const events = new Map();
  const window = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../instrument_profiles.js'), 'utf8'), { window });
window.InstrumentProfile = window.InstrumentProfiles.guitar;
window.createStudioAudioContext = () => new AudioContext({ latencyHint: 'interactive' });
window.addEventListener = (name, fn) => events.set(name, fn);
vm.runInNewContext(fs.readFileSync(require.resolve('../instrument_sampler.js'), 'utf8'), {
    window, AudioContext,
    document: { addEventListener(_event, fn) { firstClick = fn; } },
    fetch: async url => {
      requests.push(url);
      await gate;
      if (url.endsWith('/A2.mp3')) throw Error('network failure');
      return { ok: !allMissing && !url.endsWith('/E2.mp3'), async arrayBuffer() { return url; } };
    }
  });
  return { window, events, sampler: window.InstrumentSampleEngine, sources, requests, envelopes, filters, releaseLoading, firstClick };
}

(async () => {
  const app = boot();
  const { sampler, sources, requests } = app;
  const play = (stringIndex, fret, midi, options) => sampler.playNote({
    stringIndex, fret, midi, frequency: 440 * 2 ** ((midi - 69) / 12), duration: 0.85
  }, options);
  assert.equal(requests.length, 0, 'No sample request before preload or unlock');
  app.firstClick();
  assert.equal(sampler.context.state, 'running');
  assert.equal(new Set(requests).size, 17);
  assert.equal(sampler.preload(), sampler.preload(), 'Preload is shared, not duplicated');
  play(6, 0, 40);
  assert.deepEqual(sources.map(s => s.kind), ['synth', 'synth'], 'Loading must use original synth immediately');
  app.releaseLoading();
  await sampler.preload();
  assert.equal(requests.length, 17);
  for (const midi of [40, 45, 48]) {
    play(6, 0, midi);
    assert.equal(sources.at(-1).kind, 'synth', 'Missing, failed fetch or failed decode must fall back');
  }
  sampler.context.currentTime = 0.1;
  play(5, 0, 43);
  const g = sources.at(-1);
  assert.equal(g.kind, 'recording');
  assert(g.buffer.url.endsWith('/Fs2.mp3'), 'G2 must select nearest F#2 sample');
  assert.equal(g.playbackRate.value, 2 ** (1 / 12));
  assert.equal(g.end, 0.95);
  play(4, 0, 51, { when: 0.2, gainScale: 0.5 });
  assert.equal(g.end, 0.95, 'Different strings must resonate');
  const other = sources.at(-1);
  play(5, 0, 43, { when: 0.3, gainScale: 0.4 });
  assert.equal(g.end, 0.3 + 0.035, 'Same string must fade old voice');
  assert.equal(other.end, 0.2 + 0.85);
  assert(app.envelopes.some(p => p.events.some(e => e[0] === 'hold' && e[1] === 0.3)));
  assert.deepEqual(sources.at(-1).started, [0.3, 0.024]);
  for (const midi of [40, 41, 52, 64, 75, 76]) {
    play(1, 0, midi);
    assert(sources.at(-1).end > sampler.context.currentTime, 'E2-E5 playback must remain audible');
  }
  sampler.playNote({ midi: 69, frequency: 432, duration: 1 }, { gainScale: 0.5 });
  assert(Math.abs(sources.at(-1).playbackRate.value - 432 / 440) < 1e-10, 'Honor A4 calibration');
  const count = sources.length;
  for (const note of [{ midi: NaN, frequency: 440 }, { midi: 69, frequency: 0 }, { midi: 69, frequency: 440, duration: -1 }]) sampler.playNote(note);
  play(1, 0, 64, { when: NaN });
  assert.equal(sources.length, count, 'Invalid inputs do not create nodes');
  const offline = boot(true);
  offline.releaseLoading();
  await offline.sampler.preload();
  await offline.sampler.unlock();
  offline.sampler.playNote({ stringIndex: 6, fret: 0, midi: 40, frequency: 82.4 });
  assert.deepEqual(offline.sources.map(s => s.kind), ['synth', 'synth']);
  const seven = boot();
  seven.releaseLoading();
  await seven.sampler.preload();
  await seven.sampler.unlock();
  const profile = seven.window.InstrumentProfile;
  assert.equal(profile.minFrequency, 50);
  for (const id of ['BEADGBE', 'AEADGBE']) {
    const tuning = profile.tunings[id];
    const frequency = tuning.freqs[6];
    seven.sampler.playNote({ stringIndex: 7, fret: 0, midi: tuning.midis[6], frequency });
    const previous = seven.sources.at(-1);
    assert.equal(previous.kind, 'recording', `${id}: low string uses real guitar sample`);
    assert(previous.buffer.url.endsWith('/Cs2.mp3'));
    assert(Math.abs(previous.playbackRate.value - frequency / (440 * 2 ** ((37 - 69) / 12))) < 1e-10, `${id}: correct B1/A1 pitch`);
    assert.equal(seven.filters.at(-1).frequency.value, 4800, 'Seventh string has its own lowpass cutoff');
    seven.sampler.context.currentTime += .1;
    seven.sampler.playNote({ stringIndex: 6, fret: 3, midi: 43, frequency: 98 });
    assert(seven.filters.at(-1).frequency.value > seven.filters.at(-2).frequency.value);
    assert(previous.end > seven.sampler.context.currentTime + .035, 'Sixth string does not mute seventh');
    seven.sampler.playNote({ stringIndex: 7, fret: 2, midi: tuning.midis[6] + 2, frequency: frequency * 2 ** (2 / 12) });
    assert.equal(previous.end, seven.sampler.context.currentTime + .035, 'Seventh string steals its previous voice');
  }
  offline.sampler.playNote({ stringIndex: 7, fret: 0, midi: 33, frequency: 55 });
  assert.equal(offline.sources.at(-1).kind, 'synth', 'Low A1 retains synth fallback');
  assert.equal(offline.sources.at(-1).frequency.value, 55);
  // Manifest and delivered assets must agree.
  for (const url of requests) assert(fs.statSync(require.resolve('../' + url.slice(2))).size > 1000, url);
  const context = sampler.context;
  app.events.get('instrumentwillchange')();
  assert(sources.every(source => source.end <= context.currentTime + .035), 'Switch releases every scheduled voice');
  app.window.InstrumentProfile = app.window.InstrumentProfiles.bass;
  app.events.get('instrumentchange')();
  await sampler.preload();
  assert.equal(requests.length, 34, 'Switch lazily loads second bank once');
  app.events.get('instrumentwillchange')();
  app.window.InstrumentProfile = app.window.InstrumentProfiles.guitar;
  app.events.get('instrumentchange')();
  await sampler.preload();
  assert.equal(requests.length, 34, 'Returning to cached bank does not refetch');
  assert.equal(sampler.context, context, 'Switch reuses audio context');
  console.log('guitar_sampler.test.cjs: preload, nearest pitch, string muting and fallback passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
