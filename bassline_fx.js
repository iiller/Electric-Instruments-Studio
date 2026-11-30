(() => {
  const control = (label, min, max, step, value, unit = '') => ({ label, min, max, step, value, unit });
  const curve = amount => {
    const values = new Float32Array(1024), k = 1 + amount * 4;
    for (let i = 0; i < values.length; i++) {
      const x = (i * 2) / (values.length - 1) - 1;
      values[i] = Math.tanh(k * x) / Math.tanh(k);
    }
    return values;
  };
  const set = (param, value, context) => param.setTargetAtTime(value, context.currentTime, 0.01);
  const runtime = (input, output, nodes, update, stop) => ({
    input,
    output,
    update,
    dispose() {
      stop?.();
      nodes.forEach(node => {
        try {
          node.disconnect();
        } catch {}
      });
    }
  });

  const effects = {
    gate: {
      name: 'NOISE GATE',
      kind: 'UTILITY',
      color: '#56b385',
      controls: {
        threshold: control('Threshold', -70, -20, 1, -48, ' dB'),
        attack: control('Attack', 1, 50, 1, 8, ' ms'),
        release: control('Release', 20, 500, 10, 160, ' ms')
      },
      build(context, params) {
        const input = context.createGain(),
          analyser = context.createAnalyser(),
          output = context.createGain(),
          data = new Float32Array(512);
        analyser.fftSize = 512;
        input.connect(analyser).connect(output);
        const timer = setInterval(() => {
          analyser.getFloatTimeDomainData(data);
          const rms = Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length);
          const open = 20 * Math.log10(rms || 1e-8) >= params.threshold;
          output.gain.setTargetAtTime(open ? 1 : 0.0001, context.currentTime, (open ? params.attack : params.release) / 3000);
        }, 20);
        return runtime(input, output, [input, analyser, output], () => {}, () => clearInterval(timer));
      }
    },
    compressor: {
      name: 'COMPRESSOR',
      kind: 'DYNAMICS',
      color: '#e5b842',
      controls: {
        threshold: control('Threshold', -60, 0, 1, -24, ' dB'),
        ratio: control('Ratio', 1, 20, 0.5, 4, ':1'),
        attack: control('Attack', 1, 100, 1, 10, ' ms'),
        release: control('Release', 40, 1000, 10, 250, ' ms')
      },
      build(context, params) {
        const node = context.createDynamicsCompressor();
        const update = () => {
          set(node.threshold, params.threshold, context);
          set(node.ratio, params.ratio, context);
          set(node.attack, params.attack / 1000, context);
          set(node.release, params.release / 1000, context);
        };
        update();
        return runtime(node, node, [node], update);
      }
    },
    drive: {
      name: 'BASS DRIVE',
      kind: 'DISTORTION',
      color: '#df7843',
      controls: {
        drive: control('Drive', 0, 100, 1, 32, '%'),
        tone: control('Tone', 200, 6000, 50, 2600, ' Hz'),
        level: control('Level', 0, 150, 1, 80, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          shaper = context.createWaveShaper(),
          tone = context.createBiquadFilter(),
          output = context.createGain();
        tone.type = 'lowpass';
        input.connect(shaper).connect(tone).connect(output);
        const update = () => {
          shaper.curve = curve(params.drive / 100);
          shaper.oversample = '4x';
          set(tone.frequency, params.tone, context);
          set(output.gain, params.level / 100, context);
        };
        update();
        return runtime(input, output, [input, shaper, tone, output], update);
      }
    },
    fuzz: {
      name: 'BASS FUZZ',
      kind: 'DISTORTION',
      color: '#c9545d',
      controls: {
        sustain: control('Sustain', 0, 100, 1, 48, '%'),
        tone: control('Tone', 250, 5000, 50, 1800, ' Hz'),
        level: control('Level', 0, 120, 1, 65, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          shaper = context.createWaveShaper(),
          tone = context.createBiquadFilter(),
          output = context.createGain();
        tone.type = 'lowpass';
        input.connect(shaper).connect(tone).connect(output);
        const update = () => {
          shaper.curve = curve(0.7 + params.sustain / 35);
          shaper.oversample = '4x';
          set(tone.frequency, params.tone, context);
          set(output.gain, params.level / 100, context);
        };
        update();
        return runtime(input, output, [input, shaper, tone, output], update);
      }
    },
    eq: {
      name: '4-BAND EQ',
      kind: 'FILTER',
      color: '#5aa6d8',
      controls: {
        bass: control('Bass', -12, 12, 0.5, 0, ' dB'),
        lowmid: control('Low Mid', -12, 12, 0.5, 0, ' dB'),
        highmid: control('High Mid', -12, 12, 0.5, 0, ' dB'),
        treble: control('Treble', -12, 12, 0.5, 0, ' dB')
      },
      build(context, params) {
        const bass = context.createBiquadFilter(),
          lowmid = context.createBiquadFilter(),
          highmid = context.createBiquadFilter(),
          treble = context.createBiquadFilter();
        bass.type = 'lowshelf';
        bass.frequency.value = 100;
        lowmid.type = highmid.type = 'peaking';
        lowmid.frequency.value = 400;
        highmid.frequency.value = 1600;
        lowmid.Q.value = highmid.Q.value = 0.8;
        treble.type = 'highshelf';
        treble.frequency.value = 4500;
        bass.connect(lowmid).connect(highmid).connect(treble);
        const update = () => {
          set(bass.gain, params.bass, context);
          set(lowmid.gain, params.lowmid, context);
          set(highmid.gain, params.highmid, context);
          set(treble.gain, params.treble, context);
        };
        update();
        return runtime(bass, treble, [bass, lowmid, highmid, treble], update);
      }
    },
    chorus: {
      name: 'BASS CHORUS',
      kind: 'MODULATION',
      color: '#9171cc',
      controls: {
        rate: control('Rate', 0.1, 8, 0.1, 1.1, ' Hz'),
        depth: control('Depth', 0, 20, 0.5, 7, ' ms'),
        mix: control('Mix', 0, 100, 1, 28, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          output = context.createGain(),
          dry = context.createGain(),
          wet = context.createGain(),
          delay = context.createDelay(0.05),
          lfo = context.createOscillator(),
          depth = context.createGain();
        delay.delayTime.value = 0.018;
        input.connect(dry).connect(output);
        input.connect(delay).connect(wet).connect(output);
        lfo.connect(depth).connect(delay.delayTime);
        lfo.start();
        const update = () => {
          set(lfo.frequency, params.rate, context);
          set(depth.gain, params.depth / 1000, context);
          set(dry.gain, 1 - params.mix / 200, context);
          set(wet.gain, params.mix / 100, context);
        };
        update();
        return runtime(input, output, [input, output, dry, wet, delay, lfo, depth], update, () => lfo.stop());
      }
    },
    autowah: {
      name: 'AUTO WAH',
      kind: 'FILTER',
      color: '#9cc447',
      controls: {
        rate: control('Rate', 0.1, 6, 0.1, 1.4, ' Hz'),
        sweep: control('Sweep', 200, 2600, 50, 1200, ' Hz'),
        resonance: control('Resonance', 1, 16, 0.5, 7),
        mix: control('Mix', 0, 100, 1, 65, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          output = context.createGain(),
          dry = context.createGain(),
          wet = context.createGain(),
          filter = context.createBiquadFilter(),
          lfo = context.createOscillator(),
          depth = context.createGain();
        filter.type = 'bandpass';
        filter.frequency.value = 500;
        input.connect(dry).connect(output);
        input.connect(filter).connect(wet).connect(output);
        lfo.connect(depth).connect(filter.frequency);
        lfo.start();
        const update = () => {
          set(lfo.frequency, params.rate, context);
          set(depth.gain, params.sweep, context);
          set(filter.Q, params.resonance, context);
          set(dry.gain, 1 - params.mix / 100, context);
          set(wet.gain, params.mix / 100, context);
        };
        update();
        return runtime(input, output, [input, output, dry, wet, filter, lfo, depth], update, () => lfo.stop());
      }
    },
    phaser: {
      name: 'PHASER',
      kind: 'MODULATION',
      color: '#7385db',
      controls: {
        rate: control('Rate', 0.1, 8, 0.1, 0.8, ' Hz'),
        depth: control('Depth', 50, 1200, 10, 520, ' Hz'),
        mix: control('Mix', 0, 100, 1, 45, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          output = context.createGain(),
          dry = context.createGain(),
          wet = context.createGain(),
          a = context.createBiquadFilter(),
          b = context.createBiquadFilter(),
          lfo = context.createOscillator(),
          depth = context.createGain();
        a.type = b.type = 'allpass';
        a.frequency.value = 650;
        b.frequency.value = 1250;
        a.Q.value = b.Q.value = 0.8;
        input.connect(dry).connect(output);
        input.connect(a).connect(b).connect(wet).connect(output);
        lfo.connect(depth);
        depth.connect(a.frequency);
        depth.connect(b.frequency);
        lfo.start();
        const update = () => {
          set(lfo.frequency, params.rate, context);
          set(depth.gain, params.depth, context);
          set(dry.gain, 1 - params.mix / 200, context);
          set(wet.gain, params.mix / 100, context);
        };
        update();
        return runtime(input, output, [input, output, dry, wet, a, b, lfo, depth], update, () => lfo.stop());
      }
    },
    tremolo: {
      name: 'TREMOLO',
      kind: 'MODULATION',
      color: '#c270ae',
      controls: {
        rate: control('Rate', 0.2, 15, 0.1, 4, ' Hz'),
        depth: control('Depth', 0, 100, 1, 55, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          output = context.createGain(),
          lfo = context.createOscillator(),
          depth = context.createGain();
        input.connect(output);
        lfo.connect(depth).connect(output.gain);
        lfo.start();
        const update = () => {
          set(lfo.frequency, params.rate, context);
          set(output.gain, 1 - params.depth / 200, context);
          set(depth.gain, params.depth / 200, context);
        };
        update();
        return runtime(input, output, [input, output, lfo, depth], update, () => lfo.stop());
      }
    },
    delay: {
      name: 'DELAY',
      kind: 'TIME',
      color: '#53a898',
      controls: {
        time: control('Time', 40, 800, 10, 260, ' ms'),
        feedback: control('Feedback', 0, 80, 1, 28, '%'),
        mix: control('Mix', 0, 70, 1, 20, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          output = context.createGain(),
          dry = context.createGain(),
          wet = context.createGain(),
          delay = context.createDelay(1),
          feedback = context.createGain();
        input.connect(dry).connect(output);
        input.connect(delay);
        delay.connect(feedback).connect(delay);
        delay.connect(wet).connect(output);
        const update = () => {
          set(delay.delayTime, params.time / 1000, context);
          set(feedback.gain, params.feedback / 100, context);
          set(dry.gain, 1, context);
          set(wet.gain, params.mix / 100, context);
        };
        update();
        return runtime(input, output, [input, output, dry, wet, delay, feedback], update);
      }
    },
    reverb: {
      name: 'ROOM REVERB',
      kind: 'SPACE',
      color: '#4e91bd',
      controls: {
        decay: control('Decay', 0.2, 4, 0.1, 1.5, ' s'),
        mix: control('Mix', 0, 60, 1, 18, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          output = context.createGain(),
          dry = context.createGain(),
          wet = context.createGain(),
          convolver = context.createConvolver();
        input.connect(dry).connect(output);
        input.connect(convolver).connect(wet).connect(output);
        const update = () => {
          const length = Math.floor(context.sampleRate * params.decay);
          const impulse = context.createBuffer(2, length, context.sampleRate);
          for (let channel = 0; channel < 2; channel++) {
            const data = impulse.getChannelData(channel);
            for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
          }
          convolver.buffer = impulse;
          set(dry.gain, 1, context);
          set(wet.gain, params.mix / 100, context);
        };
        update();
        return runtime(input, output, [input, output, dry, wet, convolver], update);
      }
    },
    amp: {
      name: 'BASS AMP 410',
      kind: 'AMP + CAB',
      color: '#dca344',
      amp: true,
      controls: {
        gain: control('Gain', 0, 10, 0.1, 3.5),
        bass: control('Bass', -12, 12, 0.5, 2, ' dB'),
        mid: control('Mid', -12, 12, 0.5, 0, ' dB'),
        treble: control('Treble', -12, 12, 0.5, 1, ' dB'),
        presence: control('Presence', -9, 9, 0.5, 0, ' dB'),
        master: control('Master', 0, 100, 1, 55, '%')
      },
      build(context, params) {
        const input = context.createGain(),
          pre = context.createGain(),
          shaper = context.createWaveShaper(),
          bass = context.createBiquadFilter(),
          mid = context.createBiquadFilter(),
          treble = context.createBiquadFilter(),
          presence = context.createBiquadFilter(),
          cabHigh = context.createBiquadFilter(),
          cabLow = context.createBiquadFilter(),
          output = context.createGain();
        bass.type = 'lowshelf';
        bass.frequency.value = 90;
        mid.type = 'peaking';
        mid.frequency.value = 700;
        mid.Q.value = 0.85;
        treble.type = 'highshelf';
        treble.frequency.value = 3200;
        presence.type = 'peaking';
        presence.frequency.value = 4300;
        presence.Q.value = 1.2;
        cabHigh.type = 'highpass';
        cabHigh.frequency.value = 38;
        cabLow.type = 'lowpass';
        cabLow.frequency.value = 6200;
        cabLow.Q.value = 0.7;
        input.connect(pre).connect(shaper).connect(bass).connect(mid).connect(treble).connect(presence).connect(cabHigh).connect(cabLow).connect(output);
        const update = () => {
          set(pre.gain, 0.6 + params.gain / 2, context);
          shaper.curve = curve(params.gain / 18);
          shaper.oversample = '4x';
          set(bass.gain, params.bass, context);
          set(mid.gain, params.mid, context);
          set(treble.gain, params.treble, context);
          set(presence.gain, params.presence, context);
          set(output.gain, params.master / 100, context);
        };
        update();
        return runtime(input, output, [input, pre, shaper, bass, mid, treble, presence, cabHigh, cabLow, output], update);
      }
    }
  };

  const effectHelp = {
    gate: { category: '动态处理', description: '不演奏时压低底噪，让停顿更干净。', tip: 'Threshold 先从 -48 dB 开始；如果尾音被切断，就再调低。' },
    compressor: { category: '动态处理', description: '缩小忽大忽小的音量差，让贝斯更稳。', tip: '先用 4:1；手感变闷时降低 Ratio 或放慢 Attack。' },
    drive: { category: '失真染色', description: '增加温暖颗粒和存在感，适合摇滚与流行。', tip: 'Drive 从 20–35% 起步，并用 Level 对齐开关前后的音量。' },
    fuzz: { category: '失真染色', description: '制造更粗、更炸的失真，适合重型或特殊段落。', tip: '先降低 Level 再加 Sustain，避免突然过响。' },
    eq: { category: '均衡与滤波', description: '调整低频、低中频、高中频和高频的比例。', tip: '一次只动一段 2–3 dB；声音浑浊可略减 Low Mid。' },
    autowah: { category: '均衡与滤波', description: '让滤波自动扫动，产生会“说话”的律动音色。', tip: 'Mix 先放在 40–60%，再按歌曲速度调整 Rate。' },
    chorus: { category: '调制效果', description: '让声音更宽、更有水波感，适合抒情和无品贝斯。', tip: 'Mix 先用 20–30%，过多会让低频发虚。' },
    phaser: { category: '调制效果', description: '产生旋转扫频感，适合放克和氛围段落。', tip: '慢 Rate 更自然；乐队合奏时 Mix 不宜太高。' },
    tremolo: { category: '调制效果', description: '周期性改变音量，形成有节拍的抖动。', tip: '先把 Rate 对准歌曲拍速，再逐渐增加 Depth。' },
    delay: { category: '空间效果', description: '加入重复回声，可增加空间和节奏层次。', tip: '贝斯常用短延迟和低 Mix，避免低频糊成一团。' },
    reverb: { category: '空间效果', description: '模拟房间反射，让干声更有空间感。', tip: 'Mix 先从 10–20% 开始；Decay 越长越容易浑浊。' },
    amp: { category: '箱头与箱体', description: '模拟贝斯箱头、前级染色与 4×10 箱体的频率响应。', tip: 'Gain 先用 3–4，Master 控制总音量；最后再微调 EQ。' }
  };
  for (const [type, help] of Object.entries(effectHelp)) Object.assign(effects[type], help);
  const categories = ['动态处理', '失真染色', '均衡与滤波', '调制效果', '空间效果', '箱头与箱体'];

  const makeSlot = (type, overrides = {}) => {
    const baseParams = Object.fromEntries(Object.entries(effects[type].controls).map(([key, item]) => [key, item.value]));
    return {
      id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      type,
      enabled: true,
      params: { ...baseParams, ...overrides }
    };
  };

  const normaliseChain = parsed =>
    (Array.isArray(parsed) ? parsed : [])
      .filter(item => effects[item.type])
      .map(item => {
        const slot = makeSlot(item.type);
        slot.id = String(item.id || slot.id);
        slot.enabled = item.enabled !== false;
        for (const [key, spec] of Object.entries(effects[item.type].controls)) {
          slot.params[key] = Math.max(spec.min, Math.min(spec.max, Number(item.params?.[key] ?? spec.value)));
        }
        return slot;
      });

  const tonePresets = {
    clean: {
      label: '干净流行 DI',
      items: [
        ['gate', { threshold: -50 }],
        ['compressor', { threshold: -22, ratio: 3.5, attack: 14 }],
        ['eq', { bass: 1.5, lowmid: -1, highmid: 1.5, treble: 1 }],
        ['amp', { gain: 2.8, bass: 1.5, mid: 0.5, treble: 1, master: 60 }]
      ]
    },
    funk: {
      label: '放克击勾 Slap',
      items: [
        ['gate', { threshold: -46 }],
        ['compressor', { threshold: -26, ratio: 6, attack: 8 }],
        ['autowah', { rate: 1.8, sweep: 1350, resonance: 6.5, mix: 45 }],
        ['eq', { bass: 3, lowmid: -2.5, highmid: 2, treble: 3.5 }],
        ['amp', { gain: 3.2, bass: 2.5, mid: -1.5, treble: 2.5, master: 58 }]
      ]
    },
    rock: {
      label: '复古电子管 SVT',
      items: [
        ['gate', { threshold: -48 }],
        ['compressor', { threshold: -24, ratio: 4 }],
        ['drive', { drive: 34, tone: 2400, level: 82 }],
        ['amp', { gain: 5.2, bass: 2, mid: 2, treble: 0.5, presence: 1.5, master: 55 }]
      ]
    },
    modern: {
      label: '现代重型颗粒',
      items: [
        ['gate', { threshold: -44 }],
        ['compressor', { threshold: -26, ratio: 5 }],
        ['drive', { drive: 58, tone: 3100, level: 85 }],
        ['eq', { bass: 2.5, lowmid: -2, highmid: 3.5, treble: 2 }],
        ['amp', { gain: 4.8, bass: 2, mid: 1, treble: 2, presence: 2.5, master: 52 }]
      ]
    }
  };

  const state = {
    chain: [],
    selected: '',
    monitoring: false,
    bypass: false,
    context: null,
    input: null,
    master: null,
    limiter: null,
    meter: null,
    meterFrame: 0,
    wantMonitor: false
  };

  let saved = null;
  try {
    saved = localStorage.getItem('bassline.fx.live');
  } catch {}
  if (saved) {
    try {
      state.chain = normaliseChain(JSON.parse(saved));
    } catch {}
  }
  if (!state.chain.length) {
    state.chain = [makeSlot('gate'), makeSlot('compressor'), makeSlot('amp')];
  }
  state.selected = state.chain[0]?.id || '';

  const rack = document.createElement('section');
  rack.className = 'studio-rack';
  rack.dataset.workspace = 'fx';
  rack.innerHTML = `
    <div class="rack-head">
      <div>
        <span class="rack-kicker">LIVE WEBAUDIO FX RACK</span>
        <h2>实时贝斯效果器与箱头机架</h2>
        <p>拖拽模块调整串联顺序，点击模块在右侧精调参数；开启实时监听前请佩戴耳机以防啸叫。</p>
      </div>
      <div class="rack-actions">
        <label>输入源 <select id="fxInput"><option value="">系统默认设备</option></select></label>
        <select id="fxPresetSelect" aria-label="一键音色预设">
          <option value="">套用风格音色链…</option>
          <option value="clean">干净流行 DI</option>
          <option value="funk">放克击勾 Slap</option>
          <option value="rock">复古电子管 SVT</option>
          <option value="modern">现代重型颗粒</option>
        </select>
        <button type="button" id="fxAudition" title="用内置合成贝斯 Riff 直接通过当前效果链试听音色">🎸 试音 Riff</button>
        <button type="button" id="fxMonitor">开启实时监听</button>
        <button type="button" id="fxBypass">全部旁通</button>
        <button type="button" id="fxExport">导出预设</button>
        <button type="button" id="fxImport">导入预设</button>
        <input id="fxImportFile" type="file" accept="application/json,.json" hidden>
        <button type="button" id="fxClear">清空</button>
      </div>
    </div>
    <div class="rack-grid">
      <aside class="fx-browser">
        <h3>效果模块库</h3>
        <div id="fxLibrary"></div>
      </aside>
      <div class="fx-lane-wrap">
        <div class="fx-lane">
          <div class="fx-io"><b>INPUT</b><span>乐器 / 声卡</span></div>
          <div class="fx-cable"></div>
          <div id="fxChain" class="fx-chain"></div>
          <div class="fx-cable"></div>
          <div class="fx-io output">
            <b>LIMITER</b>
            <span>防削波输出</span>
            <meter id="fxLevel" min="0" max="1" low="0.55" high="0.82" optimum="0.4" value="0"></meter>
          </div>
        </div>
        <div id="fxPath" class="fx-path"></div>
      </div>
      <aside id="fxInspector" class="fx-inspector">
        <h3>模块参数</h3>
        <p class="fx-description">点击中间链路中的任意模块调节旋钮参数。</p>
      </aside>
    </div>
    <div id="fxStatus" class="fx-status" role="status">效果链已自动保存至本机。开启实时监听后即可演奏试听。</div>
  `;

  const anchor = document.querySelector('.practice-zone');
  if (anchor) anchor.before(rack);
  else document.querySelector('main')?.append(rack);

  const library = rack.querySelector('#fxLibrary');
  const chainNode = rack.querySelector('#fxChain');
  const pathNode = rack.querySelector('#fxPath');
  const inspector = rack.querySelector('#fxInspector');
  const status = rack.querySelector('#fxStatus');
  const monitor = rack.querySelector('#fxMonitor');
  const auditionBtn = rack.querySelector('#fxAudition');
  const bypass = rack.querySelector('#fxBypass');
  const inputSelect = rack.querySelector('#fxInput');
  const presetSelect = rack.querySelector('#fxPresetSelect');
  const level = rack.querySelector('#fxLevel');

  for (const category of categories) {
    const heading = document.createElement('h4');
    heading.className = 'fx-category';
    heading.textContent = category;
    library.append(heading);
    for (const [type, effect] of Object.entries(effects).filter(([, item]) => item.category === category)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.setProperty('--fx-color', effect.color);
      button.innerHTML = `<b>＋ ${effect.name}</b><small>${effect.kind}</small><small class="fx-use">${effect.description}</small>`;
      button.addEventListener('click', () => {
        const slot = makeSlot(type);
        state.chain.push(slot);
        state.selected = slot.id;
        render();
        rebuild();
        save();
      });
      library.append(button);
    }
  }

  const save = () => {
    try {
      localStorage.setItem(
        'bassline.fx.live',
        JSON.stringify(state.chain.map(({ id, type, enabled, params }) => ({ id, type, enabled, params })))
      );
    } catch {
      status.textContent = '当前环境无法保存预设，但效果链仍可正常编辑。';
    }
  };

  function move(id, offset) {
    const from = state.chain.findIndex(item => item.id === id);
    const to = Math.max(0, Math.min(state.chain.length - 1, from + offset));
    if (from === to) return;
    state.chain.splice(to, 0, state.chain.splice(from, 1)[0]);
    save();
    render();
    rebuild();
  }

  function dropBefore(id, target) {
    if (id === target) return;
    const from = state.chain.findIndex(item => item.id === id);
    if (from < 0) return;
    const item = state.chain.splice(from, 1)[0];
    const to = state.chain.findIndex(slot => slot.id === target);
    state.chain.splice(to < 0 ? state.chain.length : to, 0, item);
    save();
    render();
    rebuild();
  }

  function renderInspector() {
    const slot = state.chain.find(item => item.id === state.selected);
    inspector.replaceChildren();
    const head = document.createElement('div');
    head.className = 'fx-inspector-head';
    const heading = document.createElement('h3');
    heading.textContent = slot ? effects[slot.type].name : '模块参数';
    head.append(heading);
    if (slot) {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.textContent = '重置默认';
      resetBtn.title = '将该模块旋钮恢复出厂参数';
      resetBtn.addEventListener('click', () => {
        for (const [k, spec] of Object.entries(effects[slot.type].controls)) {
          slot.params[k] = spec.value;
        }
        slot.live?.update();
        save();
        renderInspector();
      });
      head.append(resetBtn);
    }
    inspector.append(head);
    if (!slot) {
      const p = document.createElement('p');
      p.className = 'fx-description';
      p.textContent = '点击链路中的模块即可查看说明并细调参数。';
      inspector.append(p);
      return;
    }
    const effect = effects[slot.type];
    const description = document.createElement('p');
    const tip = document.createElement('p');
    description.className = 'fx-description';
    description.textContent = `${effect.category} · ${effect.description}`;
    tip.className = 'fx-tip';
    tip.innerHTML = `<b>调音提示：</b>${effect.tip}`;
    inspector.append(description, tip);

    let drawEqCurve = null;
    if (slot.type === 'eq' || slot.type === 'amp') {
      const eqCanvas = document.createElement('canvas');
      eqCanvas.className = 'fx-eq-curve';
      eqCanvas.width = 260;
      eqCanvas.height = 84;
      eqCanvas.setAttribute('aria-label', '实时均衡频响曲线预览');
      inspector.append(eqCanvas);
      const eqCtx = eqCanvas.getContext('2d');
      drawEqCurve = () => {
        const w = eqCanvas.width;
        const h = eqCanvas.height;
        const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#7dd3b0';
        eqCtx.clearRect(0, 0, w, h);
        eqCtx.fillStyle = 'rgba(0,0,0,0.28)';
        eqCtx.fillRect(0, 0, w, h);
        // Grid lines
        eqCtx.strokeStyle = 'rgba(255,255,255,0.08)';
        eqCtx.lineWidth = 1;
        [0.25, 0.5, 0.75].forEach(r => {
          eqCtx.beginPath();
          eqCtx.moveTo(0, h * r);
          eqCtx.lineTo(w, h * r);
          eqCtx.stroke();
        });
        [0.2, 0.45, 0.7, 0.9].forEach(r => {
          eqCtx.beginPath();
          eqCtx.moveTo(w * r, 0);
          eqCtx.lineTo(w * r, h);
          eqCtx.stroke();
        });
        // 0 dB center line
        eqCtx.strokeStyle = 'rgba(255,255,255,0.22)';
        eqCtx.setLineDash([3, 3]);
        eqCtx.beginPath();
        eqCtx.moveTo(0, h / 2);
        eqCtx.lineTo(w, h / 2);
        eqCtx.stroke();
        eqCtx.setLineDash([]);

        const bands = slot.type === 'eq'
          ? [
              { x: 0.14, db: slot.params.bass || 0, sigma: 0.16 },
              { x: 0.38, db: slot.params.lowmid || 0, sigma: 0.14 },
              { x: 0.65, db: slot.params.highmid || 0, sigma: 0.14 },
              { x: 0.88, db: slot.params.treble || 0, sigma: 0.16 }
            ]
          : [
              { x: 0.14, db: slot.params.bass || 0, sigma: 0.17 },
              { x: 0.44, db: slot.params.mid || 0, sigma: 0.16 },
              { x: 0.74, db: slot.params.treble || 0, sigma: 0.15 },
              { x: 0.91, db: slot.params.presence || 0, sigma: 0.11 }
            ];

        eqCtx.beginPath();
        for (let px = 0; px <= w; px += 2) {
          const t = px / w;
          let db = 0;
          for (const b of bands) {
            const d = (t - b.x) / b.sigma;
            db += b.db * Math.exp(-0.5 * d * d);
          }
          const clamped = Math.max(-14, Math.min(14, db));
          const py = h / 2 - (clamped / 15) * (h * 0.44);
          if (px === 0) eqCtx.moveTo(px, py);
          else eqCtx.lineTo(px, py);
        }
        eqCtx.strokeStyle = accent;
        eqCtx.lineWidth = 2;
        eqCtx.stroke();
        eqCtx.lineTo(w, h / 2);
        eqCtx.lineTo(0, h / 2);
        eqCtx.closePath();
        eqCtx.fillStyle = accent;
        eqCtx.globalAlpha = 0.16;
        eqCtx.fill();
        eqCtx.globalAlpha = 1;

        eqCtx.fillStyle = 'rgba(255,255,255,0.45)';
        eqCtx.font = '600 9px ui-monospace, Consolas, monospace';
        eqCtx.fillText('100Hz', 6, h - 5);
        eqCtx.fillText('400Hz', w * 0.34, h - 5);
        eqCtx.fillText('1.6k', w * 0.61, h - 5);
        eqCtx.fillText('4.5k', w * 0.85, h - 5);
      };
      drawEqCurve();
    }

    const knobGrid = document.createElement('div');
    knobGrid.className = 'fx-knob-grid';
    for (const [key, spec] of Object.entries(effect.controls)) {
      if (customElements.get('studio-knob')) {
        const knob = document.createElement('studio-knob');
        knob.setAttribute('label', spec.label);
        knob.setAttribute('min', String(spec.min));
        knob.setAttribute('max', String(spec.max));
        knob.setAttribute('step', String(spec.step));
        knob.setAttribute('value', String(slot.params[key]));
        knob.setAttribute('default', String(spec.value));
        knob.setAttribute('unit', spec.unit || '');
        knob.addEventListener('input', () => {
          slot.params[key] = Number(knob.value);
          slot.live?.update();
          drawEqCurve?.();
          save();
        });
        knobGrid.append(knob);
      } else {
        const label = document.createElement('label');
        const name = document.createElement('span');
        const value = document.createElement('output');
        const input = document.createElement('input');
        name.textContent = spec.label;
        value.textContent = `${slot.params[key]}${spec.unit}`;
        input.type = 'range';
        input.min = spec.min;
        input.max = spec.max;
        input.step = spec.step;
        input.value = slot.params[key];
        input.addEventListener('input', () => {
          slot.params[key] = Number(input.value);
          value.textContent = `${input.value}${spec.unit}`;
          slot.live?.update();
          drawEqCurve?.();
          save();
        });
        label.append(name, value, input);
        inspector.append(label);
      }
    }
    if (knobGrid.children.length) inspector.append(knobGrid);
  }

  function render() {
    chainNode.replaceChildren();
    state.chain.forEach((slot, index) => {
      const effect = effects[slot.type];
      const node = document.createElement('div');
      node.className = `fx-slot${slot.enabled ? '' : ' off'}${effect.amp ? ' amp' : ''}${state.selected === slot.id ? ' selected' : ''}`;
      node.draggable = true;
      node.style.setProperty('--fx-color', effect.color);
      node.innerHTML = `
        <strong>${index + 1}. ${effect.name}</strong>
        <small>${effect.kind}</small>
        <i class="slot-led"></i>
        ${
          effect.amp
            ? '<div class="fx-slot-amp-knobs"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="amp-ports"><span>INPUT</span><span>CAB 4×10</span></div>'
            : ''
        }
        <div class="slot-buttons">
          <button type="button" title="模块开关">${slot.enabled ? 'ON' : 'OFF'}</button>
          <button type="button" title="前移">←</button>
          <button type="button" title="后移">→</button>
          <button type="button" title="移除">移除</button>
        </div>
      `;
      const buttons = node.querySelectorAll('button');
      buttons[0].addEventListener('click', event => {
        event.stopPropagation();
        slot.enabled = !slot.enabled;
        save();
        render();
        rebuild();
      });
      buttons[1].addEventListener('click', event => {
        event.stopPropagation();
        move(slot.id, -1);
      });
      buttons[2].addEventListener('click', event => {
        event.stopPropagation();
        move(slot.id, 1);
      });
      buttons[3].addEventListener('click', event => {
        event.stopPropagation();
        slot.live?.dispose();
        state.chain = state.chain.filter(item => item.id !== slot.id);
        if (state.selected === slot.id) state.selected = state.chain[0]?.id || '';
        save();
        render();
        rebuild();
      });
      node.addEventListener('click', () => {
        state.selected = slot.id;
        render();
      });
      node.addEventListener('dragstart', event => {
        node.classList.add('dragging');
        event.dataTransfer.setData('text/plain', slot.id);
      });
      node.addEventListener('dragend', () => {
        node.classList.remove('dragging');
        chainNode.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      });
      node.addEventListener('dragover', event => {
        event.preventDefault();
        node.classList.add('drag-over');
      });
      node.addEventListener('dragleave', () => node.classList.remove('drag-over'));
      node.addEventListener('drop', event => {
        event.preventDefault();
        node.classList.remove('drag-over');
        dropBefore(event.dataTransfer.getData('text/plain'), slot.id);
      });
      chainNode.append(node);
    });

    pathNode.textContent = [
      'INPUT',
      ...state.chain.map(slot => `${effects[slot.type].name}${slot.enabled ? '' : ' (BYPASS)'}`),
      'SAFETY LIMITER',
      'OUTPUT'
    ].join(' → ');

    renderInspector();
    bypass.textContent = state.bypass ? '恢复效果链' : '全部旁通';
    bypass.setAttribute('aria-pressed', String(state.bypass));
    monitor.textContent = state.monitoring ? '关闭实时监听' : '开启实时监听';
    monitor.setAttribute('aria-pressed', String(state.monitoring));
    window.dispatchEvent(new CustomEvent('basslinefxmonitor', { detail: { monitoring: state.monitoring } }));
  }

  function releaseAudio() {
    cancelAnimationFrame(state.meterFrame);
    state.chain.forEach(slot => {
      slot.live?.dispose();
      delete slot.live;
    });
    state.input?.disconnect();
    state.meter?.disconnect();
    state.limiter?.disconnect();
    state.master?.disconnect();
    state.context = state.input = state.meter = state.limiter = state.master = null;
    level.value = 0;
  }

  function attachInput() {
    const shared = window.basslineInput;
    if (!shared) return false;
    if (state.context !== shared.context) {
      releaseAudio();
      state.context = shared.context;
      state.input = state.context.createGain();
      state.meter = state.context.createAnalyser();
      state.meter.fftSize = 512;
      state.limiter = state.context.createDynamicsCompressor();
      state.limiter.threshold.value = -1;
      state.limiter.knee.value = 0;
      state.limiter.ratio.value = 20;
      state.limiter.attack.value = 0.003;
      state.limiter.release.value = 0.1;
      state.master = state.context.createGain();
      state.master.gain.value = 0.8;
      shared.source.connect(state.input);
      watchLevel();
    }
    rebuild();
    return true;
  }

  function rebuild() {
    if (!state.context || !state.input || !state.master) return;
    state.chain.forEach(slot => {
      slot.live?.dispose();
      delete slot.live;
    });
    state.input.disconnect();
    state.meter.disconnect();
    state.limiter.disconnect();
    state.master.disconnect();
    let output = state.input;
    if (!state.bypass) {
      for (const slot of state.chain) {
        if (slot.enabled) {
          slot.live = effects[slot.type].build(state.context, slot.params);
          output.connect(slot.live.input);
          output = slot.live.output;
        }
      }
    }
    output.connect(state.meter).connect(state.limiter).connect(state.master);
    if (state.monitoring) state.master.connect(state.context.destination);
    renderInspector();
  }

  function watchLevel() {
    const data = new Float32Array(512);
    const tick = () => {
      if (!state.meter) return;
      state.meter.getFloatTimeDomainData(data);
      const peak = data.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
      level.value = peak;
      level.title = peak > 0.98 ? '削波警告！请降低前级增益' : `输出峰值 ${Math.round(peak * 100)}%`;
      status.classList.toggle('clip', peak > 0.98);
      state.meterFrame = requestAnimationFrame(tick);
    };
    tick();
  }

  auditionBtn?.addEventListener('click', async () => {
    try {
      const sampler = window.BassSampleEngine;
      await sampler.unlock();
      const ctx = sampler.context;
      const inNode = ctx.createGain();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -2;
      limiter.ratio.value = 16;
      const outGain = ctx.createGain();
      outGain.gain.value = 0.65;

      const built = [];
      let cursor = inNode;
      if (!state.bypass) {
        for (const slot of state.chain) {
          if (slot.enabled && effects[slot.type]) {
            const rt = effects[slot.type].build(ctx, slot.params);
            built.push(rt);
            cursor.connect(rt.input);
            cursor = rt.output;
          }
        }
      }
      cursor.connect(limiter).connect(outGain).connect(ctx.destination);

      // String, fret, MIDI, offset and duration for the E-minor riff.
      const riff = [
        [4, 0, 28, 0.0, 0.32],
        [4, 0, 28, 0.36, 0.16],
        [3, 0, 33, 0.56, 0.24],
        [3, 2, 35, 0.84, 0.22],
        [2, 0, 38, 1.1, 0.26],
        [2, 2, 40, 1.4, 0.45]
      ];
      const now = ctx.currentTime + 0.03;
      riff.forEach(([stringIndex, fret, midi, offset, duration]) => {
        const frequency = 440 * Math.pow(2, (midi - 69) / 12);
        sampler.playNote({ stringIndex, fret, midi, frequency, duration }, { destination: inNode, when: now + offset });
      });
      status.textContent = state.bypass
        ? '正在试听直通干声贝斯 Riff（效果链已旁通）…'
        : `正在通过当前 ${state.chain.filter(s => s.enabled).length} 个生效模块试听贝斯 Riff…`;
      setTimeout(() => {
        built.forEach(rt => rt.dispose());
        try { inNode.disconnect(); limiter.disconnect(); outGain.disconnect(); } catch {}
      }, 2400);
    } catch (err) {
      status.textContent = `试音失败：${err.message}`;
    }
  });

  monitor.addEventListener('click', () => {
    if (state.monitoring) {
      state.monitoring = false;
      state.wantMonitor = false;
      rebuild();
      render();
      status.textContent = '实时监听已关闭，效果链配置已保留。';
      return;
    }
    state.wantMonitor = true;
    status.textContent = '正在请求音频输入；请佩戴耳机避免音箱回授啸叫。';
    if (attachInput()) {
      state.monitoring = true;
      state.wantMonitor = false;
      rebuild();
      render();
      status.textContent = '实时效果链监听运行中。';
    } else {
      document.querySelector('#startMic')?.click();
    }
  });

  bypass.addEventListener('click', () => {
    state.bypass = !state.bypass;
    rebuild();
    render();
    status.textContent = state.bypass ? '全部效果模块已旁通（直通干声）。' : '效果链处理已恢复。';
  });

  presetSelect.addEventListener('change', () => {
    const preset = tonePresets[presetSelect.value];
    if (!preset) return;
    state.chain.forEach(slot => slot.live?.dispose());
    state.chain = preset.items.map(([type, overrides]) => makeSlot(type, overrides));
    state.selected = state.chain[0]?.id || '';
    save();
    render();
    rebuild();
    status.textContent = `已载入「${preset.label}」音色效果链。`;
    presetSelect.value = '';
  });

  rack.querySelector('#fxClear').addEventListener('click', () => {
    state.chain.forEach(slot => slot.live?.dispose());
    state.chain = [];
    state.selected = '';
    save();
    render();
    rebuild();
    status.textContent = '效果链已清空。';
  });

  async function refreshInputs() {
    try {
      const selected = inputSelect.value || window.basslineSettings?.audioDeviceId || '';
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === 'audioinput');
      inputSelect.replaceChildren(new Option('系统默认设备', ''));
      devices.forEach((device, index) => inputSelect.add(new Option(device.label || `音频输入 ${index + 1}`, device.deviceId)));
      if ([...inputSelect.options].some(o => o.value === selected)) inputSelect.value = selected;
    } catch {}
  }

  inputSelect.addEventListener('change', async () => {
    window.dispatchEvent(new CustomEvent('basslineinputdeviceselected', { detail: { deviceId: inputSelect.value } }));
    state.monitoring = false;
    render();
    status.textContent = '正在切换输入设备…';
    await window.basslineSelectInput?.(inputSelect.value);
    if (attachInput()) {
      state.monitoring = true;
      rebuild();
      render();
      status.textContent = '输入设备已切换，实时效果链运行中。';
    }
  });

  rack.querySelector('#fxExport').addEventListener('click', () => {
    const blob = new Blob(
      [JSON.stringify({ version: 1, chain: state.chain.map(({ type, enabled, params }) => ({ type, enabled, params })) }, null, 2)],
      { type: 'application/json' }
    );
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'bassline-fx-preset.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status.textContent = '效果链预设 JSON 已导出。';
  });

  const importFile = rack.querySelector('#fxImportFile');
  rack.querySelector('#fxImport').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async () => {
    try {
      const parsed = JSON.parse(await importFile.files[0].text());
      const chain = normaliseChain(parsed.chain);
      if (!chain.length) throw Error('预设为空或格式无效');
      state.chain.forEach(slot => slot.live?.dispose());
      state.chain = chain;
      state.selected = chain[0]?.id || '';
      save();
      render();
      rebuild();
      status.textContent = '效果链预设已成功导入。';
    } catch (error) {
      status.textContent = `导入失败：${error.message}`;
    } finally {
      importFile.value = '';
    }
  });

  window.addEventListener('basslineinputready', () => {
    refreshInputs();
    attachInput();
    if (state.wantMonitor) {
      state.monitoring = true;
      state.wantMonitor = false;
      rebuild();
      render();
      status.textContent = '实时效果链监听运行中。';
    }
  });

  window.addEventListener('basslineinputstopped', () => {
    state.monitoring = state.wantMonitor = false;
    releaseAudio();
    render();
    status.textContent = '音频输入已停止，效果链配置已保留。';
  });

  refreshInputs();
  render();
})();
