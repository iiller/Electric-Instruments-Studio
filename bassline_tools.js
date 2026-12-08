(() => {
  const practice = document.querySelector('.practice-zone');
  if (!practice) return;

  const practiceHeading = practice.querySelector('.section-heading');
  const headerActions = practice.querySelector('.practice-header-actions') || practiceHeading;
  const practiceToggle = Object.assign(document.createElement('button'), { type: 'button', className: 'practice-toggle' });
  const practiceBody = Object.assign(document.createElement('div'), { className: 'practice-body' });
  const practiceBodyInner = Object.assign(document.createElement('div'), { className: 'practice-body-inner' });
  [...practice.children].filter(n => n !== practiceHeading).forEach(n => practiceBodyInner.append(n));
  practiceBody.append(practiceBodyInner); practice.append(practiceBody);
  const setPracticeOpen = open => {
    practice.classList.toggle('collapsed', !open); practiceBody.inert = !open; practiceBody.setAttribute('aria-hidden', String(!open));
    practiceToggle.textContent = open ? '收起指板' : '展开指板'; practiceToggle.setAttribute('aria-expanded', String(open));
  };
  practiceToggle.addEventListener('click', () => setPracticeOpen(practice.classList.contains('collapsed')));
  headerActions.append(practiceToggle); setPracticeOpen(true);

  const score = document.createElement('section');
  score.className = 'score-viewer'; score.dataset.workspace = 'score';
  score.innerHTML = `
    <div class="score-head">
      <div><span class="section-kicker">SCORE &amp; TAB READER</span><h2>GTP / PDF 谱面查看器</h2><p class="card-subtitle">支持直接拖入或选择 Guitar Pro (.gtp / .gp3 / .gp4 / .gp5 / .gpx) 与 PDF 乐谱</p></div>
      <div class="score-head-actions">
        <label class="score-upload-btn">📂 读取谱面文件<input id="gtpFile" type="file" accept=".gtp,.gp,.gp3,.gp4,.gp5,.gpx,.pdf,application/pdf" hidden></label>
        <select id="gtpTrack" hidden aria-label="选择乐器轨道"></select>
        <div id="gtpZoomGroup" class="score-zoom-group" role="group" aria-label="谱面缩放" hidden>
          <button type="button" id="gtpZoomOut" title="缩小谱面">−</button><span id="gtpZoomLabel" aria-live="polite" aria-atomic="true">110%</span><button type="button" id="gtpZoomIn" title="放大谱面">＋</button>
        </div>
        <button type="button" id="gtpNightBtn" aria-pressed="false" title="切换暗色护眼谱面（适合夜间练琴）">🌙 夜间谱面</button>
        <button type="button" id="gtpFocusBtn" aria-pressed="false" title="专注全屏看谱模式（按 Esc 退出）">⛶ 专注看谱</button>
      </div>
    </div>
    <p id="gtpStatus" class="score-status">支持 GTP、GP、GP3、GP4、GP5、GPX 多轨曲谱解析及 PDF 页面自适应阅读。</p>
    <div id="gtpScore" class="score-paper"><div id="gtpRender" class="gtp-render"></div><iframe id="pdfView" class="pdf-view" title="PDF 谱面" hidden></iframe></div>`;
  document.querySelector('main')?.append(score);

  const hexToRgb = hex => {
    const clean = String(hex || '').replace('#', '').trim();
    const num = clean.length === 6 ? parseInt(clean, 16) : NaN;
    return Number.isFinite(num) ? [(num >> 16) & 255, (num >> 8) & 255, num & 255] : null;
  };
  const rgbToHsl = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    let h = 0, s = 0;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = (max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6;
    }
    return [h * 360, s * 100, l * 100];
  };
  const hslToHex = (h, s, l) => {
    h = (((h % 360) + 360) % 360) / 60; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h % 2) - 1)), m = l - c / 2;
    const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];
    return `#${[r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`;
  };
  function buildDynamicPaletteFromRgb(r, g, b) {
    const [h, rawS] = rgbToHsl(r, g, b), s = Math.max(36, Math.min(82, rawS < 12 ? 42 : rawS));
    return {
      '--bg': hslToHex(h, Math.min(22, s * 0.28), 6.5),
      '--bg-glow': `hsla(${Math.round(h)}, ${Math.round(Math.min(85, s + 8))}%, 62%, 0.14)`,
      '--bg-glow-secondary': `hsla(${Math.round((h + 38) % 360)}, ${Math.round(Math.min(72, s))}%, 58%, 0.08)`,
      '--panel': hslToHex(h, Math.min(20, s * 0.26), 10.5), '--panel2': hslToHex(h, Math.min(20, s * 0.25), 14.5),
      '--panel-inset': hslToHex(h, Math.min(24, s * 0.3), 7.6), '--control-bg': hslToHex(h, Math.min(18, s * 0.23), 16.5),
      '--control-hover': hslToHex(h, Math.min(20, s * 0.25), 21.5), '--line': hslToHex(h, Math.min(20, s * 0.24), 21),
      '--line-strong': hslToHex(h, Math.min(22, s * 0.26), 30), '--text': hslToHex(h, 14, 95),
      '--muted': hslToHex(h, 13, 66), '--subtle': hslToHex(h, 11, 47), '--accent-ink': hslToHex(h, 48, 10),
      accentHex: hslToHex(h, Math.max(54, Math.min(84, s)), 72),
      sourceHex: `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`
    };
  }

  let detectedSystemRgb = null, detectedSystemSource = 'Windows 系统主题色';
  async function detectSystemDynamicColor() {
    try {
      if (window.pywebview?.api?.get_system_dynamic_color) {
        const res = await window.pywebview.api.get_system_dynamic_color(), rgb = hexToRgb(res?.hex || res?.accent);
        if (rgb) { detectedSystemRgb = rgb; detectedSystemSource = res?.source || 'Windows 桌面壁纸 / 主题色'; return rgb; }
      }
    } catch {}
    const probe = document.createElement('span');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;color:AccentColor;';
    document.body.append(probe);
    const m = getComputedStyle(probe).color.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
    probe.remove();
    if (m) { detectedSystemRgb = [Number(m[1]), Number(m[2]), Number(m[3])]; detectedSystemSource = 'Windows 系统主题色'; return detectedSystemRgb; }
    detectedSystemRgb = [122, 184, 255]; detectedSystemSource = '默认动态蓝'; return detectedSystemRgb;
  }

  const panelHost = practice.parentElement;
  const panelDefinitions = [
    ['workbench', document.querySelector('.workbench'), '节拍器与调音'],
    ['fretboard', practice, '互动双乐器指板'],
    ['circle', document.querySelector('.circle-fifths'), '五度圈与顺阶和弦'],
    ['effects', document.querySelector('.studio-rack'), '实时效果器与箱头'],
    ['score', score, 'GTP / PDF 谱面']
  ].filter(([, node]) => node);

  const defaultPreferences = {
    theme: 'studio', accent: '#7dd3b0', dynamicColor: true, oledPure: false, scale: 100, compact: false,
    defaultTuning: window.InstrumentProfile.defaultTuning, accidental: 'sharp', fretSpan: 24, leftHanded: false,
    a4: 440, tunerTolerance: 5, audioDeviceId: '', startView: 'all', lastView: 'all', shortcuts: true, visualFlash: true,
    modules: { circle: true, drum: true }, order: panelDefinitions.map(([id]) => id)
  };
  const themeAccentDefaults = { studio: '#7dd3b0', midnight: '#6cb6ff', warm: '#f0b365', nord: '#88c0d0', tokyo: '#7aa2f7', catppuccin: '#cba6f7', ink: '#d1d5db' };

  let preferences = { ...defaultPreferences };
  try {
    const raw = window.StudioStorage.preferences({ defaultTuning: window.InstrumentProfile.defaultTuning });
    preferences = { ...defaultPreferences, ...raw, modules: { ...defaultPreferences.modules, ...(raw.modules || {}) } };
    if (!Object.hasOwn(themeAccentDefaults, preferences.theme)) preferences.theme = defaultPreferences.theme;
  } catch {}

  const settingsButton = Object.assign(document.createElement('button'), { type: 'button', id: 'settingsButton', className: 'settings-button', textContent: '⚙ 个性化设置' });
  (document.querySelector('.brand-quick-actions') || document.querySelector('.app-brand'))?.append(settingsButton);

  const settings = Object.assign(document.createElement('dialog'), { className: 'studio-settings' });
  settings.innerHTML = `
    <div class="settings-head"><h2>工作台偏好 / 音频校准</h2><button type="button" id="settingsClose">关闭</button></div>
    <div class="settings-body">
      <section class="settings-group"><h3>外观与动态配色</h3>
        <div id="uiDynamicNote" class="dynamic-color-note"><span id="uiDynamicSource">正在读取系统动态色…</span><span class="dynamic-color-chip"><i></i><span id="uiDynamicHex">—</span></span></div>
        <label class="settings-row"><span class="settings-row-text"><span>动态配色</span><small>自动跟随 Windows 系统主题色与壁纸生成 Material You 配色</small></span><input id="uiDynamicColor" class="m3-switch" type="checkbox" checked></label>
        <label class="settings-row" id="uiThemeRow">配色方案<select id="uiTheme"><option value="studio">翡翠监听（默认）</option><option value="midnight">午夜深蓝</option><option value="warm">复古电子管</option><option value="nord">北欧霜蓝 Nord</option><option value="tokyo">东京夜色 Tokyo Night</option><option value="catppuccin">卡布奇诺 Mocha</option><option value="ink">水墨极简 Ink</option></select></label>
        <label class="settings-row" id="uiAccentRow">自定义强调色<input id="uiAccent" type="color" value="#7dd3b0"></label>
        <label class="settings-row"><span class="settings-row-text"><span>OLED 优化</span><small>深色模式下使用纯黑背景</small></span><input id="uiOledPure" class="m3-switch" type="checkbox"></label>
        <label class="settings-row">全局字号缩放<span class="settings-row-control"><input id="uiScale" type="range" min="85" max="115" step="5" value="100"><output id="uiScaleValue">100%</output></span></label>
        <label class="settings-row">紧凑录音室布局<input id="uiCompact" class="m3-switch" type="checkbox"></label>
      </section>
      <section class="settings-group"><h3>乐器与指板偏好</h3>
        <label class="settings-row">默认启动调弦（切换调弦时自动记住）<select id="uiDefaultTuning"><option value="BEADG">5 弦标准 · BEADG</option><option value="EADG">4 弦标准 · EADG</option><option value="DADG">4 弦 Drop D · DADG</option><option value="DGCF">4 弦降全音 · DGCF</option></select></label>
        <label class="settings-row">升降号记法<select id="uiAccidental"><option value="sharp">♯ 升号（C# D# F# G# A#）</option><option value="flat">♭ 降号（D♭ E♭ G♭ A♭ B♭）</option></select></label>
        <label class="settings-row">指板显示品数<select id="uiFretSpan"><option value="24">24 品全指板</option><option value="12">12 品专注模式（更大品格）</option></select></label>
        <label class="settings-row">左手琴镜像指板<input id="uiLeftHanded" class="m3-switch" type="checkbox"></label>
      </section>
      <section class="settings-group"><h3>调音台与音频校准</h3>
        <label class="settings-row">标准音 A4 基准频率<span class="settings-row-control"><input id="uiA4" type="range" min="432" max="445" step="1" value="440"><output id="uiA4Value">440 Hz</output></span></label>
        <label class="settings-row">调音准度容差<select id="uiTolerance"><option value="8">宽松 (±8 cents)</option><option value="5">标准 (±5 cents)</option><option value="2">录音棚严格 (±2 cents)</option></select></label>
      </section>
      <section class="settings-group"><h3>练琴效率与快捷键</h3>
        <label class="settings-row">默认启动视图<select id="uiStartView"><option value="all">全部工作台</option><option value="last">记住上次退出视图</option><option value="rhythm">节奏与调音</option><option value="theory">指板与乐理</option><option value="fx">效果器机架</option><option value="score">谱面查看器</option></select></label>
        <label class="settings-row">视觉强拍微闪提示<input id="uiVisualFlash" class="m3-switch" type="checkbox" checked></label>
        <label class="settings-row">启用全局键盘快捷键<input id="uiShortcuts" class="m3-switch" type="checkbox" checked></label>
        <div class="shortcut-legend" aria-label="快捷键速查"><span><kbd>Space</kbd> 节拍器启停</span><span><kbd>T</kbd> Tap 测速</span><span><kbd>[</kbd> / <kbd>]</kbd> BPM −5/+5</span><span><kbd>1</kbd>–<kbd>5</kbd> 切换视图</span></div>
      </section>
      <section class="settings-group"><h3>模块开关与面板顺序</h3>
        <label class="settings-row">五度圈与顺阶和弦<input id="uiCircle" class="m3-switch" type="checkbox" checked></label>
        <label class="settings-row">节拍器内置律动鼓机<input id="uiDrum" class="m3-switch" type="checkbox" checked></label>
        <p class="settings-hint">可悬停模块顶部「⠿ 拖动排序」自由拖拽，或使用下方按钮调整顺序。</p>
        <div id="settingsOrder" class="settings-order"></div>
      </section>
      <section class="settings-group"><h3>音频校准与低延迟</h3><p class="settings-hint">使用外置声卡 Hi-Z 输入、48 kHz 与设备支持的低缓冲（如 64–128 samples）；关闭 Windows 音频增强与空间音效，佩戴有线耳机。状态栏延迟为浏览器 baseLatency + outputLatency 估算，不含完整输入往返延迟；音高分析使用独立侧链。</p></section>
      <section class="settings-group"><h3>配置备份与迁移</h3><p class="settings-hint">一键打包导出或恢复全部设置、节拍器参数与实时效果器链预设。</p>
        <div class="settings-backup-row"><button type="button" id="settingsExportAll">💾 导出全部配置 JSON</button><button type="button" id="settingsImportAll">📂 导入配置 JSON</button><input id="settingsImportFile" type="file" accept="application/json,.json" hidden></div>
        <div id="settingsStatus" class="settings-status" role="status"></div>
      </section>
      <button type="button" id="settingsReset">恢复默认外观与全部设置</button>
    </div>`;
  document.body.append(settings);

  const $ = s => settings.querySelector(s);
  const orderNode = $('#settingsOrder'), dynamicColorNode = $('#uiDynamicColor'), dynamicNote = $('#uiDynamicNote'),
    dynamicSource = $('#uiDynamicSource'), dynamicHex = $('#uiDynamicHex'), themeRow = $('#uiThemeRow'), accentRow = $('#uiAccentRow'),
    themeNode = $('#uiTheme'), accentNode = $('#uiAccent'), oledPureNode = $('#uiOledPure'), scaleNode = $('#uiScale'),
    scaleValue = $('#uiScaleValue'), compactNode = $('#uiCompact'), defaultTuningNode = $('#uiDefaultTuning'),
    accidentalNode = $('#uiAccidental'), fretSpanNode = $('#uiFretSpan'), leftHandedNode = $('#uiLeftHanded'),
    a4Node = $('#uiA4'), a4Value = $('#uiA4Value'), toleranceNode = $('#uiTolerance'), startViewNode = $('#uiStartView'),
    visualFlashNode = $('#uiVisualFlash'), shortcutsNode = $('#uiShortcuts'), circleNode = $('#uiCircle'),
    drumNode = $('#uiDrum'), settingsStatus = $('#settingsStatus');

  function syncRangeFill(input) {
    const min = Number(input.min || 0), max = Number(input.max || 100);
    const f = max > min ? (input.valueAsNumber - min) / (max - min) : 0;
    input.style.setProperty('--range-pct', `${f * 100}%`);
    input.style.setProperty('--range-offset', `${2 - 4 * f}px`);
  }
  document.querySelectorAll('input[type="range"]').forEach(i => { syncRangeFill(i); i.addEventListener('input', () => syncRangeFill(i)); });

  const savePreferences = () => { try { window.StudioStorage.savePreferences(preferences); } catch {} };
  const dynamicCssVars = ['--bg', '--bg-glow', '--bg-glow-secondary', '--panel', '--panel2', '--panel-inset', '--control-bg', '--control-hover', '--line', '--line-strong', '--text', '--muted', '--subtle', '--accent-ink'];
  let activeWorkspace = preferences.startView === 'last' ? (preferences.lastView || 'all') : (preferences.startView || 'all');

  function activateWorkspaceTab(view, scrollTop = false) {
    const tabs = [...document.querySelectorAll('.workspace-tab')], target = tabs.find(t => t.dataset.view === view) || tabs[0];
    activeWorkspace = target?.dataset.view || 'all';
    if (activeWorkspace === 'score') window.ensureStudioScore?.().catch(() => {});
    tabs.forEach(b => { const on = b === target; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
    preferences.lastView = activeWorkspace; savePreferences(); updateWorkspaceVisibility();
    if (scrollTop && window.scrollY > 140) window.scrollTo({ top: 0 });
  }

  function updateWorkspaceVisibility() {
    panelDefinitions.forEach(([id, node]) => {
      const disabled = id === 'circle' && !preferences.modules.circle;
      node.hidden = disabled;
      if (activeWorkspace === 'all' || ((node.dataset.workspace || id) === activeWorkspace && !disabled)) node.removeAttribute('data-workspace-hidden');
      else node.setAttribute('data-workspace-hidden', 'true');
    });
    const dm = document.querySelector('.drum-machine-v2');
    if (dm) dm.hidden = !preferences.modules.drum;
    window.dispatchEvent(new Event('resize'));
  }
  document.querySelectorAll('.workspace-tab').forEach(t => t.addEventListener('click', () => activateWorkspaceTab(t.dataset.view || 'all', true)));

  const currentOrder = () => [...panelHost.querySelectorAll('[data-panel-id]')].map(n => n.dataset.panelId);
  function exposeSettings() {
    window.basslineSettings = {
      accidental: preferences.accidental || 'sharp', fretSpan: Number(preferences.fretSpan) === 12 ? 12 : 24,
      leftHanded: Boolean(preferences.leftHanded), a4: Math.max(432, Math.min(445, Number(preferences.a4) || 440)),
      tunerTolerance: Number(preferences.tunerTolerance) || 5, audioDeviceId: preferences.audioDeviceId || '',
      shortcuts: preferences.shortcuts !== false, visualFlash: preferences.visualFlash !== false,
      defaultTuning: preferences.defaultTuning || window.InstrumentProfile.defaultTuning
    };
    window.dispatchEvent(new CustomEvent('basslinesettingschange', { detail: window.basslineSettings }));
  }

  function applyPreferences() {
    dynamicCssVars.forEach(p => document.body.style.removeProperty(p));
    const useDynamic = Boolean(preferences.dynamicColor);
    let activeAccent = preferences.accent;
    if (useDynamic && detectedSystemRgb) {
      delete document.body.dataset.uiTheme;
      const palette = buildDynamicPaletteFromRgb(...detectedSystemRgb);
      for (const [k, v] of Object.entries(palette)) if (k.startsWith('--')) document.body.style.setProperty(k, v);
      activeAccent = palette.accentHex; dynamicSource.textContent = `已自动采样：${detectedSystemSource}`; dynamicHex.textContent = palette.accentHex.toUpperCase();
    } else if (preferences.theme === 'studio') delete document.body.dataset.uiTheme;
    else document.body.dataset.uiTheme = preferences.theme;

    document.body.classList.toggle('oled-pure', Boolean(preferences.oledPure));
    document.body.classList.toggle('compact', Boolean(preferences.compact));
    document.documentElement.style.fontSize = `${preferences.scale}%`;
    document.documentElement.style.setProperty('--user-accent', activeAccent);

    dynamicColorNode.checked = useDynamic; dynamicNote.hidden = !useDynamic;
    themeRow.classList.toggle('disabled', useDynamic); accentRow.classList.toggle('disabled', useDynamic);
    themeNode.disabled = accentNode.disabled = useDynamic;
    oledPureNode.checked = Boolean(preferences.oledPure); themeNode.value = preferences.theme; accentNode.value = preferences.accent;
    scaleNode.value = preferences.scale; syncRangeFill(scaleNode); scaleValue.textContent = `${preferences.scale}%`;
    compactNode.checked = Boolean(preferences.compact);
    defaultTuningNode.value = preferences.defaultTuning || window.InstrumentProfile.defaultTuning;
    accidentalNode.value = preferences.accidental || 'sharp'; fretSpanNode.value = String(preferences.fretSpan === 12 ? 12 : 24);
    leftHandedNode.checked = Boolean(preferences.leftHanded);
    a4Node.value = String(preferences.a4 || 440); syncRangeFill(a4Node); a4Value.textContent = `${preferences.a4 || 440} Hz`;
    toleranceNode.value = String(preferences.tunerTolerance || 5); startViewNode.value = preferences.startView || 'all';
    visualFlashNode.checked = preferences.visualFlash !== false; shortcutsNode.checked = preferences.shortcuts !== false;
    circleNode.checked = preferences.modules.circle !== false; drumNode.checked = preferences.modules.drum !== false;
    exposeSettings(); updateWorkspaceVisibility(); window.dispatchEvent(new CustomEvent('basslinethemechange'));
  }

  function applyOrder(order) {
    const anchor = [...panelHost.children].find(n => n.tagName === 'DIALOG') || null;
    order.map(id => panelDefinitions.find(([pid]) => pid === id)).filter(Boolean).forEach(([, node]) => panelHost.insertBefore(node, anchor));
    preferences.order = currentOrder(); renderOrder();
  }
  function movePanel(id, offset) {
    const order = currentOrder(), from = order.indexOf(id), to = Math.max(0, Math.min(order.length - 1, from + offset));
    if (from === to) return;
    order.splice(to, 0, order.splice(from, 1)[0]); applyOrder(order); savePreferences();
  }
  function renderOrder() {
    if (!orderNode) return;
    orderNode.replaceChildren();
    currentOrder().forEach((id, idx, order) => {
      const def = panelDefinitions.find(([pid]) => pid === id), row = document.createElement('div');
      row.className = 'settings-panel-row'; row.innerHTML = `<span>⠿</span><b>${def?.[2] || id}</b>`;
      [['↑', -1], ['↓', 1]].forEach(([label, off]) => {
        const btn = Object.assign(document.createElement('button'), { type: 'button', textContent: label, disabled: off < 0 ? idx === 0 : idx === order.length - 1 });
        btn.addEventListener('click', () => movePanel(id, off)); row.append(btn);
      });
      orderNode.append(row);
    });
  }

  panelDefinitions.forEach(([id, node, label]) => {
    node.dataset.panelId = id; node.classList.add('sortable-panel');
    const grip = Object.assign(document.createElement('button'), { type: 'button', className: 'panel-grip', draggable: true, textContent: '⠿ 拖动排序' });
    grip.setAttribute('aria-label', `拖动${label}模块排序`);
    grip.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', id); node.classList.add('dragging'); });
    grip.addEventListener('dragend', () => node.classList.remove('dragging'));
    node.addEventListener('dragover', e => { if (!e.dataTransfer.types.includes('Files')) { e.preventDefault(); node.classList.add('drag-over'); } });
    node.addEventListener('dragleave', () => node.classList.remove('drag-over'));
    node.addEventListener('drop', e => {
      if (e.dataTransfer.files?.length) return;
      e.preventDefault(); node.classList.remove('drag-over');
      const src = panelDefinitions.find(([pid]) => pid === e.dataTransfer.getData('text/plain'))?.[1];
      if (src && src !== node) { node.before(src); preferences.order = currentOrder(); renderOrder(); savePreferences(); }
    });
    node.append(grip);
  });

  applyOrder([...new Set([...preferences.order.filter(id => panelDefinitions.some(([pid]) => pid === id)), ...defaultPreferences.order])]);
  applyPreferences();
  if (preferences.defaultTuning && preferences.defaultTuning !== window.InstrumentProfile.defaultTuning) window.applyTuning?.(preferences.defaultTuning);
  activateWorkspaceTab(activeWorkspace, false);

  window.addEventListener('basslinetuningchange', e => {
    if (!window.instrumentChanging && e.detail?.id && preferences.defaultTuning !== e.detail.id) {
      preferences.defaultTuning = e.detail.id; defaultTuningNode.value = e.detail.id; savePreferences();
    }
  });
  window.addEventListener('basslineinputdeviceselected', e => { preferences.audioDeviceId = e.detail?.deviceId || ''; exposeSettings(); savePreferences(); });
  window.addEventListener('keydown', e => {
    if (preferences.shortcuts === false || document.querySelector('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const map = { Digit1: 'all', Digit2: 'rhythm', Digit3: 'theory', Digit4: 'fx', Digit5: 'score' };
    if (map[e.code]) activateWorkspaceTab(map[e.code], true);
  });

  settingsButton.addEventListener('click', () => { settingsStatus.textContent = ''; settings.showModal(); });
  $('#settingsClose').addEventListener('click', () => settings.close());
  settings.addEventListener('click', e => { if (e.target === settings) settings.close(); });

  dynamicColorNode.addEventListener('change', async () => {
    preferences.dynamicColor = dynamicColorNode.checked;
    if (preferences.dynamicColor) await detectSystemDynamicColor();
    applyPreferences(); savePreferences();
  });
  themeNode.addEventListener('change', () => {
    const prev = themeAccentDefaults[preferences.theme], next = themeNode.value;
    preferences.theme = next;
    if (!preferences.accent || preferences.accent.toLowerCase() === prev?.toLowerCase()) preferences.accent = themeAccentDefaults[next] || '#7dd3b0';
    applyPreferences(); savePreferences();
  });
  detectSystemDynamicColor().then(() => { if (preferences.dynamicColor) applyPreferences(); });
  window.addEventListener('focus', () => { if (preferences.dynamicColor) detectSystemDynamicColor().then(() => applyPreferences()); });

  [
    [oledPureNode, 'change', () => { preferences.oledPure = oledPureNode.checked; applyPreferences(); }],
    [accentNode, 'input', () => { preferences.accent = accentNode.value; applyPreferences(); }],
    [scaleNode, 'input', () => { preferences.scale = Number(scaleNode.value); applyPreferences(); }],
    [compactNode, 'change', () => { preferences.compact = compactNode.checked; applyPreferences(); }],
    [defaultTuningNode, 'change', () => { preferences.defaultTuning = defaultTuningNode.value; window.applyTuning?.(preferences.defaultTuning); }],
    [accidentalNode, 'change', () => { preferences.accidental = accidentalNode.value; applyPreferences(); }],
    [fretSpanNode, 'change', () => { preferences.fretSpan = Number(fretSpanNode.value); applyPreferences(); }],
    [leftHandedNode, 'change', () => { preferences.leftHanded = leftHandedNode.checked; applyPreferences(); }],
    [a4Node, 'input', () => { preferences.a4 = Number(a4Node.value); applyPreferences(); }],
    [toleranceNode, 'change', () => { preferences.tunerTolerance = Number(toleranceNode.value); applyPreferences(); }],
    [startViewNode, 'change', () => { preferences.startView = startViewNode.value; }],
    [visualFlashNode, 'change', () => { preferences.visualFlash = visualFlashNode.checked; applyPreferences(); }],
    [shortcutsNode, 'change', () => { preferences.shortcuts = shortcutsNode.checked; applyPreferences(); }],
    [circleNode, 'change', () => { preferences.modules.circle = circleNode.checked; applyPreferences(); }],
    [drumNode, 'change', () => { preferences.modules.drum = drumNode.checked; applyPreferences(); }]
  ].forEach(([node, evt, fn]) => node.addEventListener(evt, () => { fn(); savePreferences(); }));

  $('#settingsExportAll').addEventListener('click', () => {
    savePreferences(); window.dispatchEvent(new Event('studiobeforebackup'));
    const blob = new Blob([JSON.stringify(window.StudioStorage.export(), null, 2)], { type: 'application/json' });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'electric-instruments-studio-backup.json' });
    link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    settingsStatus.textContent = '已导出全局偏好与两件乐器全部配置。';
  });
  const importCfgInput = $('#settingsImportFile');
  $('#settingsImportAll').addEventListener('click', () => importCfgInput.click());
  importCfgInput.addEventListener('change', async () => {
    try {
      const f = importCfgInput.files[0]; if (!f) return;
      if (f.size > 2 * 1024 * 1024) throw Error('配置文件超过 2 MB');
      window.StudioStorage.import(JSON.parse(await f.text())); location.reload();
    } catch (error) { settingsStatus.textContent = `导入失败：${error.message}`; }
    finally { importCfgInput.value = ''; }
  });
  $('#settingsReset').addEventListener('click', () => {
    preferences = { ...defaultPreferences, modules: { ...defaultPreferences.modules }, order: [...defaultPreferences.order] };
    applyOrder(preferences.order); applyPreferences(); window.applyTuning?.(preferences.defaultTuning); savePreferences();
    settingsStatus.textContent = '已恢复全部默认外观与偏好设置。';
  });

  const file = score.querySelector('#gtpFile'), track = score.querySelector('#gtpTrack'), status = score.querySelector('#gtpStatus'),
    paperWrap = score.querySelector('#gtpScore'), paper = score.querySelector('#gtpRender'), pdf = score.querySelector('#pdfView'),
    zoomGroup = score.querySelector('#gtpZoomGroup'), zoomLabel = score.querySelector('#gtpZoomLabel');
  let api = null, scoreScale = 1.1, loadedScore = null, pdfUrl = '', alphaLoading;
  function ensureAlphaTab() {
    if (api) return Promise.resolve(api);
    return alphaLoading ??= (async () => {
      if (!window.alphaTab) await new Promise((resolve, reject) => {
        const s = Object.assign(document.createElement('script'), { src: 'alphatab/alphaTab.min.js', onload: resolve, onerror: () => { s.remove(); reject(Error('本地 alphaTab 引擎加载失败，请检查 alphatab 目录')); } });
        document.head.append(s);
      });
      api = new alphaTab.AlphaTabApi(paper, { core: { useWorkers: false, fontDirectory: 'alphatab/font/' }, display: { scale: scoreScale, layoutMode: 'page', barsPerRow: 4, stretchForce: 0.85 } });
      api.scoreLoaded.on(value => {
        loadedScore = value; track.replaceChildren(...value.tracks.map((item, i) => new Option(`${i + 1}. ${item.name || item.shortName || '未命名轨道'}`, i)));
        const pattern = window.InstrumentProfile.id === 'bass' ? /bass|贝斯|低音/i : /guitar|吉他|lead|rhythm|overdrive|dist/i;
        const idx = value.tracks.findIndex(t => pattern.test(`${t.name} ${t.shortName}`));
        if (idx >= 0) { track.value = String(idx); api.renderTracks([value.tracks[idx]]); }
        track.hidden = value.tracks.length < 2; zoomGroup.hidden = false;
        status.textContent = `已载入：${value.title || '曲谱'} · 共 ${value.tracks.length} 条轨道${idx >= 0 ? '（已自动定位当前乐器轨）' : ''}`;
      });
      api.error.on(err => { status.textContent = `读取失败：${err.message || err}`; });
      return api;
    })().catch(err => { alphaLoading = null; status.textContent = err.message; throw err; });
  }
  window.ensureStudioScore = ensureAlphaTab;
  track.addEventListener('change', () => { if (loadedScore && api) api.renderTracks([loadedScore.tracks[Number(track.value)]]); });
  const updateZoom = delta => {
    if (!api || !loadedScore) return;
    scoreScale = Math.max(0.7, Math.min(1.6, Math.round((scoreScale + delta) * 10) / 10));
    zoomLabel.textContent = `${Math.round(scoreScale * 100)}%`;
    api.settings.display.scale = scoreScale; api.updateSettings(); api.render();
  };
  score.querySelector('#gtpZoomOut').addEventListener('click', () => updateZoom(-0.1));
  score.querySelector('#gtpZoomIn').addEventListener('click', () => updateZoom(0.1));

  const nightBtn = score.querySelector('#gtpNightBtn'), focusBtn = score.querySelector('#gtpFocusBtn');
  const setNightScore = on => { paperWrap.classList.toggle('night-score', on); nightBtn?.setAttribute('aria-pressed', String(on)); try { window.StudioStorage.set('score.night', on ? '1' : '0'); } catch {} };
  try { if (window.StudioStorage.get('score.night') === '1') setNightScore(true); } catch {}
  nightBtn?.addEventListener('click', () => setNightScore(!paperWrap.classList.contains('night-score')));
  const setScoreFocus = on => {
    document.body.classList.toggle('score-focus-mode', on); focusBtn?.setAttribute('aria-pressed', String(on));
    if (focusBtn) focusBtn.textContent = on ? '✕ 退出专注' : '⛶ 专注看谱';
    if (on) score.scrollIntoView({ block: 'start' });
    window.dispatchEvent(new Event('resize'));
  };
  focusBtn?.addEventListener('click', () => setScoreFocus(!document.body.classList.contains('score-focus-mode')));
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('score-focus-mode')) setScoreFocus(false); });

  async function handleScoreFile(selected) {
    if (!selected) return;
    if (selected.size > 100 * 1024 * 1024) { status.textContent = '文件超过 100 MB，已取消读取。'; return; }
    if (selected.type === 'application/pdf' || selected.name.toLowerCase().endsWith('.pdf')) {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      pdfUrl = URL.createObjectURL(selected); paper.hidden = true; pdf.hidden = false;
      pdf.src = `${pdfUrl}#page=1&zoom=page-fit`; track.hidden = zoomGroup.hidden = true;
      status.textContent = `${selected.name} · PDF 谱面视图`; return;
    }
    try { await ensureAlphaTab(); } catch { return; }
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = ''; pdf.removeAttribute('src'); }
    pdf.hidden = true; paper.hidden = false; status.textContent = `正在解析 ${selected.name}…`;
    try { if (!api.load(await selected.arrayBuffer())) throw Error('不支持的曲谱文件格式'); }
    catch (error) { status.textContent = `读取失败：${error.message}`; }
  }
  file.addEventListener('change', () => handleScoreFile(file.files[0]));
  paperWrap.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); paperWrap.classList.add('drop-active'); } });
  paperWrap.addEventListener('dragleave', () => paperWrap.classList.remove('drop-active'));
  paperWrap.addEventListener('drop', e => { paperWrap.classList.remove('drop-active'); const d = e.dataTransfer?.files?.[0]; if (d) { e.preventDefault(); handleScoreFile(d); } });

  function updateInstrumentPreferences() {
    defaultPreferences.defaultTuning = window.InstrumentProfile.defaultTuning;
    preferences = { ...defaultPreferences, ...window.StudioStorage.preferences({ defaultTuning: window.InstrumentProfile.defaultTuning }) };
    defaultTuningNode.replaceChildren(...Object.entries(window.InstrumentProfile.tunings).map(([id, t]) => new Option(t.title, id)));
    applyPreferences(); window.applyTuning?.(preferences.defaultTuning);
  }
  window.addEventListener('instrumentwillchange', savePreferences);
  window.addEventListener('instrumentchange', updateInstrumentPreferences);
  updateInstrumentPreferences();
  if (activeWorkspace === 'score') ensureAlphaTab().catch(() => {});
})();
