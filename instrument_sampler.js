(() => {
  const release = 0.035;

  class InstrumentSampleEngine {
    #context;
    #banks = new Map();
    #active = new Set();
    #voices = new WeakMap();

    get context() {
      return this.#context ??= window.createStudioAudioContext();
    }

    bank() {
      const profile = window.InstrumentProfile;
      if (!this.#banks.has(profile.id)) {
        const samples = profile.sampleNotes.map(([midi, name]) => ({ midi, url: `./samples/${profile.id}-electric/${name}.mp3`, buffer: null }));
        const nearestByMidi = Array.from({ length: 128 }, (_, m) =>
          samples.reduce((nearest, candidate) => Math.abs(candidate.midi - m) < Math.abs(nearest.midi - m) ? candidate : nearest)
        );
        const maxStrings = Math.max(...Object.values(profile.tunings).map(t => t.names.length));
        this.#banks.set(profile.id, { samples, nearestByMidi, maxStrings });
      }
      return this.#banks.get(profile.id);
    }

    stopAll() {
      const now = this.#context?.currentTime || 0;
      for (const voice of this.#active) {
        try {
          voice.envelope.cancelAndHoldAtTime(now);
          voice.envelope.linearRampToValueAtTime(0, now + release);
          voice.sources.forEach(source => source.stop(now + release));
        } catch {}
      }
      this.#active.clear();
      this.#voices = new WeakMap();
    }

    preload() {
      const { sampleOffset } = window.InstrumentProfile;
      const bank = this.bank();
      const samples = bank.samples;
      const ctx = this.context;
      return bank.preload ??= Promise.allSettled(samples.map(async sample => {
        const response = await fetch(sample.url);
        if (!response.ok) throw new Error(`Missing sample: ${sample.url}`);
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        if (buffer.duration > sampleOffset) sample.buffer = buffer;
      }));
    }

    async unlock() {
      const ctx = this.context;
      const resumed = ctx.state === 'running' ? undefined : ctx.resume();
      this.preload().catch(() => {});
      await resumed;
    }

    playNote({ stringIndex, fret, midi, frequency, duration = window.InstrumentProfile.duration }, { destination, when, gainScale = 1 } = {}) {
      if (!Number.isFinite(frequency) || frequency <= 15 || !Number.isFinite(midi) || !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(gainScale) || gainScale <= 0 || (when !== undefined && !Number.isFinite(when))) return;
      if (this.#context?.state !== 'running') this.unlock().catch(() => {});
      const context = this.#context;
      if (!context) return;
      const profile = window.InstrumentProfile;
      const { sampleOffset, cutoffByString } = profile;
      const bank = this.bank();
      const start = Math.max(context.currentTime, when ?? context.currentTime);
      const output = destination ?? context.destination;
      let voices = this.#voices.get(output);
      if (!voices) this.#voices.set(output, voices = new Map());

      const sample = bank.nearestByMidi[Math.max(0, Math.min(127, Math.round(midi)))];
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      const gain = context.createGain();
      filter.connect(gain).connect(output);
      const velocity = 0.95 + Math.random() * 0.1;
      let sources;
      let length = duration;

      if (sample.buffer) {
        const source = context.createBufferSource();
        const standardFrequency = 440 * Math.pow(2, (midi - 69) / 12);
        source.buffer = sample.buffer;
        source.playbackRate.value = Math.pow(2, (midi - sample.midi) / 12) * (frequency / standardFrequency);
        length = Math.min(duration, (sample.buffer.duration - sampleOffset) / source.playbackRate.value);
        filter.Q.value = -3;
        filter.frequency.value = (cutoffByString[stringIndex - 1] ?? cutoffByString[0]) / (1 + (Number.isFinite(fret) ? Math.max(0, fret) : 0) * 0.025);
        source.connect(filter);
        sources = [source];
      } else {
        filter.Q.value = profile.fallbackQ;
        filter.frequency.setValueAtTime(Math.min(profile.fallbackCutoff, frequency * profile.fallbackAttack), start);
        filter.frequency.exponentialRampToValueAtTime(Math.max(profile.fallbackFloor, frequency * profile.fallbackDecay), start + length * profile.fallbackTime);
        sources = profile.fallbackMix.map(([type, level]) => {
          const oscillator = context.createOscillator();
          const mix = context.createGain();
          oscillator.type = type;
          oscillator.frequency.value = frequency;
          mix.gain.value = level;
          oscillator.connect(mix).connect(filter);
          return oscillator;
        });
      }

      const end = start + length;
      const attackEnd = start + Math.min(sample.buffer ? 0.004 : 0.008, length / 4);
      const releaseStart = end - Math.min(release, length / 2);
      const envelope = gain.gain;
      const peak = (sample.buffer ? 0.23 : profile.fallbackPeak) * velocity * gainScale;
      envelope.setValueAtTime(0, start);
      envelope.linearRampToValueAtTime(peak, attackEnd);
      if (sample.buffer) envelope.setValueAtTime(peak, releaseStart);
      else envelope.exponentialRampToValueAtTime(0.0008, releaseStart);
      envelope.linearRampToValueAtTime(0, end);

      const physicalString = Number.isInteger(stringIndex) && stringIndex >= 1 && stringIndex <= bank.maxStrings;
      const previous = physicalString ? voices.get(stringIndex) : null;
      if (previous?.end > start) {
        const stopAt = Math.min(previous.end, start + release);
        previous.envelope.cancelAndHoldAtTime(start);
        previous.envelope.linearRampToValueAtTime(0, stopAt);
        previous.sources.forEach(source => source.stop(stopAt));
      }

      const voice = { envelope, start, end, sources };
      this.#active.add(voice);
      if (physicalString) voices.set(stringIndex, voice);
      sources[0].onended = () => {
        this.#active.delete(voice);
        if (voices.get(stringIndex) === voice) voices.delete(stringIndex);
        filter.disconnect();
        gain.disconnect();
      };
      sources.forEach(source => {
        if (sample.buffer) source.start(start, sampleOffset);
        else source.start(start);
        source.stop(end);
      });
    }
  }

  const engine = window.InstrumentSampleEngine = new InstrumentSampleEngine();
  window.addEventListener('instrumentwillchange', () => engine.stopAll());
  window.addEventListener('instrumentchange', () => engine.preload().catch(() => {}));
  document.addEventListener('click', () => engine.unlock().catch(() => {}), { capture: true, once: true });
})();
