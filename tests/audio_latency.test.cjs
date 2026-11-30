const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
for (const legacy of [false, true]) {
  const calls = [];
  const window = { AudioContext: class {
    constructor(options) { calls.push(options); if (legacy && options) throw Error('Options unsupported'); this.state = 'running'; }
  } };
  vm.runInNewContext(fs.readFileSync(require.resolve('../studio_audio.js'), 'utf8'), { window, setInterval() {} });
  window.createStudioAudioContext();
  assert.equal(calls[0].latencyHint, 'interactive');
  assert.equal(calls.length, legacy ? 2 : 1);
  assert.equal(window.studioLatencyText({ baseLatency: .005, outputLatency: .007 }), '延迟约 12 ms');
  assert.equal(window.studioLatencyText({ baseLatency: .008 }), '延迟约 8 ms');
  assert.equal(window.studioLatencyText({ outputLatency: .009 }), '延迟约 9 ms');
  assert.equal(window.studioLatencyText({ baseLatency: NaN, outputLatency: -1 }), '延迟估算不可用');
}
console.log('audio_latency.test.cjs: interactive hint, legacy fallback and latency diagnostics passed');
