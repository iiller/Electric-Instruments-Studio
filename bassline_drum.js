(() => {
  const host = document.querySelector('.metronome-card');
  const bpm = host?.querySelector('#metroBpm');
  const top = host?.querySelector('#metroTop');
  const sub = host?.querySelector('#metroSub');
  const metroPlay = host?.querySelector('#metroPlay');
  if (!host || !bpm || !top || !sub) return;

  const voices = [
    ['kick', '底鼓'],
    ['snare', '军鼓'],
    ['hat', '踩镲']
  ];

  const drum = {
    rows: {},
    volume: 0.72,
    syncWithMetro: false,
    preset: 'rock',
    context: null,
    timer: 0,
    next: 0,
    step: 0
  };

  const box = document.createElement('section');
  box.className = 'drum-machine-v2';
  box.innerHTML = `
    <div class="drum-v2-head">
      <div>
        <b>律动鼓机</b>
        <small>跟随节拍器 BPM、拍号与细分，搭配练习低音 Groove</small>
      </div>
      <div class="drum-v2-controls">
        <select id="drumV2Preset" aria-label="鼓机节奏型预设">
          <option value="rock">基础摇滚 Rock</option>
          <option value="funk">放克切分 Funk</option>
          <option value="disco">迪斯科八分 Disco</option>
          <option value="motown">摩城律动 Motown</option>
          <option value="blues">布鲁斯推进 Blues</option><option value="metal">双踩金属 Metal</option><option value="half">半速重拍 Half-Time</option>
        </select>
        <label title="开启后与上方节拍器同步启停">
          <input type="checkbox" id="drumV2Sync"> 联动节拍器
        </label>
        <label>
          音量 <input type="range" id="drumV2Volume" min="0" max="100" value="72">
        </label>
        <button type="button" id="drumV2Play" aria-pressed="false">▶ 播放鼓机</button>
        <button type="button" id="drumV2Reset">重置</button>
        <button type="button" id="drumV2Clear">清空</button>
      </div>
    </div>
    <div id="drumV2Grid" class="drum-v2-grid" role="group" aria-label="鼓机步进音序器"></div>
  `;

  host.append(box);

  const grid = box.querySelector('#drumV2Grid');
  const playBtn = box.querySelector('#drumV2Play');
  const presetSelect = box.querySelector('#drumV2Preset');
  const syncCheckbox = box.querySelector('#drumV2Sync');
  const volumeInput = box.querySelector('#drumV2Volume');

  const stepCount = () => Math.max(1, Number(top.value) * Math.max(1, Number(sub.value)));

  function saveDrum() {
    window.StudioStorage.set('drum', JSON.stringify({ rows: drum.rows, volume: drum.volume, syncWithMetro: drum.syncWithMetro, preset: drum.preset }));
  }

  function applyPattern(presetName = drum.preset) {
    drum.preset = presetName;
    const steps = stepCount();
    const division = Math.max(1, Number(sub.value));
    drum.rows = Object.fromEntries(voices.map(([id]) => [id, Array(steps).fill(false)]));

    for (let s = 0; s < steps; s++) {
      const beat = Math.floor(s / division);
      const subStep = s % division;

      if (presetName === 'funk') {
        drum.rows.hat[s] = true;
        drum.rows.kick[s] = (beat === 0 && subStep === 0) || (beat === 1 && subStep === division - 1) || (beat === 2 && subStep === Math.floor(division / 2));
        drum.rows.snare[s] = (beat % 2 === 1 && subStep === 0) || (beat === 3 && division >= 2 && subStep === division - 1);
      } else if (presetName === 'disco') {
        drum.rows.kick[s] = subStep === 0;
        drum.rows.snare[s] = beat % 2 === 1 && subStep === 0;
        drum.rows.hat[s] = division >= 2 ? subStep === Math.floor(division / 2) || subStep === 0 : true;
      } else if (presetName === 'motown') {
        drum.rows.hat[s] = subStep === 0 || (division >= 2 && subStep === Math.floor(division / 2));
        drum.rows.snare[s] = subStep === 0;
        drum.rows.kick[s] = (beat % 2 === 0 && subStep === 0) || (division >= 2 && beat % 2 === 1 && subStep === Math.floor(division / 2));
      } else if (presetName === 'blues') {
        drum.rows.hat[s] = subStep === 0 || (division >= 2 && subStep === division - 1);
        drum.rows.kick[s] = beat % 2 === 0 && subStep === 0;
        drum.rows.snare[s] = beat % 2 === 1 && subStep === 0;
      } else if (presetName === 'metal') {
        drum.rows.hat[s] = subStep === 0;
        drum.rows.kick[s] = division <= 2 ? true : subStep % 2 === 0;
        drum.rows.snare[s] = beat % 2 === 1 && subStep === 0;
      } else if (presetName === 'half') {
        drum.rows.hat[s] = subStep === 0;
        drum.rows.kick[s] = beat === 0 && subStep === 0;
        drum.rows.snare[s] = beat === Math.floor(Number(top.value) / 2) && subStep === 0;
      } else {
        // rock default
        drum.rows.hat[s] = division <= 2 ? true : subStep % 2 === 0;
        drum.rows.kick[s] = subStep === 0 && beat % 2 === 0;
        drum.rows.snare[s] = subStep === 0 && beat % 2 === 1;
      }
    }
  }

  function render() {
    const total = stepCount();
    const division = Math.max(1, Number(sub.value));
    if (drum.rows.kick?.length !== total) applyPattern(drum.preset);

    grid.replaceChildren();
    grid.style.setProperty('--drum-steps', total);

    const ruler = document.createElement('div');
    ruler.className = 'drum-v2-row drum-v2-ruler';
    const rulerSpacer = document.createElement('strong');
    rulerSpacer.textContent = '拍位';
    ruler.append(rulerSpacer);
    for (let step = 0; step < total; step++) {
      const mark = document.createElement('span');
      const isBeatStart = step % division === 0;
      mark.className = isBeatStart ? 'beat-num' : 'sub-dot';
      mark.textContent = isBeatStart ? String(Math.floor(step / division) + 1) : '·';
      ruler.append(mark);
    }
    grid.append(ruler);

    voices.forEach(([id, label]) => {
      const row = document.createElement('div');
      row.className = 'drum-v2-row';
      row.dataset.voiceRow = id;
      const title = document.createElement('strong');
      title.textContent = label;
      row.append(title);

      drum.rows[id].forEach((on, step) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        const isBeatStart = step % division === 0;
        const beatAlt = Math.floor(step / division) % 2 === 1;
        cell.className = `drum-v2-step${isBeatStart ? ' beat-start' : ''}${beatAlt ? ' beat-alt' : ''}${on ? ' on' : ''}`;
        cell.dataset.voice = id;
        cell.dataset.step = String(step);
        cell.title = `${label} · 第 ${step + 1} 步${isBeatStart ? `（第 ${Math.floor(step / division) + 1} 拍）` : ''}`;
        cell.setAttribute('aria-label', cell.title);
        row.append(cell);
      });

      grid.append(row);
    });
  }

  function playNoise(context, when, duration, filterFreq, gainAmount, bandpass = false) {
    const frameCount = Math.max(1, Math.ceil(context.sampleRate * duration));
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    filter.type = bandpass ? 'bandpass' : 'highpass';
    filter.frequency.value = filterFreq;
    gain.gain.setValueAtTime(Math.max(0.0001, gainAmount * drum.volume), when);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + duration);
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(when);
    source.stop(when + duration + 0.01);
  }

  function triggerVoice(voice, when) {
    if (drum.volume <= 0.001) return;
    if (voice === 'kick') {
      const osc = drum.context.createOscillator();
      const gain = drum.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(142, when);
      osc.frequency.exponentialRampToValueAtTime(44, when + 0.13);
      gain.gain.setValueAtTime(0.55 * drum.volume, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.17);
      osc.connect(gain).connect(drum.context.destination);
      osc.start(when);
      osc.stop(when + 0.18);
    } else if (voice === 'snare') {
      playNoise(drum.context, when, 0.13, 1350, 0.24, false);
      const body = drum.context.createOscillator();
      const bodyGain = drum.context.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(195, when);
      body.frequency.exponentialRampToValueAtTime(115, when + 0.07);
      bodyGain.gain.setValueAtTime(0.16 * drum.volume, when);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, when + 0.08);
      body.connect(bodyGain).connect(drum.context.destination);
      body.start(when);
      body.stop(when + 0.09);
    } else {
      playNoise(drum.context, when, 0.042, 7200, 0.1, false);
    }
  }

  function schedule() {
    const currentBpm = Math.max(20, Math.min(400, Number(bpm.value) || 100));
    const division = Math.max(1, Number(sub.value));
    const secondsPerStep = 60 / currentBpm / division;
    const total = stepCount();

    while (drum.next < drum.context.currentTime + 0.11) {
      const currentStep = drum.step % total;
      voices.forEach(([voice]) => {
        if (drum.rows[voice]?.[currentStep]) triggerVoice(voice, drum.next);
      });
      const delay = Math.max(0, (drum.next - drum.context.currentTime) * 1000);
      setTimeout(() => {
        if (!drum.timer) return;
        grid.querySelectorAll('.drum-v2-step').forEach(cell => {
          cell.classList.toggle('playing', Number(cell.dataset.step) === currentStep);
        });
      }, delay);
      drum.next += secondsPerStep;
      drum.step++;
    }
  }

  async function start() {
    drum.context ??= window.createStudioAudioContext();
    await drum.context.resume();
    clearInterval(drum.timer);
    drum.step = 0;
    drum.next = drum.context.currentTime + 0.05;
    drum.timer = setInterval(schedule, 25);
    playBtn.textContent = '■ 停止鼓机';
    playBtn.setAttribute('aria-pressed', 'true');
    schedule();
  }

  function stop() {
    clearInterval(drum.timer);
    drum.timer = 0;
    playBtn.textContent = '▶ 播放鼓机';
    playBtn.setAttribute('aria-pressed', 'false');
    grid.querySelectorAll('.playing').forEach(cell => cell.classList.remove('playing'));
  }

  let paintState = null;
  grid.addEventListener('pointerdown', event => {
    const cell = event.target.closest('.drum-v2-step');
    if (!cell || event.button !== 0) return;
    event.preventDefault();
    const { voice, step } = cell.dataset;
    const idx = Number(step);
    paintState = !drum.rows[voice][idx];
    drum.rows[voice][idx] = paintState;
    cell.classList.toggle('on', paintState);
  });
  grid.addEventListener('pointerover', event => {
    if (paintState === null) return;
    const cell = event.target.closest('.drum-v2-step');
    if (!cell) return;
    const { voice, step } = cell.dataset;
    const idx = Number(step);
    drum.rows[voice][idx] = paintState;
    cell.classList.toggle('on', paintState);
  });
  window.addEventListener('pointerup', () => {
    paintState = null;
    saveDrum();
  });

  playBtn.addEventListener('click', () => (drum.timer ? stop() : start()));

  presetSelect.addEventListener('change', () => {
    if (presetSelect.value === 'funk' && Number(sub.value) < 2) {
      sub.value = '4';
      sub.dispatchEvent(new Event('change'));
    } else if (presetSelect.value === 'blues' && Number(sub.value) !== 3) {
      sub.value = '3';
      sub.dispatchEvent(new Event('change'));
    } else if (presetSelect.value === 'metal' && Number(sub.value) < 2) {
      sub.value = '4';
      sub.dispatchEvent(new Event('change'));
    } else if (presetSelect.value === 'disco' && Number(sub.value) < 2) {
      sub.value = '2';
      sub.dispatchEvent(new Event('change'));
    }
    applyPattern(presetSelect.value);
    render();
  });

  volumeInput.addEventListener('input', () => {
    drum.volume = Number(volumeInput.value) / 100;
    saveDrum();
  });

  syncCheckbox.addEventListener('change', () => {
    drum.syncWithMetro = syncCheckbox.checked;
    saveDrum();
  });

  if (metroPlay) {
    const syncWithMetronome = () => {
      if (!drum.syncWithMetro) return;
      const metroRunning = metroPlay.getAttribute('aria-pressed') === 'true';
      if (metroRunning && !drum.timer) start();
      else if (!metroRunning && drum.timer) stop();
    };
    metroPlay.addEventListener('click', () => setTimeout(syncWithMetronome, 10));
    window.addEventListener('keydown', event => {
      if (document.querySelector('dialog[open]')) return;
      if (event.code === 'Space' && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target.tagName)) {
        setTimeout(syncWithMetronome, 10);
      }
    });
  }

  box.querySelector('#drumV2Reset').addEventListener('click', () => {
    applyPattern(presetSelect.value);
    render();
  });

  box.querySelector('#drumV2Clear').addEventListener('click', () => {
    Object.values(drum.rows).forEach(row => row.fill(false));
    render();
  });

  [top, sub].forEach(node =>
    node.addEventListener('change', () => {
      applyPattern(drum.preset);
      render();
    })
  );

  applyPattern('rock');
  try {
    const saved = JSON.parse(window.StudioStorage.get('drum') || 'null');
    if (saved && ['rock', 'funk', 'disco', 'motown', 'blues', 'metal', 'half'].includes(saved.preset)) {
      applyPattern(saved.preset);
      if (voices.every(([id]) => Array.isArray(saved.rows?.[id]) && saved.rows[id].length === stepCount() && saved.rows[id].every(v => typeof v === 'boolean'))) drum.rows = saved.rows;
      if (Number.isFinite(saved.volume)) drum.volume = Math.max(0, Math.min(1, saved.volume));
      drum.syncWithMetro = saved.syncWithMetro === true;
      presetSelect.value = drum.preset; volumeInput.value = Math.round(drum.volume * 100); syncCheckbox.checked = drum.syncWithMetro;
    }
  } catch {}
  box.addEventListener('change', saveDrum);
  box.addEventListener('click', event => { if (event.target.closest('#drumV2Reset, #drumV2Clear')) saveDrum(); });
  window.addEventListener('studiobeforebackup', saveDrum);
  render();
})();
