(() => {
  const key = 'electric-instruments-studio.v1';
  const instrumentFields = ['defaultTuning', 'accidental', 'fretSpan', 'leftHanded'];
  const globalKeys = ['metronome', 'score.night', 'drum'];
  const independentKeys = ['fx.live', 'circle.state', 'fretboard'];
  const empty = () => ({ version: 1, activeInstrument: 'bass', global: { preferences: {} }, instruments: { bass: { preferences: {} }, guitar: { preferences: {} } } });
  function validatePreferences(source, instrument) {
    const result = {};
    const booleans = ['dynamicColor', 'oledPure', 'compact', 'shortcuts', 'visualFlash', 'leftHanded'];
    const numbers = { scale: [85, 115], a4: [432, 445], tunerTolerance: [1, 50], volume: [0, 1], fretSpan: [12, 24] };
    const strings = { theme: ['studio', 'midnight', 'warm', 'nord', 'tokyo', 'catppuccin', 'ink'], accidental: ['sharp', 'flat'], startView: ['all', 'rhythm', 'theory', 'fx', 'score', 'last'], lastView: ['all', 'rhythm', 'theory', 'fx', 'score'] };
    for (const [name, value] of Object.entries(source)) {
      if (instrument ? !instrumentFields.includes(name) : instrumentFields.includes(name)) continue;
      if (booleans.includes(name)) { if (typeof value !== 'boolean') throw Error(`无效偏好：${name}`); }
      else if (Object.hasOwn(numbers, name)) {
        const [min, max] = numbers[name];
        if (!Number.isFinite(value) || value < min || value > max || (name === 'fretSpan' && ![12, 24].includes(value))) throw Error(`无效偏好：${name}`);
      } else if (Object.hasOwn(strings, name)) { if (!strings[name].includes(value)) throw Error(`无效偏好：${name}`); }
      else if (name === 'defaultTuning') { if (!Object.hasOwn(window.InstrumentProfiles[instrument].tunings, value)) throw Error('无效调弦'); }
      else if (name === 'accent') { if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw Error('无效主题色'); }
      else if (name === 'audioDeviceId') { if (typeof value !== 'string' || value.length > 512) throw Error('无效设备'); }
      else if (name === 'order') { if (!Array.isArray(value) || value.length > 5 || new Set(value).size !== value.length || value.some(id => !['workbench', 'fretboard', 'circle', 'effects', 'score'].includes(id))) throw Error('无效面板顺序'); }
      else if (name === 'modules') { if (!value || Array.isArray(value) || typeof value.circle !== 'boolean' || typeof value.drum !== 'boolean') throw Error('无效模块设置'); }
      else continue;
      result[name] = value;
    }
    return result;
  }
  function validate(value) {
    if (!value || value.version !== 1 || !Object.hasOwn(window.InstrumentProfiles, value.activeInstrument)) throw Error('无效的工作台备份版本或乐器');
    const clean = empty();
    clean.activeInstrument = value.activeInstrument;
    for (const [source, target, keys, instrument] of [
      [value.global, clean.global, globalKeys, null],
      ...['bass', 'guitar'].map(id => [value.instruments?.[id], clean.instruments[id], independentKeys, id])
    ]) {
      if (!source || typeof source !== 'object' || Array.isArray(source) || !source.preferences || typeof source.preferences !== 'object' || Array.isArray(source.preferences)) throw Error('备份缺少偏好或乐器状态');
      target.preferences = validatePreferences(source.preferences, instrument);
      for (const name of keys) {
        if (source[name] === undefined) continue;
        if (typeof source[name] !== 'string') throw Error(`无效的配置项：${name}`);
        JSON.parse(source[name]);
        target[name] = source[name];
      }
    }
    return clean;
  }
  let state = empty();
  try { const raw = localStorage.getItem(key); if (raw) state = validate(JSON.parse(raw)); } catch {}
  const persist = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} };
  const bucket = name => (globalKeys.includes(name) ? state.global : state.instruments[state.activeInstrument]);
  window.StudioStorage = {
    get activeInstrument() { return state.activeInstrument; },
    get(name) { return bucket(name)[name] ?? null; },
    set(name, value) {
      if (![...globalKeys, ...independentKeys].includes(name)) throw Error('未知配置项');
      if (typeof value !== 'string') throw Error(`无效的配置项：${name}`);
      JSON.parse(value);
      bucket(name)[name] = value; persist();
    },
    preferences(defaults) { return { ...defaults, ...state.global.preferences, ...state.instruments[state.activeInstrument].preferences }; },
    savePreferences(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('无效偏好对象');
      state.global.preferences = validatePreferences(value, null);
      state.instruments[state.activeInstrument].preferences = validatePreferences(value, state.activeInstrument);
      persist();
    },
    export() { return JSON.parse(JSON.stringify({ app: 'Electric Instruments Studio', exportedAt: new Date().toISOString(), ...state })); },
    import(value) { const validated = validate(value); state = validated; persist(); },
    switchInstrument(id) {
      if (!Object.hasOwn(window.InstrumentProfiles, id)) throw Error('未知乐器');
      if (id === state.activeInstrument) return;
      window.dispatchEvent(new CustomEvent('instrumentwillchange', { detail: { from: state.activeInstrument, to: id } }));
      window.instrumentChanging = true;
      state.activeInstrument = id; persist();
      try { window.dispatchEvent(new CustomEvent('instrumentchange', { detail: window.InstrumentProfiles[id] })); }
      finally { window.instrumentChanging = false; }
    }
  };
  Object.defineProperty(window, 'InstrumentProfile', { get: () => window.InstrumentProfiles[state.activeInstrument] });
})();
