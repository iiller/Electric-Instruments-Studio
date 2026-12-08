(() => {
  const host = document.querySelector('.metronome-card');
  const bpm = host?.querySelector('#metroBpm'), top = host?.querySelector('#metroTop'), sub = host?.querySelector('#metroSub'), metroPlay = host?.querySelector('#metroPlay');
  if (!host || !bpm || !top || !sub) return;

  const voices = [['kick', '底鼓'], ['snare', '军鼓'], ['hat', '踩镲']];
  const drum = { rows: {}, volume: 0.72, syncWithMetro: false, preset: 'rock', context: null, timer: 0, next: 0, step: 0 };

  const box = document.createElement('section');
  box.className = 'drum-machine-v2';
  box.innerHTML = `
    <div class="drum-v2-head">
      <div><b>律动鼓机</b><small>跟随节拍器 BPM、拍号与细分，搭配练习低音 Groove</small></div>
      <div class="drum-v2-controls">
        <select id="drumV2Preset" aria-label="鼓机节奏型预设">
          <option value="rock">基础摇滚 Rock</option><option value="funk">放克切分 Funk</option><option value="disco">迪斯科八分 Disco</option>
          <option value="motown">摩城律动 Motown</option><option value="blues">布鲁斯推进 Blues</option><option value="metal">双踩金属 Metal</option><option value="half">半速重拍 Half-Time</option>
        </select>
        <label title="开启后与上方节拍器同步启停"><input type="checkbox" id="drumV2Sync"> 联动节拍器</label>
        <label>音量 <input type="range" id="drumV2Volume" min="0" max="100" value="72"></label>
        <button type="button" id="drumV2Play" aria-pressed="false">▶ 播放鼓机</button>
        <button type="button" id="drumV2Reset">重置</button>
        <button type="button" id="drumV2Clear">清空</button>
      </div>
    </div>
    <div id="drumV2Grid" class="drum-v2-grid" role="group" aria-label="鼓机步进音序器"></div>`;
  host.append(box);

  const $ = s => box.querySelector(s);
  const grid = $('#drumV2Grid'), playBtn = $('#drumV2Play'), presetSelect = $('#drumV2Preset'), syncCheckbox = $('#drumV2Sync'), volumeInput = $('#drumV2Volume');
  const stepCount = () => Math.max(1, Number(top.value) * Math.max(1, Number(sub.value)));
  const saveDrum = () => window.StudioStorage.set('drum', JSON.stringify({ rows: drum.rows, volume: drum.volume, syncWithMetro: drum.syncWithMetro, preset: drum.preset }));

  const patternRules = {
    funk: (b, u, d) => [true, (b === 0 && u === 0) || (b === 1 && u === d - 1) || (b === 2 && u === (d >> 1)), (b % 2 === 1 && u === 0) || (b === 3 && d >= 2 && u === d - 1)],
    disco: (b, u, d) => [d >= 2 ? u === (d >> 1) || u === 0 : true, u === 0, b % 2 === 1 && u === 0],
    motown: (b, u, d) => [u === 0 || (d >= 2 && u === (d >> 1)), (b % 2 === 0 && u === 0) || (d >= 2 && b % 2 === 1 && u === (d >> 1)), u === 0],
    blues: (b, u, d) => [u === 0 || (d >= 2 && u === d - 1), b % 2 === 0 && u === 0, b % 2 === 1 && u === 0],
    metal: (b, u, d) => [u === 0, d <= 2 ? true : u % 2 === 0, b % 2 === 1 && u === 0],
    half: (b, u) => [u === 0, b === 0 && u === 0, b === (Number(top.value) >> 1) && u === 0],
    rock: (b, u, d) => [d <= 2 ? true : u % 2 === 0, u === 0 && b % 2 === 0, u === 0 && b % 2 === 1]
  };

  function applyPattern(presetName = drum.preset) {
    drum.preset = presetName;
    const steps = stepCount(), division = Math.max(1, Number(sub.value)), rule = patternRules[presetName] || patternRules.rock;
    drum.rows = Object.fromEntries(voices.map(([id]) => [id, Array(steps).fill(false)]));
    for (let s = 0; s < steps; s++) {
      const [h, k, n] = rule(Math.floor(s / division), s % division, division);
      drum.rows.hat[s] = h; drum.rows.kick[s] = k; drum.rows.snare[s] = n;
    }
  }

  function render() {
    const total = stepCount(), division = Math.max(1, Number(sub.value));
    if (drum.rows.kick?.length !== total) applyPattern(drum.preset);
    grid.replaceChildren(); grid.style.setProperty('--drum-steps', total);
    const ruler = document.createElement('div'); ruler.className = 'drum-v2-row drum-v2-ruler';
    ruler.append(Object.assign(document.createElement('strong'), { textContent: '拍位' }));
    for (let s = 0; s < total; s++) {
      const isStart = s % division === 0, m = document.createElement('span');
      m.className = isStart ? 'beat-num' : 'sub-dot';
      m.textContent = isStart ? String(Math.floor(s / division) + 1) : '·';
      ruler.append(m);
    }
    grid.append(ruler);
    voices.forEach(([id, label]) => {
      const row = document.createElement('div'); row.className = 'drum-v2-row'; row.dataset.voiceRow = id;
      row.append(Object.assign(document.createElement('strong'), { textContent: label }));
      drum.rows[id].forEach((on, step) => {
        const isStart = step % division === 0, alt = Math.floor(step / division) % 2 === 1, cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `drum-v2-step${isStart ? ' beat-start' : ''}${alt ? ' beat-alt' : ''}${on ? ' on' : ''}`;
        cell.dataset.voice = id; cell.dataset.step = String(step);
        cell.title = `${label} · 第 ${step + 1} 步${isStart ? `（第 ${Math.floor(step / division) + 1} 拍）` : ''}`;
        cell.setAttribute('aria-label', cell.title);
        row.append(cell);
      });
      grid.append(row);
    });
  }

  function playNoise(ctx, when, dur, freq, level) {
    const len = Math.max(1, Math.ceil(ctx.sampleRate * dur)), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(Math.max(0.0001, level * drum.volume), when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    src.connect(f).connect(g).connect(ctx.destination); src.start(when); src.stop(when + dur + 0.01);
  }

  function playTone(ctx, type, f0, f1, g0, dur, when) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f0, when); osc.frequency.exponentialRampToValueAtTime(f1, when + dur);
    g.gain.setValueAtTime(g0 * drum.volume, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur + 0.02);
    osc.connect(g).connect(ctx.destination); osc.start(when); osc.stop(when + dur + 0.03);
  }

  function triggerVoice(voice, when) {
    if (drum.volume <= 0.001) return;
    if (voice === 'kick') playTone(drum.context, 'sine', 142, 44, 0.55, 0.14, when);
    else if (voice === 'snare') { playNoise(drum.context, when, 0.13, 1350, 0.24); playTone(drum.context, 'triangle', 195, 115, 0.16, 0.07, when); }
    else playNoise(drum.context, when, 0.042, 7200, 0.1);
  }

  function schedule() {
    const curBpm = Math.max(20, Math.min(400, Number(bpm.value) || 100)), div = Math.max(1, Number(sub.value)), sec = 60 / curBpm / div, total = stepCount();
    while (drum.next < drum.context.currentTime + 0.11) {
      const s = drum.step % total;
      voices.forEach(([v]) => { if (drum.rows[v]?.[s]) triggerVoice(v, drum.next); });
      setTimeout(() => {
        if (drum.timer) grid.querySelectorAll('.drum-v2-step').forEach(c => c.classList.toggle('playing', Number(c.dataset.step) === s));
      }, Math.max(0, (drum.next - drum.context.currentTime) * 1000));
      drum.next += sec; drum.step++;
    }
  }

  async function start() {
    drum.context ??= window.createStudioAudioContext();
    await drum.context.resume();
    clearInterval(drum.timer); drum.step = 0; drum.next = drum.context.currentTime + 0.05;
    drum.timer = setInterval(schedule, 25);
    playBtn.textContent = '■ 停止鼓机'; playBtn.setAttribute('aria-pressed', 'true');
    schedule();
  }

  function stop() {
    clearInterval(drum.timer); drum.timer = 0;
    playBtn.textContent = '▶ 播放鼓机'; playBtn.setAttribute('aria-pressed', 'false');
    grid.querySelectorAll('.playing').forEach(c => c.classList.remove('playing'));
  }

  let paintState = null;
  const paintCell = cell => { drum.rows[cell.dataset.voice][Number(cell.dataset.step)] = paintState; cell.classList.toggle('on', paintState); };
  grid.addEventListener('pointerdown', e => {
    const cell = e.target.closest('.drum-v2-step');
    if (!cell || e.button !== 0) return;
    e.preventDefault(); paintState = !drum.rows[cell.dataset.voice][Number(cell.dataset.step)]; paintCell(cell);
  });
  grid.addEventListener('pointerover', e => { if (paintState !== null) { const c = e.target.closest('.drum-v2-step'); if (c) paintCell(c); } });
  window.addEventListener('pointerup', () => { paintState = null; saveDrum(); });

  playBtn.addEventListener('click', () => (drum.timer ? stop() : start()));
  const presetSubMin = { funk: 4, blues: 3, metal: 4, disco: 2 };
  presetSelect.addEventListener('change', () => {
    const req = presetSubMin[presetSelect.value];
    if (req && (presetSelect.value === 'blues' ? Number(sub.value) !== 3 : Number(sub.value) < 2)) { sub.value = String(req); sub.dispatchEvent(new Event('change')); }
    applyPattern(presetSelect.value); render();
  });
  volumeInput.addEventListener('input', () => { drum.volume = Number(volumeInput.value) / 100; saveDrum(); });
  syncCheckbox.addEventListener('change', () => { drum.syncWithMetro = syncCheckbox.checked; saveDrum(); });

  if (metroPlay) {
    const sync = () => {
      if (!drum.syncWithMetro) return;
      const running = metroPlay.getAttribute('aria-pressed') === 'true';
      if (running && !drum.timer) start(); else if (!running && drum.timer) stop();
    };
    metroPlay.addEventListener('click', () => setTimeout(sync, 10));
    window.addEventListener('keydown', e => {
      if (!document.querySelector('dialog[open]') && e.code === 'Space' && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) setTimeout(sync, 10);
    });
  }

  $('#drumV2Reset').addEventListener('click', () => { applyPattern(presetSelect.value); render(); });
  $('#drumV2Clear').addEventListener('click', () => { Object.values(drum.rows).forEach(r => r.fill(false)); render(); });
  [top, sub].forEach(n => n.addEventListener('change', () => { applyPattern(drum.preset); render(); }));

  applyPattern('rock');
  try {
    const saved = JSON.parse(window.StudioStorage.get('drum') || 'null');
    if (saved && Object.hasOwn(patternRules, saved.preset)) {
      applyPattern(saved.preset);
      if (voices.every(([id]) => Array.isArray(saved.rows?.[id]) && saved.rows[id].length === stepCount() && saved.rows[id].every(v => typeof v === 'boolean'))) drum.rows = saved.rows;
      if (Number.isFinite(saved.volume)) drum.volume = Math.max(0, Math.min(1, saved.volume));
      drum.syncWithMetro = saved.syncWithMetro === true;
      presetSelect.value = drum.preset; volumeInput.value = Math.round(drum.volume * 100); syncCheckbox.checked = drum.syncWithMetro;
    }
  } catch {}
  box.addEventListener('change', saveDrum);
  box.addEventListener('click', e => { if (e.target.closest('#drumV2Reset, #drumV2Clear')) saveDrum(); });
  window.addEventListener('studiobeforebackup', saveDrum);
  render();
})();
