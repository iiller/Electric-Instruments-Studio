const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const sources = [];
const cutoffs = [];
const requests = [];
let firstClick;
let finishLoading;
const gate = new Promise(resolve => { finishLoading = resolve; });
const param = () => ({
  value: 0, setValueAtTime() {}, linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {}, cancelAndHoldAtTime() {}
});
const node = () => ({ connect(next) { return next; }, disconnect() {} });
class AudioContext {
  currentTime = 0;
  state = 'suspended';
  destination = node();
  async resume() { this.state = 'running'; }
  async decodeAudioData() { return { duration: 1 }; }
  createGain() { return { ...node(), gain: param() }; }
  createBiquadFilter() {
    const filter = { ...node(), frequency: param(), Q: param() };
    cutoffs.push(filter.frequency);
    return filter;
  }
  createOscillator() { return this.createSource('synth'); }
  createBufferSource() { return this.createSource('recording'); }
  createSource(kind) {
    const source = {
      ...node(), kind, frequency: param(), playbackRate: param(),
      start() {}, stop(when) { this.end = when; }
    };
    sources.push(source);
    return source;
  }
}

const window = {};
const document = { addEventListener(_event, callback) { firstClick = callback; } };
const fetch = async url => {
  requests.push(url);
  await gate;
  return { ok: !url.endsWith('/E1.mp3'), async arrayBuffer() {} };
};
vm.runInNewContext(fs.readFileSync(require.resolve('../instrument_profiles.js'), 'utf8'), { window });
window.InstrumentProfile = window.InstrumentProfiles.bass;
window.createStudioAudioContext = () => new AudioContext({ latencyHint: 'interactive' });
window.addEventListener = () => {};
vm.runInNewContext(fs.readFileSync(require.resolve('../instrument_sampler.js'), 'utf8'), {
  window, document, AudioContext, fetch
});

(async () => {
  const sampler = window.InstrumentSampleEngine;
  const play = (stringIndex, fret, midi) => sampler.playNote({
    stringIndex, fret, midi, frequency: 440 * 2 ** ((midi - 69) / 12)
  });
  firstClick();
  assert.equal(sampler.context.state, 'running');
  assert.equal(new Set(requests).size, 17);
  play(4, 0, 28);
  assert.deepEqual(sources.map(source => source.kind), ['synth', 'synth']);
  finishLoading();
  await new Promise(setImmediate);
  play(4, 0, 28);
  assert.equal(sources.at(-1).kind, 'synth');
  play(1, 0, 43);
  const openG = sources.at(-1);
  assert.equal(openG.kind, 'recording');
  play(2, 5, 43);
  assert.equal(openG.end, 0.65);
  assert.equal(sources.at(-1).playbackRate.value, 1);
  assert(cutoffs.at(-1).value < cutoffs.at(-2).value);
  sampler.context.currentTime = 0.1;
  play(1, 1, 44);
  assert.equal(openG.end, 0.1 + 0.035);
  assert.equal(sources.at(-1).playbackRate.value, 2 ** (1 / 12));
})().catch(error => { console.error(error); process.exitCode = 1; });
