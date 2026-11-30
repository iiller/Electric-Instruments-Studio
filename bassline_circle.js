(() => {
  const isGuitar = () => window.InstrumentProfile.id === "guitar";
  // ==========================================
  // 1. Canonical Music Theory & Circle Data
  // ==========================================
  const SHARP_PCS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const DISPLAY_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const DISPLAY_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
  const SHARP_ORDER = ['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯', 'B♯'];
  const FLAT_ORDER = ['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭', 'F♭'];

  // Parent major key diatonic spellings for all 12 circle positions (including F♯ / G♭)
  const MAJOR_SPELLING_TABLE = {
    0: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
    1: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'],
    2: ['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯'],
    3: ['A', 'B', 'C♯', 'D', 'E', 'F♯', 'G♯'],
    4: ['E', 'F♯', 'G♯', 'A', 'B', 'C♯', 'D♯'],
    5: ['B', 'C♯', 'D♯', 'E', 'F♯', 'G♯', 'A♯'],
    '6s': ['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯'],
    '6f': ['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F'],
    7: ['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C'],
    8: ['A♭', 'B♭', 'C', 'D♭', 'E♭', 'F', 'G'],
    9: ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D'],
    10: ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A'],
    11: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E']
  };

  const CIRCLE_POSITIONS = Array.from({ length: 12 }, (_, pos) => {
    const majorPc = (pos * 7) % 12;
    const minorPc = (majorPc + 9) % 12;
    const dimPc = (majorPc + 11) % 12;
    const sharpSig = pos <= 6 ? pos : pos - 12; // 0..6 for 0..6, -5..-1 for 7..11
    return { pos, majorPc, minorPc, dimPc, sharpSig };
  });

  let MODES = window.InstrumentProfile.modes;

  let MODE_BY_ID = Object.fromEntries(MODES.map(m => [m.id, m]));

  const FUNC_META = {
    T: { code: 'T', name: '主功能', short: '稳定归属' },
    S: { code: 'S', name: '下属功能', short: '离调推进' },
    D: { code: 'D', name: '属功能', short: '张力解决' }
  };

  const PROG_PRESETS = {
    rock: {
      id: 'rock',
      label: '摇滚强力',
      major: [{ d: 0 }, { d: 3 }, { d: 4 }, { d: 3 }],
      minor: [{ d: 0 }, { d: 6 }, { d: 5 }, { d: 4, forceDom7: true }],
      dorian: [{ d: 0 }, { d: 6 }, { d: 3 }, { d: 0 }],
      mixolydian: [{ d: 0 }, { d: 6 }, { d: 3 }, { d: 0 }]
    },
    pop: {
      id: 'pop',
      label: '流行经典',
      major: [{ d: 0 }, { d: 4 }, { d: 5 }, { d: 3 }],
      minor: [{ d: 0 }, { d: 5 }, { d: 2 }, { d: 6 }],
      dorian: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 6 }],
      mixolydian: [{ d: 0 }, { d: 6 }, { d: 3 }, { d: 0 }]
    },
    jazz: {
      id: 'jazz',
      label: '爵士 ii-V-I',
      major: [{ d: 1 }, { d: 4 }, { d: 0 }, { d: 5 }],
      minor: [{ d: 1 }, { d: 4, forceDom7: true }, { d: 0 }, { d: 0 }],
      dorian: [{ d: 1 }, { d: 4 }, { d: 0 }, { d: 3 }],
      mixolydian: [{ d: 1 }, { d: 4 }, { d: 0 }, { d: 6 }]
    },
    circle4: {
      id: 'circle4',
      label: '四度循环',
      major: [{ d: 5 }, { d: 1 }, { d: 4 }, { d: 0 }],
      minor: [{ d: 0 }, { d: 3 }, { d: 6 }, { d: 2 }],
      dorian: [{ d: 0 }, { d: 3 }, { d: 6 }, { d: 2 }],
      mixolydian: [{ d: 5 }, { d: 1 }, { d: 4 }, { d: 0 }]
    },
    blues: {
      id: 'blues',
      label: '布鲁斯骨架',
      major: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 4 }],
      minor: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 4 }],
      dorian: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 4 }],
      mixolydian: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 4 }]
    },
    funk: {
      id: 'funk',
      label: '放克律动',
      major: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 1 }],
      minor: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 6 }],
      dorian: [{ d: 0 }, { d: 3 }, { d: 0 }, { d: 3 }],
      mixolydian: [{ d: 0 }, { d: 6 }, { d: 3 }, { d: 0 }]
    },
    motown: {
      id: 'motown',
      label: '摩城经典',
      major: [{ d: 0 }, { d: 5 }, { d: 3 }, { d: 4 }],
      minor: [{ d: 0 }, { d: 6 }, { d: 5 }, { d: 4, forceDom7: true }],
      dorian: [{ d: 0 }, { d: 2 }, { d: 3 }, { d: 6 }],
      mixolydian: [{ d: 0 }, { d: 5 }, { d: 3 }, { d: 6 }]
    }
  };

  function normalizeModeId(rawMode) {
    if (MODE_BY_ID[rawMode]) return rawMode;
    if (rawMode === 'minorPentatonic' || rawMode === 'blues') return 'minor';
    return 'major';
  }

  function pcIndex(noteOrIndex) {
    if (typeof noteOrIndex === 'number') return ((noteOrIndex % 12) + 12) % 12;
    const cleaned = String(noteOrIndex || 'C')
      .trim()
      .replace(/♯/g, '#')
      .replace(/♭/g, 'b');
    const flatAliases = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#', Cb: 'B', Fb: 'E', 'E#': 'F', 'B#': 'C' };
    const idx = SHARP_PCS.indexOf(flatAliases[cleaned] || cleaned);
    return idx >= 0 ? idx : 0;
  }

  function formatPitchClass(pc, accidentalMode = 'sharp') {
    const idx = pcIndex(pc);
    return accidentalMode === 'flat' ? DISPLAY_FLAT[idx] : DISPLAY_SHARP[idx];
  }

  function circlePosOfMajorPc(majorPc) {
    const target = pcIndex(majorPc);
    return CIRCLE_POSITIONS.findIndex(item => item.majorPc === target);
  }

  function getParentSpelling(parentPos, preferFlat6 = false) {
    if (parentPos === 6) {
      return MAJOR_SPELLING_TABLE[preferFlat6 ? '6f' : '6s'];
    }
    return MAJOR_SPELLING_TABLE[parentPos] || MAJOR_SPELLING_TABLE[0];
  }

  function getWheelSlotLabels(pos, preferFlat6 = false) {
    const slot = CIRCLE_POSITIONS[((pos % 12) + 12) % 12];
    const spelling = getParentSpelling(slot.pos, preferFlat6);
    const sigCount = slot.pos === 6 ? (preferFlat6 ? -6 : 6) : slot.sharpSig;
    const majorDisplay = spelling[0];
    const minorDisplay = `${spelling[5]}m`;
    const dimDisplay = `${spelling[6]}°`;
    const sigBadge = sigCount === 0 ? '0' : sigCount > 0 ? `${sigCount}♯` : `${Math.abs(sigCount)}♭`;
    return {
      pos: slot.pos,
      majorPc: slot.majorPc,
      minorPc: slot.minorPc,
      dimPc: slot.dimPc,
      majorDisplay,
      minorDisplay,
      dimDisplay,
      sigCount,
      sigBadge
    };
  }

  function romanNumeral(degreeIdx, semitone, quality) {
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    const diff = semitone - MAJOR_STEPS[degreeIdx];
    let prefix = '';
    if (diff === -1 || diff === 11) prefix = '♭';
    else if (diff === 1 || diff === -11) prefix = '♯';
    const base = numerals[degreeIdx];
    if (quality === 'min' || quality === 'm7') return `${prefix}${base.toLowerCase()}`;
    if (quality === 'dim' || quality === 'm7♭5') return `${prefix}${base.toLowerCase()}°`;
    return `${prefix}${base}`;
  }

  function chordFunctionForMode(modeId, degreeIdx) {
    if (modeId === 'mixolydian') {
      if (degreeIdx === 0 || degreeIdx === 5) return 'T';
      if (degreeIdx === 1 || degreeIdx === 3) return 'S';
      return 'D';
    }
    const mode = MODE_BY_ID[modeId] || MODE_BY_ID.major;
    if (!mode.isMinorFamily) {
      if (degreeIdx === 0 || degreeIdx === 2 || degreeIdx === 5) return 'T';
      if (degreeIdx === 1 || degreeIdx === 3) return 'S';
      return 'D';
    }
    if (degreeIdx === 0 || degreeIdx === 2) return 'T';
    if (degreeIdx === 1 || degreeIdx === 3 || degreeIdx === 5) return 'S';
    return 'D';
  }

  function chordWheelLocation(parentPos, parentDegree) {
    // Maps parent major scale degree 0..6 onto exact (pos, ring) inside the 7-wedge keyhole
    const table = [
      [parentPos, 'major'],
      [(parentPos + 11) % 12, 'minor'],
      [(parentPos + 1) % 12, 'minor'],
      [(parentPos + 11) % 12, 'major'],
      [(parentPos + 1) % 12, 'major'],
      [parentPos, 'minor'],
      [parentPos, 'dim']
    ];
    const [pos, ring] = table[parentDegree];
    return { pos, ring };
  }

  function getDiatonicContext(rootInput, rawModeId = 'major', options = {}) {
    const modeId = normalizeModeId(rawModeId);
    const mode = MODE_BY_ID[modeId];
    const rootPc = pcIndex(rootInput);
    const seventh = options.seventh !== false;
    const accidentalSetting = options.accidental || 'sharp';

    const parentMajorPc = (rootPc - mode.semitoneShift + 12) % 12;
    const parentPos = circlePosOfMajorPc(parentMajorPc);
    const preferFlat6 = parentPos === 6 && Boolean(options.flat6 ?? (accidentalSetting === 'flat'));
    const parentSpelling = getParentSpelling(parentPos, preferFlat6);
    const sigCount = parentPos === 6 ? (preferFlat6 ? -6 : 6) : CIRCLE_POSITIONS[parentPos].sharpSig;
    const accidentals = sigCount > 0
      ? SHARP_ORDER.slice(0, sigCount)
      : sigCount < 0
        ? FLAT_ORDER.slice(0, Math.abs(sigCount))
        : [];

    const chords = [];
    const scaleNotesDisplay = [];
    const scaleNotesPc = [];

    for (let i = 0; i < 7; i++) {
      const parentDeg = (mode.offset + i) % 7;
      const semitone = (MAJOR_STEPS[parentDeg] - MAJOR_STEPS[mode.offset] + 12) % 12;
      const chordPc = (parentMajorPc + MAJOR_STEPS[parentDeg]) % 12;
      const chordSharpPc = SHARP_PCS[chordPc];
      const noteDisplay = parentSpelling[parentDeg];
      scaleNotesDisplay.push(noteDisplay);
      scaleNotesPc.push(chordSharpPc);

      const thirdStep = (parentDeg + 2) % 7;
      const fifthStep = (parentDeg + 4) % 7;
      const seventhStep = (parentDeg + 6) % 7;

      const thirdInt = (MAJOR_STEPS[thirdStep] - MAJOR_STEPS[parentDeg] + 12) % 12;
      const fifthInt = (MAJOR_STEPS[fifthStep] - MAJOR_STEPS[parentDeg] + 12) % 12;
      const seventhInt = (MAJOR_STEPS[seventhStep] - MAJOR_STEPS[parentDeg] + 12) % 12;

      const triadQuality = fifthInt === 6 ? 'dim' : thirdInt === 4 ? 'maj' : 'min';
      const seventhQuality = triadQuality === 'dim'
        ? 'm7♭5'
        : triadQuality === 'maj'
          ? (seventhInt === 11 ? 'maj7' : '7')
          : 'm7';
      const activeQuality = seventh ? seventhQuality : triadQuality;

      const suffix = activeQuality === 'maj'
        ? ''
        : activeQuality === 'min'
          ? 'm'
          : activeQuality === 'dim'
            ? '°'
            : activeQuality;

      const rawToneIndices = seventh
        ? [parentDeg, thirdStep, fifthStep, seventhStep]
        : [parentDeg, thirdStep, fifthStep];
      const toneLabels = [
        'R',
        thirdInt === 4 ? '3' : '♭3',
        fifthInt === 7 ? '5' : '♭5',
        ...(seventh ? [seventhInt === 11 ? '7' : '♭7'] : [])
      ];

      const tonesPc = rawToneIndices.map(deg => SHARP_PCS[(parentMajorPc + MAJOR_STEPS[deg]) % 12]);
      const tonesDisplay = rawToneIndices.map(deg => parentSpelling[deg]);
      const intervalMap = {};
      tonesPc.forEach((pcStr, idx) => {
        intervalMap[pcStr] = toneLabels[idx];
      });

      const wheelLoc = chordWheelLocation(parentPos, parentDeg);
      const func = chordFunctionForMode(modeId, i);

      chords.push({
        degreeIndex: i,
        parentDegree: parentDeg,
        semitone,
        rootPc: chordPc,
        rootSharp: chordSharpPc,
        rootDisplay: noteDisplay,
        triadQuality,
        seventhQuality,
        quality: activeQuality,
        symbol: `${noteDisplay}${suffix}`,
        roman: romanNumeral(i, semitone, activeQuality),
        func,
        funcLabel: FUNC_META[func].name,
        thirdInterval: thirdInt,
        fifthInterval: fifthInt,
        seventhInterval: seventhInt,
        tonesPc,
        tonesDisplay,
        toneLabels,
        intervalMap,
        wheelPos: wheelLoc.pos,
        wheelRing: wheelLoc.ring
      });
    }

    const leftSlot = getWheelSlotLabels((parentPos + 11) % 12, preferFlat6);
    const rightSlot = getWheelSlotLabels((parentPos + 1) % 12, preferFlat6);
    const parentSlot = getWheelSlotLabels(parentPos, preferFlat6);

    return {
      rootPc,
      rootSharp: SHARP_PCS[rootPc],
      rootDisplay: scaleNotesDisplay[0],
      modeId,
      mode,
      seventh,
      preferFlat6,
      parentPos,
      parentMajorPc,
      parentMajorSharp: SHARP_PCS[parentMajorPc],
      parentMajorDisplay: parentSlot.majorDisplay,
      relativeMinorSharp: SHARP_PCS[parentSlot.minorPc],
      relativeMinorDisplay: parentSlot.minorDisplay,
      sigCount,
      sigBadge: sigCount === 0 ? '无升降号' : sigCount > 0 ? `${sigCount} 个升号` : `${Math.abs(sigCount)} 个降号`,
      accidentals,
      leftSlot,
      rightSlot,
      scaleNotesDisplay,
      scaleNotesPc,
      chords
    };
  }

  function resolveProgressionBar(ctx, spec) {
    const base = ctx.chords[spec.d] || ctx.chords[0];
    if (!spec.forceDom7 || base.quality === '7') {
      return { ...base, borrowed: false };
    }
    const rPc = base.rootPc;
    const intervals = [0, 4, 7, 10];
    const toneLabels = ['R', '3', '5', '♭7'];
    const tonesPc = intervals.map(step => SHARP_PCS[(rPc + step) % 12]);
    const tonesDisplay = tonesPc.map(pc => formatPitchClass(pc, ctx.sigCount < 0 ? 'flat' : 'sharp'));
    const intervalMap = {};
    tonesPc.forEach((pcStr, idx) => { intervalMap[pcStr] = toneLabels[idx]; });
    return {
      ...base,
      quality: ctx.seventh ? '7' : 'maj',
      symbol: `${base.rootDisplay}${ctx.seventh ? '7' : ''}`,
      roman: `${base.roman.toUpperCase()}7*`,
      func: 'D',
      funcLabel: '属功能（和声借用）',
      thirdInterval: 4,
      fifthInterval: 7,
      seventhInterval: 10,
      tonesPc,
      tonesDisplay,
      toneLabels,
      intervalMap,
      borrowed: true,
      wheelPos: (ctx.parentPos + 1) % 12,
      wheelRing: 'major'
    };
  }

  function chooseBassRootMidi(pc, prevMidi, tuningMidis) {
    const minBass = Math.min(...tuningMidis); // 28 on EADG, 23 on BEADG
    const lowFloor = Math.max(26, minBass);
    const highCeil = 44;
    const candidates = [];
    for (let oct = 1; oct <= 3; oct++) {
      const m = pc + (oct + 1) * 12;
      if (m >= lowFloor && m <= highCeil) candidates.push(m);
    }
    if (!candidates.length) candidates.push(pc + 36);
    const anchor = Number.isFinite(prevMidi) ? prevMidi : 33;
    return candidates.reduce((best, cand) =>
      Math.abs(cand - anchor) < Math.abs(best - anchor) ? cand : best
    );
  }

  function midiToDisplayName(midi, preferFlat = false) {
    const pc = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    return `${formatPitchClass(pc, preferFlat ? 'flat' : 'sharp')}${octave}`;
  }

  function generateBasslineBars(ctx, barSpecs, style = 'walking', tuningInput) {
    const tuning = tuningInput || { names: ['G', 'D', 'A', 'E', 'B'], midis: [43, 38, 33, 28, 23] };
    const tuningMidis = tuning.midis || [43, 38, 33, 28];
    const minPlayable = Math.min(...tuningMidis);
    const preferFlat = ctx.sigCount < 0 || ctx.preferFlat6;

    const resolvedBars = barSpecs.map(spec => resolveProgressionBar(ctx, spec));
    if (!resolvedBars.length) return [];

    let prevRootMidi = null;
    const rootMidis = resolvedBars.map(bar => {
      const m = chooseBassRootMidi(bar.rootPc, prevRootMidi, tuningMidis);
      prevRootMidi = m;
      return m;
    });

    return resolvedBars.map((chord, barIdx) => {
      const rootMidi = rootMidis[barIdx];
      const nextRootMidi = rootMidis[(barIdx + 1) % resolvedBars.length];
      const thirdMidi = rootMidi + chord.thirdInterval;
      const fifthMidi = rootMidi + chord.fifthInterval;
      const seventhMidi = rootMidi + chord.seventhInterval;
      const octaveMidi = rootMidi + 12 <= 55 ? rootMidi + 12 : fifthMidi;

      let rawBeats;
      if (style === 'root') {
        rawBeats = [
          { midi: rootMidi, role: 'R' },
          { midi: rootMidi, role: 'R' },
          { midi: rootMidi, role: 'R' },
          { midi: rootMidi, role: 'R' }
        ];
      } else if (style === 'root5') {
        rawBeats = [
          { midi: rootMidi, role: 'R' },
          { midi: fifthMidi, role: chord.fifthInterval === 6 ? '♭5' : '5' },
          { midi: octaveMidi, role: octaveMidi === rootMidi + 12 ? '8' : '5' },
          { midi: fifthMidi, role: chord.fifthInterval === 6 ? '♭5' : '5' }
        ];
      } else if (style === 'arpeggio') {
        const lastMidi = ctx.seventh ? seventhMidi : octaveMidi;
        const lastRole = ctx.seventh ? (chord.seventhInterval === 11 ? '7' : '♭7') : '8';
        rawBeats = [
          { midi: rootMidi, role: 'R' },
          { midi: thirdMidi, role: chord.thirdInterval === 4 ? '3' : '♭3' },
          { midi: fifthMidi, role: chord.fifthInterval === 6 ? '♭5' : '5' },
          { midi: lastMidi, role: lastRole }
        ];
      } else {
        // Walking Bass: 1 = Root, 2 = 3rd, 3 = 5th, 4 = Chromatic Half-Step Approach to next Root
        const below = nextRootMidi - 1;
        const above = nextRootMidi + 1;
        const candidates = [below, above].filter(m => m >= minPlayable && m !== fifthMidi);
        let approachMidi = candidates[0] ?? below;
        if (candidates.length === 2) {
          approachMidi = Math.abs(candidates[0] - fifthMidi) <= Math.abs(candidates[1] - fifthMidi)
            ? candidates[0]
            : candidates[1];
        } else if (!candidates.length) {
          approachMidi = above >= minPlayable ? above : nextRootMidi + 1;
        }
        const dir = approachMidi < nextRootMidi ? 'up' : 'down';
        rawBeats = [
          { midi: rootMidi, role: 'R' },
          { midi: thirdMidi, role: chord.thirdInterval === 4 ? '3' : '♭3' },
          { midi: fifthMidi, role: chord.fifthInterval === 6 ? '♭5' : '5' },
          {
            midi: approachMidi,
            role: dir === 'up' ? '↗半音' : '↘半音',
            isApproach: true,
            approachDir: dir
          }
        ];
      }

      const beats = rawBeats.map((b, beatIdx) => ({
        ...b,
        beatIndex: beatIdx,
        noteName: midiToDisplayName(b.midi, preferFlat),
        shortName: formatPitchClass(((b.midi % 12) + 12) % 12, preferFlat ? 'flat' : 'sharp')
      }));

      return { barIndex: barIdx, chord, beats };
    });
  }

  function findFretPosition(midi, tuningMidis, anchorFret = 4) {
    let best = null;
    for (let s = 0; s < tuningMidis.length; s++) {
      const fret = midi - tuningMidis[s];
      if (fret < 0 || fret > 15) continue;
      // Prefer comfortable lower-mid neck (frets 1..9) and minimal hand travel
      const shiftPenalty = Math.abs(fret - anchorFret);
      const openPenalty = fret === 0 ? 0.65 : 0;
      const highPenalty = fret > 9 ? (fret - 9) * 1.4 : 0;
      const stringPenalty = s === 0 && fret < 5 ? 0.2 : 0;
      const score = shiftPenalty + openPenalty + highPenalty + stringPenalty;
      if (!best || score < best.score) {
        best = { stringIndex: s + 1, fret, score };
      }
    }
    if (best) return { stringIndex: best.stringIndex, fret: best.fret };
    const lastIdx = tuningMidis.length - 1;
    const clamped = Math.max(0, Math.min(24, midi - tuningMidis[lastIdx]));
    return { stringIndex: tuningMidis.length, fret: clamped };
  }

  function mapNotesToBassTab(bars, tuningInput) {
    const tuning = tuningInput || { names: ['G', 'D', 'A', 'E', 'B'], midis: [43, 38, 33, 28, 23] };
    const names = tuning.names || ['G', 'D', 'A', 'E'];
    const midis = tuning.midis || [43, 38, 33, 28];

    let anchorFret = 4;
    const positionedBars = bars.map(bar => ({
      ...bar,
      beats: bar.beats.map(beat => {
        const pos = findFretPosition(beat.midi, midis, anchorFret);
        if (pos.fret > 0) anchorFret = anchorFret * 0.6 + pos.fret * 0.4;
        return { ...beat, stringIndex: pos.stringIndex, fret: pos.fret };
      })
    }));

    const headerSegments = positionedBars.map(bar => ` ${bar.chord.symbol.padEnd(11, ' ')}`);
    const header = `   |${headerSegments.join('|')}|`;

    const lines = names.map((strName, strIdx) => {
      const barCells = positionedBars.map(bar =>
        bar.beats.map(beat => {
          if (beat.stringIndex !== strIdx + 1) return '---';
          const fStr = String(beat.fret);
          return fStr.length === 1 ? `-${fStr}-` : `${fStr}-`;
        }).join('')
      );
      return `${strName.padEnd(2, ' ')} |${barCells.join('|')}|`;
    });

    return {
      bars: positionedBars,
      text: `${header}\n${lines.join('\n')}`
    };
  }

  const OPEN_GUITAR_CHORDS = {
    '0:maj': [null, 3, 2, 0, 1, 0], '0:maj7': [null, 3, 2, 0, 0, 0],
    '2:maj': [null, null, 0, 2, 3, 2], '2:7': [null, null, 0, 2, 1, 2],
    '2:min': [null, null, 0, 2, 3, 1], '2:m7': [null, null, 0, 2, 1, 1],
    '4:maj': [0, 2, 2, 1, 0, 0], '4:7': [0, 2, 0, 1, 0, 0],
    '4:min': [0, 2, 2, 0, 0, 0], '4:m7': [0, 2, 0, 0, 0, 0],
    '5:maj7': [null, null, 3, 2, 1, 0],
    '7:maj': [3, 2, 0, 0, 0, 3], '7:7': [3, 2, 0, 0, 0, 1],
    '9:maj': [null, 0, 2, 2, 2, 0], '9:7': [null, 0, 2, 0, 2, 0],
    '9:min': [null, 0, 2, 2, 1, 0], '9:m7': [null, 0, 2, 0, 1, 0],
    '11:7': [null, 2, 1, 2, 0, 2]
  };

  // Playable 6-string guitar chord voicing generator (supports EADGBE / DADGBE / Eb / D Standard)
  function buildGuitarChordVoicing(chord, style = 'strum', tuningInput) {
    const tuning = tuningInput || { names: ['e', 'B', 'G', 'D', 'A', 'E'], midis: [64, 59, 55, 50, 45, 40] };
    const midis = tuning.midis || [64, 59, 55, 50, 45, 40]; // idx 0 = high e (str 1), idx 5 = low E (str 6)

    const standard = [64, 59, 55, 50, 45, 40].every((midi, i) => midis[i] === midi);
    const fromFrets = frets => {
      const notes = frets.flatMap((fret, i) => {
        if (fret === null) return [];
        const stringIndex = 6 - i;
        const midi = midis[stringIndex - 1] + fret;
        return [{ stringIndex, fret, midi, role: chord.intervalMap[SHARP_PCS[midi % 12]] || 'R' }];
      });
      return { bassString: notes[0].stringIndex, bassFret: notes[0].fret, notes };
    };
    if (standard && (style === 'strum' || style === 'arpeggio')) {
      const frets = OPEN_GUITAR_CHORDS[`${chord.rootPc}:${chord.quality}`];
      if (frets) return fromFrets(frets);
    }
    if (standard && chord.quality === 'm7♭5' && style !== 'power') {
      // Movable jazz grips: 6th-string R-x-b7-b3-b5-x; 5th-string x-R-b5-b7-b3-x.
      const r6 = (chord.rootPc - 4 + 12) % 12 || 12;
      const r5 = (chord.rootPc - 9 + 12) % 12;
      return fromFrets(r6 <= r5
        ? [r6, null, r6, r6, r6 - 1, null]
        : [null, r5, r5 + 1, r5, r5 + 1, null]);
    }

    // Pick lowest comfortable root on string 6 (idx 5) or string 5 (idx 4)
    const root6 = ((chord.rootPc - (midis[5] % 12)) + 12) % 12;
    const root5 = ((chord.rootPc - (midis[4] % 12)) + 12) % 12;
    const useStr5 = root5 <= 7 && (root6 > 5 || root5 < root6);
    const bassIdx = useStr5 ? 4 : 5;
    const bassFret = useStr5 ? root5 : root6;
    const bassMidi = midis[bassIdx] + bassFret;

    const findStringFret = (strIdx, targetPc, minFret, maxFret) => {
      const openPc = midis[strIdx] % 12;
      let f = ((targetPc - openPc) + 12) % 12;
      if (f < minFret) f += 12;
      if (f > maxFret && f - 12 >= 0) f -= 12;
      if (f < 0 || f > 15) return null;
      return f;
    };

    const fifthPc = (chord.rootPc + chord.fifthInterval) % 12;
    const thirdPc = (chord.rootPc + chord.thirdInterval) % 12;
    const seventhPc = (chord.rootPc + chord.seventhInterval) % 12;
    const hasSeventh = chord.tonesPc.length > 3;

    const winMin = Math.max(0, bassFret - 1);
    const winMax = Math.min(15, bassFret + 3);
    const notes = [{ stringIndex: bassIdx + 1, fret: bassFret, midi: bassMidi, role: 'R' }];

    if (style === 'power') {
      const f5 = findStringFret(bassIdx - 1, fifthPc, winMin, winMax);
      if (f5 !== null) notes.push({ stringIndex: bassIdx, fret: f5, midi: midis[bassIdx - 1] + f5, role: chord.fifthInterval === 6 ? '♭5' : '5' });
      const f8 = findStringFret(bassIdx - 2, chord.rootPc, winMin, winMax);
      if (f8 !== null) notes.push({ stringIndex: bassIdx - 1, fret: f8, midi: midis[bassIdx - 2] + f8, role: '8' });
    } else if (style === 'shell') {
      // Classic 3-note guitar shell voicing: Bass Root + 7th/6th + 3rd on middle strings
      const sA = bassIdx === 5 ? 3 : 3;
      const sB = bassIdx === 5 ? 2 : 2;
      const pcA = hasSeventh ? seventhPc : fifthPc;
      const roleA = hasSeventh ? (chord.seventhInterval === 11 ? '7' : '♭7') : (chord.fifthInterval === 6 ? '♭5' : '5');
      const fA = findStringFret(sA, pcA, winMin, winMax);
      const fB = findStringFret(sB, thirdPc, winMin, winMax);
      if (fA !== null) notes.push({ stringIndex: sA + 1, fret: fA, midi: midis[sA] + fA, role: roleA });
      if (fB !== null) notes.push({ stringIndex: sB + 1, fret: fB, midi: midis[sB] + fB, role: chord.thirdInterval === 4 ? '3' : '♭3' });
    } else {
      // Full playable guitar voicing (4-5 strings) for Strum & Arpeggio
      const targets = bassIdx === 5
        ? [
            [4, fifthPc, chord.fifthInterval === 6 ? '♭5' : '5'],
            [3, hasSeventh ? seventhPc : chord.rootPc, hasSeventh ? (chord.seventhInterval === 11 ? '7' : '♭7') : '8'],
            [2, thirdPc, chord.thirdInterval === 4 ? '3' : '♭3'],
            [1, fifthPc, chord.fifthInterval === 6 ? '♭5' : '5']
          ]
        : [
            [3, fifthPc, chord.fifthInterval === 6 ? '♭5' : '5'],
            [2, hasSeventh ? seventhPc : chord.rootPc, hasSeventh ? (chord.seventhInterval === 11 ? '7' : '♭7') : '8'],
            [1, thirdPc, chord.thirdInterval === 4 ? '3' : '♭3'],
            [0, fifthPc, chord.fifthInterval === 6 ? '♭5' : '5']
          ];
      targets.forEach(([sIdx, pc, role]) => {
        const f = findStringFret(sIdx, pc, winMin, winMax + 1);
        if (f !== null) notes.push({ stringIndex: sIdx + 1, fret: f, midi: midis[sIdx] + f, role });
      });
    }

    // Sort low-to-high string order (str 6 -> str 1) for natural down-strum
    notes.sort((a, b) => b.stringIndex - a.stringIndex);
    return {
      bassString: bassIdx + 1,
      bassFret,
      notes
    };
  }

  function generateGuitarBars(ctx, barSpecs, style = 'strum', tuningInput) {
    const tuning = tuningInput || { names: ['e', 'B', 'G', 'D', 'A', 'E'], midis: [64, 59, 55, 50, 45, 40] };
    const preferFlat = ctx.sigCount < 0 || ctx.preferFlat6;

    return barSpecs.map((spec, barIdx) => {
      const chord = resolveProgressionBar(ctx, spec);
      const voicing = buildGuitarChordVoicing(chord, style, tuning);
      const vNotes = voicing.notes;

      let beats;
      if (style === 'arpeggio') {
        // 4-beat picked arpeggio cycling voicing strings low -> high
        beats = Array.from({ length: 4 }, (_, beatIdx) => {
          const picked = vNotes[beatIdx % vNotes.length];
          return {
            beatIndex: beatIdx,
            notes: [picked],
            label: formatPitchClass(picked.midi % 12, preferFlat ? 'flat' : 'sharp'),
            role: picked.role
          };
        });
      } else if (style === 'power') {
        beats = [0, 1, 2, 3].map(beatIdx => ({
          beatIndex: beatIdx,
          notes: beatIdx % 2 === 0 ? vNotes : vNotes.slice(0, Math.min(2, vNotes.length)),
          label: beatIdx % 2 === 0 ? `${chord.rootDisplay}5` : '闷音',
          role: beatIdx % 2 === 0 ? '强拍' : '推进',
          muted: beatIdx % 2 === 1
        }));
      } else if (style === 'shell') {
        beats = [0, 1, 2, 3].map(beatIdx => ({
          beatIndex: beatIdx,
          notes: vNotes,
          label: beatIdx === 0 || beatIdx === 2 ? chord.symbol : '切分',
          role: beatIdx === 0 ? '落拍' : beatIdx === 2 ? '反拍' : '轻扫'
        }));
      } else {
        // Strum pattern: Beat 1 full down, Beat 2 upper light, Beat 3 full down, Beat 4 crisp accent
        const upper = vNotes.slice(Math.max(0, vNotes.length - 3));
        beats = [
          { beatIndex: 0, notes: vNotes, label: '↓ 全扫', role: '重拍' },
          { beatIndex: 1, notes: upper, label: '↓ 高弦', role: '律动' },
          { beatIndex: 2, notes: vNotes, label: '↓ 全扫', role: '次强' },
          { beatIndex: 3, notes: upper, label: '↑ 回扫', role: '过渡', upstroke: true }
        ];
      }

      return { barIndex: barIdx, chord, voicing, beats };
    });
  }

  function mapGuitarBarsToTab(bars, style = 'strum', tuningInput) {
    const tuning = tuningInput || { names: ['e', 'B', 'G', 'D', 'A', 'E'], midis: [64, 59, 55, 50, 45, 40] };
    const names = tuning.names || ['e', 'B', 'G', 'D', 'A', 'E'];

    const headerSegments = bars.map(bar => ` ${bar.chord.symbol.padEnd(11, ' ')}`);
    const header = `   |${headerSegments.join('|')}|`;

    const lines = names.map((strName, strIdx) => {
      const strNum = strIdx + 1;
      const barCells = bars.map(bar => {
        if (style === 'arpeggio') {
          return bar.beats.map(beat => {
            const hit = beat.notes.find(n => n.stringIndex === strNum);
            if (!hit) return '---';
            const fStr = String(hit.fret);
            return fStr.length === 1 ? `-${fStr}-` : `${fStr}-`;
          }).join('');
        }
        // Chordal styles: show chord voicing stacked on beats 1 and 3
        const hit = bar.voicing.notes.find(n => n.stringIndex === strNum);
        const cell = !hit ? '---' : (String(hit.fret).length === 1 ? `-${hit.fret}-` : `${hit.fret}-`);
        return `${cell}---${cell}---`;
      });
      return `${strName.padEnd(2, ' ')} |${barCells.join('|')}|`;
    });

    return {
      bars,
      text: `${header}\n${lines.join('\n')}`
    };
  }

  function getAudioContext() {
    if (window.InstrumentSampleEngine) {
      window.InstrumentSampleEngine.unlock().catch(() => {});
      return window.InstrumentSampleEngine.context;
    }
    if (typeof window.getGuitarAudioContext === 'function') {
      return window.getGuitarAudioContext();
    }
    return null;
  }

  function playGuitarNotes(notes, { duration = 0.85, when, strumGap = 0.022, upstroke = false, gainScale = 1 } = {}) {
    if ((!window.InstrumentSampleEngine && typeof window.playGuitarPluck !== 'function') || !notes?.length) return;
    const ordered = upstroke ? [...notes].reverse() : notes;
    const perVoiceScale = Math.min(1, (1.15 / Math.sqrt(ordered.length)) * gainScale);
    const ctxAudio = getAudioContext();
    const baseTime = when ?? ctxAudio?.currentTime;
    const play = (n, when) => {
      if (window.InstrumentSampleEngine) window.InstrumentSampleEngine.playNote({ ...n, frequency: a4Freq(n.midi), duration }, { when, gainScale: perVoiceScale });
      else window.playGuitarPluck(a4Freq(n.midi), duration, when, perVoiceScale);
    };
    ordered.forEach((n, idx) => {
      if (baseTime !== undefined) {
        play(n, baseTime + idx * strumGap);
      } else {
        const t = setTimeout(() => play(n, undefined), idx * strumGap * 1000);
        state.activeTimers.add(t);
      }
    });
  }

  function auditionChord(chord, mode = 'strum') {
    const voicing = buildGuitarChordVoicing(chord, mode === 'arpeggio' ? 'strum' : mode, getTuning());
    if (mode === 'arpeggio') {
      playGuitarNotes(voicing.notes, { duration: 0.72, strumGap: 0.14, gainScale: 0.95 });
    } else {
      playGuitarNotes(voicing.notes, { duration: 1.15, strumGap: 0.024, gainScale: 0.9 });
    }
  }

  function renderTrebleClefStaff(ctx) {
    staffSvg.replaceChildren();
    // 5 staff lines: F5(16), D5(24), B4(32), G4(40), E4(48)
    [16, 24, 32, 40, 48].forEach(y => {
      staffSvg.append(svgEl('line', { x1: 8, y1: y, x2: 204, y2: y, class: 'cof-staff-line' }));
    });
    // Crisp vector Treble (G) Clef centered on G4 line (y=40)
    const clefStem = svgEl('path', {
      d: 'M 28 57 C 24 57, 22 54, 24 52 C 26 50, 29 52, 28 55 L 28 11 C 28 7, 34 7, 34 13 C 34 20, 21 27, 20 36 C 19 45, 28 49, 34 45 C 39 41, 38 33, 31 33 C 25 33, 24 39, 28 42',
      class: 'cof-clef-stroke'
    });
    staffSvg.append(clefStem);

    // Classical Treble Clef sharp/flat vertical coordinates
    const sharpYs = [16, 28, 12, 24, 36, 20, 32];
    const flatYs = [32, 20, 36, 24, 40, 28, 44];
    const count = Math.abs(ctx.sigCount);
    const isSharp = ctx.sigCount > 0;
    const ys = isSharp ? sharpYs : flatYs;

    for (let i = 0; i < count; i++) {
      const x = 56 + i * 16;
      const y = ys[i];
      staffSvg.append(svgEl('text', {
        x,
        y: y + 5,
        class: `cof-staff-acc ${isSharp ? 'sharp' : 'flat'}`,
        'text-anchor': 'middle'
      }, isSharp ? '♯' : '♭'));
    }

    if (ctx.sigCount === 0) {
      staffSvg.append(svgEl('text', { x: 122, y: 36, class: 'cof-staff-empty', 'text-anchor': 'middle' }, '无升降号 · C / Am'));
      sigTextNode.innerHTML = `<strong>调号：0 升降号</strong><small>母大调 ${ctx.parentMajorDisplay} · 全自然音</small>`;
    } else {
      const sym = isSharp ? '♯' : '♭';
      sigTextNode.innerHTML = `<strong>调号：${count}${sym}（${ctx.accidentals.join(' ')}）</strong><small>同调号母大调 ${ctx.parentMajorDisplay} / ${ctx.relativeMinorDisplay}</small>`;
    }
  }

  // Export testable pure engine
  window.GuitarCircleEngine = window.BasslineCircleEngine = {
    buildGuitarChordVoicing, generateGuitarBars, mapGuitarBarsToTab,
    SHARP_PCS,
    CIRCLE_POSITIONS,
    MODES,
    PROG_PRESETS,
    normalizeModeId,
    pcIndex,
    formatPitchClass,
    getWheelSlotLabels,
    getDiatonicContext,
    resolveProgressionBar,
    generateBasslineBars,
    findFretPosition,
    mapNotesToBassTab
  };

  // ==========================================
  // 2. Mount Interactive Circle Workbench UI
  // ==========================================
  const main = document.querySelector('main');
  if (!main) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CX = 230;
  const CY = 230;
  const R_DIM_IN = 64;
  const R_DIM_OUT = 94;
  const R_MIN_IN = 98;
  const R_MIN_OUT = 144;
  const R_MAJ_IN = 148;
  const R_MAJ_OUT = 200;
  const R_RIM_MID = 214;

  function svgEl(tag, attrs = {}, text = '') {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
    if (text) el.textContent = text;
    return el;
  }

  function polar(cx, cy, r, deg) {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function wedgePath(cx, cy, rIn, rOut, aStart, aEnd) {
    const p1 = polar(cx, cy, rOut, aStart);
    const p2 = polar(cx, cy, rOut, aEnd);
    const p3 = polar(cx, cy, rIn, aEnd);
    const p4 = polar(cx, cy, rIn, aStart);
    const large = aEnd - aStart <= 180 ? '0' : '1';
    return [
      `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
      `A ${rOut} ${rOut} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
      `A ${rIn} ${rIn} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
      'Z'
    ].join(' ');
  }

  function keyholePath(cx, cy, parentPos) {
    const mid = parentPos * 30;
    const aL = mid - 44.5;
    const aCL = mid - 15;
    const aCR = mid + 15;
    const aR = mid + 44.5;
    const rOut = R_MAJ_OUT + 2;
    const rMidIn = R_MIN_IN - 2;
    const rDimIn = R_DIM_IN - 2;

    const p1 = polar(cx, cy, rOut, aL);
    const p2 = polar(cx, cy, rOut, aR);
    const p3 = polar(cx, cy, rMidIn, aR);
    const p4 = polar(cx, cy, rMidIn, aCR);
    const p5 = polar(cx, cy, rDimIn, aCR);
    const p6 = polar(cx, cy, rDimIn, aCL);
    const p7 = polar(cx, cy, rMidIn, aCL);
    const p8 = polar(cx, cy, rMidIn, aL);

    return [
      `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
      `A ${rOut} ${rOut} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
      `A ${rMidIn} ${rMidIn} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
      `L ${p5.x.toFixed(2)} ${p5.y.toFixed(2)}`,
      `A ${rDimIn} ${rDimIn} 0 0 0 ${p6.x.toFixed(2)} ${p6.y.toFixed(2)}`,
      `L ${p7.x.toFixed(2)} ${p7.y.toFixed(2)}`,
      `A ${rMidIn} ${rMidIn} 0 0 0 ${p8.x.toFixed(2)} ${p8.y.toFixed(2)}`,
      'Z'
    ].join(' ');
  }

  const panel = document.createElement('section');
  panel.className = 'circle-fifths';
  panel.dataset.workspace = 'theory';
  panel.innerHTML = `
    <div class="circle-head">
      <div>
        <span class="circle-kicker">HARMONY &amp; BASS CHORD WHEEL</span>
        <h2>五度圈与贝斯和声工作台</h2>
        <p class="card-subtitle">外环大调 · 中环小调 · 内环减七。支持七大教会调式、低音谱号调号、和声功能映射与 Walking Bass 走线生成。</p>
      </div>
      <div class="cof-toolbar">
        <div class="cof-seg" role="group" aria-label="和弦叠置类型">
          <button type="button" data-seventh="0" aria-pressed="false">三和弦</button>
          <button type="button" data-seventh="1" aria-pressed="true">七和弦</button>
        </div>
        <button type="button" id="cofFlat6Btn" hidden aria-pressed="false" title="在 6♯ (F♯) 与 6♭ (G♭) 等音调之间切换">F♯ / G♭</button>
        <button type="button" id="cofAuditionBtn" aria-pressed="true" title="点击调性或和弦时自动播放贝斯音色">🔊 点击试听</button>
      </div>
    </div>

    <div class="cof-grid">
      <!-- Left: 3-Ring SVG Wheel + Bass Clef Key Signature + Function Filter -->
      <div class="cof-wheel-col">
        <div class="cof-wheel-controls">
          <button type="button" id="cofStepCCW" title="逆时针旋转一格（纯四度 / 下属方向）">← 纯四度 IV</button>
          <button type="button" id="cofRotateMode" aria-pressed="false" title="切换 C 固定在顶部或当前主调自动旋转置顶">🧭 C 置顶</button>
          <button type="button" id="cofStepCW" title="顺时针旋转一格（纯五度 / 属方向）">纯五度 V →</button>
        </div>

        <div class="circle-stage" aria-label="互动三环五度圈">
          <svg id="cofSvg" class="cof-svg" viewBox="0 0 460 460" role="img" aria-label="三环五度圈"></svg>
          <button type="button" id="circleCore" class="circle-core" title="点击切换到关系大小调 / 母大调"></button>
        </div>

        <div class="cof-meta-strip">
          <div class="cof-staff-card">
            <svg id="cofStaffSvg" class="cof-staff-svg" viewBox="0 0 212 68" aria-label="低音谱号调号五线谱"></svg>
            <div id="cofSigText" class="cof-sig-text"></div>
          </div>

          <div class="cof-func-bar" role="group" aria-label="按和声功能筛选高亮">
            <button type="button" class="cof-func-pill active" data-func="ALL" aria-pressed="true">全部功能</button>
            <button type="button" class="cof-func-pill" data-func="T" aria-pressed="false"><i class="dot-t"></i>T 主功能</button>
            <button type="button" class="cof-func-pill" data-func="S" aria-pressed="false"><i class="dot-s"></i>S 下属</button>
            <button type="button" class="cof-func-pill" data-func="D" aria-pressed="false"><i class="dot-d"></i>D 属功能</button>
          </div>
        </div>
      </div>

      <!-- Right: Modes + Harmony Insight + 7 Diatonic Chords + Bassline Progression Lab -->
      <div class="cof-studio-col">
        <div class="cof-modes" id="cofModes" role="group" aria-label="教会调式切换"></div>

        <div id="circleHint" class="circle-hint"></div>

        <div class="circle-chord-section">
          <div class="cof-section-row">
            <small class="circle-chord-label">顺阶和弦导航（点击映射指板并试听 · 右侧「+」加入下方走线）</small>
            <button type="button" id="cofClearChord" class="cof-mini-btn" hidden>清除指板和弦</button>
          </div>
          <div id="circleChords" class="circle-chords" role="group" aria-label="当前调顺阶和弦"></div>
          <div id="cofActiveChord" class="cof-active-chord" hidden></div>
        </div>

        <div class="cof-prog-lab">
          <div class="cof-prog-head">
            <div>
              <strong>Bassline 进行与 Walking Bass 实验室</strong>
              <small>点选经典和弦套路或从上方「+」自由拼接（最多 8 小节），自动生成四分低音走线与实时 TAB</small>
            </div>
            <div class="cof-prog-presets" id="cofPresets" role="group" aria-label="和弦进行套路预设"></div>
          </div>

          <div class="cof-prog-transport">
            <button type="button" id="cofProgPlay" class="cof-play-btn" aria-pressed="false">▶ 播放走线</button>
            <div class="cof-style-group" id="cofStyleGroup" role="group" aria-label="贝斯走线律动风格">
              <button type="button" data-style="root" aria-pressed="false">根音稳拍</button>
              <button type="button" data-style="root5" aria-pressed="false">根音+五度</button>
              <button type="button" data-style="arpeggio" aria-pressed="false">和弦琶音</button>
              <button type="button" data-style="walking" aria-pressed="true">Walking 趋近</button>
            </div>
            <label class="cof-pad-toggle" title="播放低音走线时叠加柔和的电钢琴和弦铺底">
              <input type="checkbox" id="cofPadToggle" checked> 和声伴奏
            </label>
            <button type="button" id="cofBpmBadge" class="cof-bpm-chip" title="点击快速切换常用速度（75/90/105/120/135 BPM，自动同步节拍器）"></button>
            <button type="button" id="cofProgReset" class="cof-mini-btn">重置</button>
            <button type="button" id="cofProgClear" class="cof-mini-btn">清空</button>
          </div>

          <div id="cofProgBars" class="cof-prog-bars" role="group" aria-label="和弦进行小节列表"></div>

          <div class="cof-tab-box">
            <div class="cof-tab-head">
              <span id="cofTabTitle">实时贝斯 TAB</span>
              <span id="cofTabHint">Beat 4 橙标 = 半音趋近音（Chromatic Approach）</span>
            </div>
            <pre id="cofTabPre" class="cof-tab-pre" aria-live="polite"></pre>
          </div>
        </div>

        <details class="cof-guide">
          <summary>贝斯手实战：为什么五度圈直接对应贝斯指板与 Walking Bass？</summary>
          <p><strong>1. 琴弦即五度圈：</strong>标准五弦贝斯从高到低 <b>G → D → A → E → B</b> 正是五度圈顺时针连续五格；反过来从低音弦向高音弦 <b>B → E → A → D → G</b> 则是逆时针纯四度进行——流行与爵士最核心的 <b>iii–vi–ii–V–I</b> 套路在指板上只需垂直跨弦即可走完。</p>
          <p><strong>2. T / S / D 功能推进：</strong><span class="tag-t">T 主功能</span>稳住调性归属，<span class="tag-s">S 下属功能</span>制造离开家门的推进感，<span class="tag-d">D 属功能</span>通过三全音张力强烈指向主和弦。在 <b>Walking 趋近</b>模式下，每小节第 4 拍会自动生成下一小节根音上下半音的趋近音。</p>
        </details>
      </div>
    </div>
  `;

  const anchor = document.querySelector('.practice-zone');
  if (anchor) anchor.after(panel);
  else main.append(panel);

  // DOM Handles
  const cofSvg = panel.querySelector('#cofSvg');
  const coreNode = panel.querySelector('#circleCore');
  const staffSvg = panel.querySelector('#cofStaffSvg');
  const sigTextNode = panel.querySelector('#cofSigText');
  const modesNode = panel.querySelector('#cofModes');
  const hintNode = panel.querySelector('#circleHint');
  const chordsNode = panel.querySelector('#circleChords');
  const activeChordNode = panel.querySelector('#cofActiveChord');
  const clearChordBtn = panel.querySelector('#cofClearChord');
  const flat6Btn = panel.querySelector('#cofFlat6Btn');
  const auditionBtn = panel.querySelector('#cofAuditionBtn');
  const rotateModeBtn = panel.querySelector('#cofRotateMode');
  const presetsNode = panel.querySelector('#cofPresets');
  const progPlayBtn = panel.querySelector('#cofProgPlay');
  const styleGroup = panel.querySelector('#cofStyleGroup');
  const padToggle = panel.querySelector('#cofPadToggle');
  const bpmBadge = panel.querySelector('#cofBpmBadge');
  const progBarsNode = panel.querySelector('#cofProgBars');
  const tabTitleNode = panel.querySelector('#cofTabTitle');
  const tabPreNode = panel.querySelector('#cofTabPre');

  // Component State
  const state = {
    rootPc: 0,
    modeId: 'major',
    seventh: true,
    flat6: false,
    rotateToTop: false,
    funcFilter: 'ALL',
    activeDegree: -1,
    auditionOnClick: true,
    progPreset: 'pop',
    progSpecs: [...PROG_PRESETS.pop.major],
    bassStyle: 'walking',
    guitarStyle: 'strum',
    padEnabled: true,
    playing: false,
    playStep: 0,
    playNextTime: 0,
    playTimer: 0,
    activeTimers: new Set(),
    activePadNodes: new Set()
  };

  const storageKey = 'circle.state';
  const savedFields = ['rootPc', 'modeId', 'progPreset', 'progSpecs', 'bassStyle', 'guitarStyle',
    'seventh', 'rotateToTop', 'flat6', 'auditionOnClick', 'padEnabled'];
  let restoredState = false;
  function restoreState() {
    restoredState = false;
    Object.assign(state, { rootPc: isGuitar() ? 4 : 0, modeId: isGuitar() ? 'minor' : 'major',
      seventh: true, flat6: false, rotateToTop: false, auditionOnClick: true,
      progPreset: 'pop', progSpecs: [...PROG_PRESETS.pop[isGuitar() ? 'minor' : 'major']],
      bassStyle: 'walking', guitarStyle: 'strum', padEnabled: true, activeDegree: -1 });

  try {
    const raw = JSON.parse(window.StudioStorage.get(storageKey));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      if (Number.isInteger(raw.rootPc) && raw.rootPc >= 0 && raw.rootPc < 12) state.rootPc = raw.rootPc;
      if (Object.hasOwn(MODE_BY_ID, raw.modeId)) state.modeId = raw.modeId;
      for (const field of ['seventh', 'rotateToTop', 'flat6', 'auditionOnClick', 'padEnabled']) {
        if (typeof raw[field] === 'boolean') state[field] = raw[field];
      }
      if (['strum', 'arpeggio', 'power', 'shell'].includes(raw.guitarStyle)) state.guitarStyle = raw.guitarStyle;
      if (['root', 'root5', 'arpeggio', 'walking'].includes(raw.bassStyle)) state.bassStyle = raw.bassStyle;
      if (Array.isArray(raw.progSpecs) && raw.progSpecs.length <= 8 && raw.progSpecs.every(spec =>
        spec && typeof spec === 'object' && Number.isInteger(spec.d) && spec.d >= 0 && spec.d <= 6 &&
        (spec.forceDom7 === undefined || typeof spec.forceDom7 === 'boolean'))) {
        state.progSpecs = raw.progSpecs.map(spec => ({ d: spec.d, ...(spec.forceDom7 === undefined ? {} : { forceDom7: spec.forceDom7 }) }));
        state.progPreset = Object.hasOwn(PROG_PRESETS, raw.progPreset) ? raw.progPreset : '';
        restoredState = true;
      }
    }
  } catch {} // Storage may be corrupt, disabled or full; defaults remain usable.

  }
  restoreState();

  function saveState() {
    if (window.instrumentChanging) return;
    try {
      window.StudioStorage.set(storageKey, JSON.stringify(Object.fromEntries(savedFields.map(field => [field, state[field]]))));
    } catch {}
  }

  // ==========================================
  // 3. Audio Helpers (Real Bass Samples + Soft Pad)
  // ==========================================
  function getTuning() {
    return window.getInstrumentTuning?.() || window.InstrumentProfile.tunings[window.InstrumentProfile.defaultTuning];
  }

  function a4Freq(midi) {
    const a4 = window.basslineSettings?.a4 || 440;
    return a4 * Math.pow(2, (midi - 69) / 12);
  }

  function currentBpm() {
    const input = document.querySelector('#metroBpm');
    const val = Number(input?.value);
    return Number.isFinite(val) && val >= 20 && val <= 400 ? val : 100;
  }

  function playBassMidi(midi, duration = 0.52, when) {
    const engine = window.InstrumentSampleEngine;
    if (!engine?.playNote) return;
    engine.unlock?.().catch(() => {});
    const tuning = getTuning();
    const pos = findFretPosition(midi, tuning.midis, 4);
    engine.playNote(
      {
        stringIndex: pos.stringIndex,
        fret: pos.fret,
        midi,
        frequency: a4Freq(midi),
        duration
      },
      when !== undefined ? { when } : undefined
    );
  }

  function playChordPad(chord, duration = 1.6, when) {
    const engine = window.InstrumentSampleEngine;
    const ctxAudio = engine?.context || (isGuitar() ? getAudioContext() : null);
    if (!ctxAudio) return;
    engine.unlock?.().catch(() => {});
    const start = Math.max(ctxAudio.currentTime, when ?? ctxAudio.currentTime);
    const filter = ctxAudio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;
    const masterGain = ctxAudio.createGain();
    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.linearRampToValueAtTime(0.09, start + 0.035);
    masterGain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    filter.connect(masterGain).connect(ctxAudio.destination);

    const midis = [
      48 + chord.rootPc,
      48 + chord.rootPc + chord.thirdInterval,
      48 + chord.rootPc + chord.fifthInterval,
      ...(chord.tonesPc.length > 3 ? [48 + chord.rootPc + chord.seventhInterval] : [])
    ].map(m => (m > 66 ? m - 12 : m));

    const padBundle = { masterGain, oscs: [] };
    state.activePadNodes.add(padBundle);

    midis.forEach((m, idx) => {
      const osc = ctxAudio.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(a4Freq(m), start);
      const voiceGain = ctxAudio.createGain();
      voiceGain.gain.value = 1 / midis.length;
      osc.connect(voiceGain).connect(filter);
      osc.start(start);
      osc.stop(start + duration + 0.04);
      padBundle.oscs.push(osc);
      if (idx === 0) {
        osc.onended = () => {
          state.activePadNodes.delete(padBundle);
          try { filter.disconnect(); masterGain.disconnect(); } catch {}
        };
      }
    });
  }

  function auditionChordArpeggio(chord, playPad = false) {
    const engine = window.InstrumentSampleEngine;
    engine?.unlock?.().catch(() => {});
    const tuning = getTuning();
    const rootMidi = chooseBassRootMidi(chord.rootPc, 33, tuning.midis);
    const seq = [
      rootMidi,
      rootMidi + chord.thirdInterval,
      rootMidi + chord.fifthInterval,
      ...(chord.tonesPc.length > 3 ? [rootMidi + chord.seventhInterval] : [rootMidi + 12])
    ];
    const now = engine?.context?.currentTime;
    seq.forEach((m, idx) => {
      if (now !== undefined) {
        playBassMidi(m, 0.48, now + idx * 0.16);
      } else {
        const t = setTimeout(() => playBassMidi(m, 0.48), idx * 160);
        state.activeTimers.add(t);
      }
    });
    if (playPad) playChordPad(chord, 1.3, now);
  }

  function auditionBar(bar) {
    const engine = window.InstrumentSampleEngine;
    engine?.unlock?.().catch(() => {});
    const stepSec = 60 / currentBpm();
    const now = engine?.context?.currentTime;
    bar.beats.forEach((beat, idx) => {
      if (now !== undefined) playBassMidi(beat.midi, stepSec * 0.88, now + idx * stepSec);
      else playBassMidi(beat.midi, stepSec * 0.88);
    });
    if (state.padEnabled) playChordPad(bar.chord, stepSec * 3.8, now);
  }

  // ==========================================
  // 4. SVG 3-Ring Wheel & Bass Clef Staff
  // ==========================================
  const wedgeGroups = []; // { pos, ring, group, path, textMain, textSub, tx, ty }
  let rotatorGroup = null;
  let keyholePathEl = null;
  let progOverlayGroup = null;

  function buildStaticWheelSvg() {
    cofSvg.replaceChildren();

    const defs = svgEl('defs');
    const glow = svgEl('filter', { id: 'cofKeyholeGlow', x: '-20%', y: '-20%', width: '140%', height: '140%' });
    glow.append(svgEl('feDropShadow', { dx: '0', dy: '0', stdDeviation: '3.2', 'flood-color': 'currentColor', 'flood-opacity': '0.45' }));
    defs.append(glow);
    cofSvg.append(defs);

    // Outer static directional cue & background ring
    cofSvg.append(svgEl('circle', { cx: CX, cy: CY, r: 224, class: 'cof-outer-bezel' }));
    cofSvg.append(svgEl('circle', { cx: CX, cy: CY, r: 202, class: 'cof-inner-well' }));

    // Static top guide markers
    const arrowLeft = svgEl('text', { x: 36, y: 22, class: 'cof-dir-hint', 'text-anchor': 'start' }, '↺ 四度 IV');
    const arrowRight = svgEl('text', { x: 424, y: 22, class: 'cof-dir-hint', 'text-anchor': 'end' }, '五度 V ↻');
    cofSvg.append(arrowLeft, arrowRight);

    rotatorGroup = svgEl('g', { class: 'cof-rotator' });
    cofSvg.append(rotatorGroup);

    const ringDefs = [
      { ring: 'major', rIn: R_MAJ_IN, rOut: R_MAJ_OUT, rMid: (R_MAJ_IN + R_MAJ_OUT) / 2 },
      { ring: 'minor', rIn: R_MIN_IN, rOut: R_MIN_OUT, rMid: (R_MIN_IN + R_MIN_OUT) / 2 },
      { ring: 'dim', rIn: R_DIM_IN, rOut: R_DIM_OUT, rMid: (R_DIM_IN + R_DIM_OUT) / 2 }
    ];

    const sliceGapDeg = 1.1;

    for (let pos = 0; pos < 12; pos++) {
      const centerAngle = pos * 30;
      const aStart = centerAngle - 15 + sliceGapDeg / 2;
      const aEnd = centerAngle + 15 - sliceGapDeg / 2;

      // Key signature badge on outer rim inside rotator
      const rimPos = polar(CX, CY, R_RIM_MID, centerAngle);
      const rimWrap = svgEl('g', { class: 'cof-label-wrap cof-rim-wrap', 'data-pos': pos });
      const rimText = svgEl('text', { x: 0, y: 3.5, class: 'cof-rim-text', 'text-anchor': 'middle' });
      rimWrap.append(rimText);
      rimWrap.dataset.tx = rimPos.x.toFixed(2);
      rimWrap.dataset.ty = rimPos.y.toFixed(2);
      rotatorGroup.append(rimWrap);

      ringDefs.forEach(({ ring, rIn, rOut, rMid }) => {
        const g = svgEl('g', {
          class: `cof-wedge cof-ring-${ring}`,
          role: 'button',
          tabindex: '0',
          'data-pos': pos,
          'data-ring': ring
        });

        const path = svgEl('path', { d: wedgePath(CX, CY, rIn, rOut, aStart, aEnd), class: 'cof-wedge-bg' });
        const labelPos = polar(CX, CY, rMid, centerAngle);
        const labelWrap = svgEl('g', { class: 'cof-label-wrap' });
        const textMain = svgEl('text', {
          x: 0,
          y: ring === 'dim' ? 3.5 : -2,
          class: 'cof-wedge-main',
          'text-anchor': 'middle'
        });
        const textSub = ring === 'dim'
          ? null
          : svgEl('text', { x: 0, y: 12, class: 'cof-wedge-sub', 'text-anchor': 'middle' });

        labelWrap.append(textMain);
        if (textSub) labelWrap.append(textSub);
        g.append(path, labelWrap);

        const activateWedge = e => {
          e.preventDefault();
          const slot = getWheelSlotLabels(pos, state.flat6);
          if (ring === 'major') {
            setKeyAndMode(slot.majorPc, 'major', { audition: true });
          } else if (ring === 'minor') {
            setKeyAndMode(slot.minorPc, 'minor', { audition: true });
          } else {
            // Clicking diminished ring switches to its parent major if not already in it, and highlights vii°
            setKeyAndMode(slot.majorPc, 'major', { audition: false });
            const ctx = currentContext();
            const dimIdx = ctx.chords.findIndex(c => c.wheelPos === pos && c.wheelRing === 'dim');
            if (dimIdx >= 0) selectDiatonicChord(dimIdx, { audition: true });
          }
        };

        g.addEventListener('click', activateWedge);
        g.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') activateWedge(e);
        });

        rotatorGroup.append(g);
        wedgeGroups.push({
          pos,
          ring,
          group: g,
          path,
          labelWrap,
          textMain,
          textSub,
          tx: labelPos.x,
          ty: labelPos.y,
          rimWrap,
          rimText
        });
      });
    }

    // Progression arc overlay & Diatonic keyhole contour above wedges
    progOverlayGroup = svgEl('g', { class: 'cof-prog-overlay' });
    keyholePathEl = svgEl('path', { class: 'cof-keyhole', filter: 'url(#cofKeyholeGlow)' });
    rotatorGroup.append(progOverlayGroup, keyholePathEl);
  }

  function renderBassClefStaff(ctx) {
    staffSvg.replaceChildren();
    // 5 staff lines (G2, B2, D3, F3, A3)
    [16, 24, 32, 40, 48].forEach(y => {
      staffSvg.append(svgEl('line', { x1: 8, y1: y, x2: 204, y2: y, class: 'cof-staff-line' }));
    });
    // Crisp vector Bass Clef (F3 on y=24)
    const clefPath = svgEl('path', {
      d: 'M 20 26 C 20 17, 32 15, 36 22 C 40 29, 34 40, 21 47',
      class: 'cof-clef-stroke'
    });
    const clefDotMain = svgEl('circle', { cx: 22.5, cy: 25.5, r: 2.8, class: 'cof-clef-fill' });
    const clefDotUp = svgEl('circle', { cx: 42, cy: 20, r: 2, class: 'cof-clef-fill' });
    const clefDotDown = svgEl('circle', { cx: 42, cy: 28, r: 2, class: 'cof-clef-fill' });
    staffSvg.append(clefPath, clefDotMain, clefDotUp, clefDotDown);

    // Sharp/Flat accidental Y positions in Bass Clef
    const sharpYs = [24, 36, 20, 32, 44, 28, 40];
    const flatYs = [40, 28, 44, 32, 48, 36, 52];
    const count = Math.abs(ctx.sigCount);
    const isSharp = ctx.sigCount > 0;
    const ys = isSharp ? sharpYs : flatYs;

    for (let i = 0; i < count; i++) {
      const x = 58 + i * 16;
      const y = ys[i];
      const glyph = svgEl('text', {
        x,
        y: y + 5,
        class: `cof-staff-acc ${isSharp ? 'sharp' : 'flat'}`,
        'text-anchor': 'middle'
      }, isSharp ? '♯' : '♭');
      staffSvg.append(glyph);
    }

    if (ctx.sigCount === 0) {
      staffSvg.append(svgEl('text', { x: 122, y: 36, class: 'cof-staff-empty', 'text-anchor': 'middle' }, '无升降号 · C / Am'));
      sigTextNode.innerHTML = `<strong>调号：0 升降号</strong><small>母大调 ${ctx.parentMajorDisplay} · 全自然音</small>`;
    } else {
      const sym = isSharp ? '♯' : '♭';
      sigTextNode.innerHTML = `<strong>调号：${count}${sym}（${ctx.accidentals.join(' ')}）</strong><small>同调号母大调 ${ctx.parentMajorDisplay} / ${ctx.relativeMinorDisplay}</small>`;
    }
  }

  // ==========================================
  // 5. Render Pipeline & Fretboard Sync
  // ==========================================
  function currentContext() {
    const acc = window.basslineSettings?.accidental || 'sharp';
    return getDiatonicContext(state.rootPc, state.modeId, {
      seventh: state.seventh,
      flat6: state.flat6,
      accidental: acc
    });
  }

  function syncToFretboard(ctx) {
    const keySelect = document.querySelector('#key');
    const modeSelect = document.querySelector('#mode');
    let changed = false;
    if (keySelect && [...keySelect.options].some(opt => opt.value === ctx.rootSharp) && keySelect.value !== ctx.rootSharp) {
      keySelect.value = ctx.rootSharp;
      changed = true;
    }
    if (modeSelect && [...modeSelect.options].some(opt => opt.value === ctx.modeId) && modeSelect.value !== ctx.modeId) {
      modeSelect.value = ctx.modeId;
      changed = true;
    }
    if (changed && keySelect) {
      keySelect.dispatchEvent(new Event('change'));
    }
  }

  function renderWheel(ctx) {
    const rawAngle = -(ctx.parentPos * 30);
    const wheelAngle = state.rotateToTop ? (((rawAngle % 360) + 540) % 360 - 180) : 0;
    rotatorGroup.style.transform = `rotate(${wheelAngle}deg)`;

    const chordByWheelKey = new Map();
    ctx.chords.forEach(c => {
      chordByWheelKey.set(`${c.wheelPos}:${c.wheelRing}`, c);
    });

    const activeChord = state.activeDegree >= 0 ? ctx.chords[state.activeDegree] : null;
    const playingBar = state.playing ? state.generatedBars?.[Math.floor(state.playStep / 4)] : null;
    const playingChord = playingBar?.chord || null;

    wedgeGroups.forEach(item => {
      const slot = getWheelSlotLabels(item.pos, state.flat6);
      const key = `${item.pos}:${item.ring}`;
      const diatonicChord = chordByWheelKey.get(key);

      const baseLabel = item.ring === 'major'
        ? slot.majorDisplay
        : item.ring === 'minor'
          ? slot.minorDisplay
          : slot.dimDisplay;

      item.textMain.textContent = diatonicChord ? diatonicChord.symbol : baseLabel;
      if (item.textSub) {
        item.textSub.textContent = diatonicChord ? diatonicChord.roman : '';
      }

      if (item.ring === 'major') {
        item.rimText.textContent = slot.sigBadge;
        item.rimWrap.setAttribute('transform', `translate(${item.rimWrap.dataset.tx}, ${item.rimWrap.dataset.ty}) rotate(${-wheelAngle})`);
        item.rimWrap.classList.toggle('is-parent', item.pos === ctx.parentPos);
      }

      item.labelWrap.setAttribute('transform', `translate(${item.tx.toFixed(2)}, ${item.ty.toFixed(2)}) rotate(${-wheelAngle})`);

      const isDiatonic = Boolean(diatonicChord);
      const isTonic = Boolean(diatonicChord && diatonicChord.degreeIndex === 0);
      const isSelectedChord = Boolean(activeChord && diatonicChord && activeChord.degreeIndex === diatonicChord.degreeIndex);
      const isPlayingChord = Boolean(playingChord && playingChord.wheelPos === item.pos && playingChord.wheelRing === item.ring);
      const isFuncMatch = state.funcFilter === 'ALL' || (diatonicChord && diatonicChord.func === state.funcFilter);

      item.group.classList.toggle('is-diatonic', isDiatonic);
      item.group.classList.toggle('is-tonic', isTonic);
      item.group.classList.toggle('is-selected-chord', isSelectedChord);
      item.group.classList.toggle('is-playing-chord', isPlayingChord);
      item.group.classList.toggle('is-func-dim', isDiatonic && !isFuncMatch);

      if (diatonicChord) {
        item.group.setAttribute('data-func', diatonicChord.func);
        item.group.setAttribute('aria-label', `${diatonicChord.symbol}（${diatonicChord.roman} · ${diatonicChord.funcLabel}）`);
      } else {
        item.group.removeAttribute('data-func');
        const ringDesc = item.ring === 'major' ? '大调' : item.ring === 'minor' ? '小调' : '减和弦';
        item.group.setAttribute('aria-label', `切换到 ${baseLabel} ${ringDesc}`);
      }
    });

    keyholePathEl.setAttribute('d', keyholePath(CX, CY, ctx.parentPos));

    // Progression visual path on the circle
    progOverlayGroup.replaceChildren();
    const bars = state.generatedBars || [];
    const ringRadius = { major: (R_MAJ_IN + R_MAJ_OUT) / 2, minor: (R_MIN_IN + R_MIN_OUT) / 2, dim: (R_DIM_IN + R_DIM_OUT) / 2 };
    for (let i = 0; i < bars.length - 1; i++) {
      const a = bars[i].chord;
      const b = bars[i + 1].chord;
      const pa = polar(CX, CY, ringRadius[a.wheelRing] || R_MAJ_OUT - 24, a.wheelPos * 30);
      const pb = polar(CX, CY, ringRadius[b.wheelRing] || R_MAJ_OUT - 24, b.wheelPos * 30);
      if (Math.hypot(pa.x - pb.x, pa.y - pb.y) < 3) continue;
      const ctrlX = (pa.x + pb.x) / 2 * 0.72 + CX * 0.28;
      const ctrlY = (pa.y + pb.y) / 2 * 0.72 + CY * 0.28;
      progOverlayGroup.append(svgEl('path', {
        d: `M ${pa.x.toFixed(1)} ${pa.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${pb.x.toFixed(1)} ${pb.y.toFixed(1)}`,
        class: 'cof-prog-arc'
      }));
    }

    // Hub badge
    const relTargetLabel = ctx.modeId === 'major'
      ? `关系小调 ${ctx.relativeMinorDisplay} ↻`
      : `母大调 ${ctx.parentMajorDisplay} ↻`;
    coreNode.innerHTML = `
      <b>${ctx.rootDisplay} ${ctx.mode.short}</b>
      <small>${relTargetLabel}</small>
    `;
  }

  function renderModes(ctx) {
    modesNode.replaceChildren();
    MODES.forEach(m => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cof-mode-btn';
      btn.setAttribute('aria-pressed', String(m.id === ctx.modeId));
      btn.textContent = m.short;
      btn.title = `${m.label}：${m.colorTag}`;
      btn.addEventListener('click', () => {
        setKeyAndMode(state.rootPc, m.id, { audition: state.auditionOnClick });
      });
      modesNode.append(btn);
    });
  }

  function renderHint(ctx) {
    const sigText = ctx.sigCount === 0 ? '无升降号' : `${ctx.sigBadge}（${ctx.accidentals.join(' ')}）`;
    hintNode.innerHTML = `
      <div class="cof-hint-top">
        <b>${ctx.rootDisplay} ${ctx.mode.label}</b>
        <span class="cof-mode-tag">${ctx.mode.colorTag}</span>
      </div>
      <div class="cof-hint-notes">音阶构成：<b>${ctx.scaleNotesDisplay.join(' · ')}</b> ｜ 调号：${sigText} ｜ 四度下属 <b>${ctx.leftSlot.majorDisplay}</b> · 五度属 <b>${ctx.rightSlot.majorDisplay}</b></div>
      <div class="cof-hint-tip">🎸 贝斯思路：${ctx.mode.tip}</div>
    `;
  }

  function renderChords(ctx) {
    chordsNode.replaceChildren();
    ctx.chords.forEach(chord => {
      const isSelected = state.activeDegree === chord.degreeIndex;
      const isDimmed = state.funcFilter !== 'ALL' && chord.func !== state.funcFilter;

      const card = document.createElement('div');
      card.className = `circle-chord-card${isSelected ? ' active' : ''}${isDimmed ? ' func-dim' : ''}`;
      card.dataset.func = chord.func;

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'circle-chord-chip';
      mainBtn.setAttribute('aria-pressed', String(isSelected));
      mainBtn.innerHTML = `
        <span class="chord-card-top">
          <small class="chord-roman">${chord.roman}</small>
          <i class="chord-func-tag" data-func="${chord.func}">${chord.func}</i>
        </span>
        <b class="chord-symbol">${chord.symbol}</b>
        <span class="chord-tones">${chord.tonesDisplay.join('·')}</span>
      `;
      mainBtn.title = `${chord.symbol}（${chord.roman} · ${chord.funcLabel}）：${chord.tonesDisplay.join(' ')}`;
      mainBtn.addEventListener('click', () => {
        if (state.activeDegree === chord.degreeIndex) {
          clearSelectedChord();
        } else {
          selectDiatonicChord(chord.degreeIndex, { audition: state.auditionOnClick });
        }
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'chord-add-btn';
      addBtn.textContent = '+';
      addBtn.title = `将 ${chord.symbol} 加入下方贝斯进行（最多 8 小节）`;
      addBtn.setAttribute('aria-label', `将 ${chord.symbol} 加入下方和弦进行`);
      addBtn.addEventListener('click', e => {
        e.stopPropagation();
        appendChordToProgression(chord.degreeIndex);
      });

      card.append(mainBtn, addBtn);
      chordsNode.append(card);
    });

    const activeChord = state.activeDegree >= 0 ? ctx.chords[state.activeDegree] : null;
    clearChordBtn.hidden = !activeChord;
    if (!activeChord) {
      activeChordNode.hidden = true;
      activeChordNode.replaceChildren();
    } else {
      activeChordNode.hidden = false;
      const voicing = isGuitar() ? buildGuitarChordVoicing(activeChord, 'strum', getTuning()) : null;
      const shapeHint = voicing ? `${voicing.bassString} 弦 ${voicing.bassFret} 品起手` : activeChord.thirdInterval === 4
        ? '大三度（高一弦 −1 品）+ 纯五度（高一弦 +2 品）'
        : activeChord.fifthInterval === 6
          ? '小三度（高一弦 −2 品）+ 减五度（高一弦 +1 品）'
          : '小三度（高一弦 −2 品）+ 纯五度（高一弦 +2 品）';

      activeChordNode.innerHTML = `
        <div class="cof-ac-info">
          <span class="cof-ac-badge" data-func="${activeChord.func}">${activeChord.symbol} · ${activeChord.roman}</span>
          <span>组成音：<b>${activeChord.tonesDisplay.join(' – ')}</b></span>
          <small>指板几何：${shapeHint}</small>
        </div>
        <div class="cof-ac-actions">
          <button type="button" data-action="arp">🎸 琶音试听</button>
          <button type="button" data-action="pad">🎹 和弦试听 / 扫弦</button>
          <button type="button" data-action="add">➕ 加入进行</button>
        </div>
      `;
      activeChordNode.querySelector('[data-action="arp"]').addEventListener('click', () => isGuitar() ? auditionChord(activeChord, 'arpeggio') : auditionChordArpeggio(activeChord, false));
      activeChordNode.querySelector('[data-action="pad"]').addEventListener('click', () => isGuitar() ? auditionChord(activeChord, 'strum') : playChordPad(activeChord, 1.4));
      activeChordNode.querySelector('[data-action="add"]').addEventListener('click', () => appendChordToProgression(activeChord.degreeIndex));
    }
  }

  function renderPresets() {
    presetsNode.replaceChildren();
    Object.values(PROG_PRESETS).forEach(preset => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cof-preset-btn';
      btn.setAttribute('aria-pressed', String(state.progPreset === preset.id));
      btn.textContent = preset.label;
      btn.addEventListener('click', () => loadPreset(preset.id));
      presetsNode.append(btn);
    });
  }

  function renderProgressionAndTab(ctx) {
    const tuning = getTuning();
    const bars = isGuitar() ? generateGuitarBars(ctx, state.progSpecs, state.guitarStyle, tuning) : generateBasslineBars(ctx, state.progSpecs, state.bassStyle, tuning);
    const tabbed = isGuitar() ? mapGuitarBarsToTab(bars, state.guitarStyle, tuning) : mapNotesToBassTab(bars, tuning);
    state.generatedBars = tabbed.bars;

    tabTitleNode.textContent = `实时${window.InstrumentProfile.shortLabel} TAB（${tuning.names.slice().reverse().join('')}）`;
    bpmBadge.textContent = `${currentBpm()} BPM`;

    progBarsNode.replaceChildren();
    if (!tabbed.bars.length) {
      const empty = document.createElement('div');
      empty.className = 'cof-prog-empty';
      empty.textContent = '当前进行为空 — 点击上方套路预设或任意顺阶和弦卡片右上角「+」添加小节。';
      progBarsNode.append(empty);
      tabPreNode.textContent = '（添加和弦小节后自动生成实时贝斯走线与 TAB）';
      return;
    }

    tabbed.bars.forEach((bar, barIdx) => {
      const card = document.createElement('div');
      const isPlayingBar = state.playing && Math.floor(state.playStep / 4) === barIdx;
      card.className = `cof-bar-card${isPlayingBar ? ' is-playing' : ''}`;
      card.dataset.func = bar.chord.func;

      const head = document.createElement('div');
      head.className = 'cof-bar-head';
      head.innerHTML = `
        <span class="cof-bar-num">#${barIdx + 1}</span>
        <b class="cof-bar-chord">${bar.chord.symbol}</b>
        <small class="cof-bar-roman">${bar.chord.roman}</small>
      `;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'cof-bar-del';
      delBtn.textContent = '×';
      delBtn.title = `删除第 ${barIdx + 1} 小节`;
      delBtn.addEventListener('click', e => {
        e.stopPropagation();
        stopProgression();
        state.progPreset = '';
        state.progSpecs.splice(barIdx, 1);
        renderAll(false);
      });
      head.append(delBtn);

      const beatsRow = document.createElement('div');
      beatsRow.className = 'cof-bar-beats';
      bar.beats.forEach((beat, beatIdx) => {
        const isCurrentBeat = state.playing && state.playStep === barIdx * 4 + beatIdx;
        const pill = document.createElement('span');
        pill.className = `cof-beat-pill${(beat.isApproach || beat.upstroke) ? ' is-approach' : ''}${isCurrentBeat ? ' is-now' : ''}`;
        pill.innerHTML = `<b>${beat.shortName || beat.label}</b><small>${beat.role}</small>`;
        pill.title = `${beat.noteName || beat.label} · ${beat.stringIndex}弦${beat.fret}品（${beat.role}）`;
        beatsRow.append(pill);
      });

      card.addEventListener('click', () => {
        selectDiatonicChord(bar.chord.degreeIndex, { audition: false });
        if (isGuitar()) auditionChord(bar.chord, state.guitarStyle); else auditionBar(bar);
      });

      card.append(head, beatsRow);
      progBarsNode.append(card);
    });

    tabPreNode.textContent = tabbed.text;
  }

  function renderAll(syncBoard = true) {
    saveState();
    auditionBtn.setAttribute('aria-pressed', String(state.auditionOnClick));
    auditionBtn.textContent = state.auditionOnClick ? '🔊 点击试听' : '🔇 静音浏览';
    panel.querySelectorAll('[data-seventh]').forEach(btn => btn.setAttribute('aria-pressed', String((btn.dataset.seventh === '1') === state.seventh)));
    styleGroup.querySelectorAll('[data-style]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.style === (isGuitar() ? state.guitarStyle : state.bassStyle))));
    rotateModeBtn.setAttribute('aria-pressed', String(state.rotateToTop));
    rotateModeBtn.textContent = state.rotateToTop ? '🎯 主调置顶' : '🧭 C 置顶';
    padToggle.checked = state.padEnabled;
    const ctx = currentContext();
    flat6Btn.hidden = ctx.parentPos !== 6;
    flat6Btn.setAttribute('aria-pressed', String(state.flat6));
    flat6Btn.textContent = state.flat6 ? '当前：G♭ (6♭) ⇄ F♯' : '当前：F♯ (6♯) ⇄ G♭';

    renderModes(ctx);
    renderHint(ctx);
    renderChords(ctx);
    renderPresets();
    renderProgressionAndTab(ctx);
    if (isGuitar()) renderTrebleClefStaff(ctx); else renderBassClefStaff(ctx);
    renderWheel(ctx);

    if (syncBoard) syncToFretboard(ctx);
  }

  // ==========================================
  // 6. State Actions & Playback Scheduler
  // ==========================================
  function clearSelectedChord() {
    if (state.activeDegree < 0) return;
    state.activeDegree = -1;
    window.dispatchEvent(new CustomEvent('basslinechordclear'));
    renderAll(false);
  }

  function selectDiatonicChord(degreeIndex, { audition = false } = {}) {
    const ctx = currentContext();
    const chord = ctx.chords[degreeIndex];
    if (!chord) return;
    state.activeDegree = degreeIndex;
    renderAll(false);
    window.dispatchEvent(new CustomEvent('basslinechordselect', {
      detail: {
        root: chord.rootSharp,
        keyRoot: ctx.rootSharp,
        tones: chord.tonesPc,
        tonesDisplay: chord.tonesDisplay,
        intervals: chord.intervalMap,
        funcLabel: `${chord.func} ${chord.funcLabel}`,
        label: `${chord.symbol}（${chord.roman}）`
      }
    }));
    if (audition) { if (isGuitar()) auditionChord(chord, 'strum'); else auditionChordArpeggio(chord, false); }
  }

  function setKeyAndMode(rootInput, modeInput = state.modeId, { audition = false, syncBoard = true } = {}) {
    stopProgression();
    state.rootPc = pcIndex(rootInput);
    state.modeId = normalizeModeId(modeInput);
    state.activeDegree = -1;
    if (state.progPreset) {
      const preset = PROG_PRESETS[state.progPreset];
      if (preset) state.progSpecs = getPresetSpecs(preset, state.modeId);
    }
    window.dispatchEvent(new CustomEvent('basslinechordclear'));
    renderAll(syncBoard);
    if (audition && state.auditionOnClick) {
      const ctx = currentContext();
      if (isGuitar()) { auditionChord(ctx.chords[0], 'strum'); return; }
      const rootMidi = chooseBassRootMidi(ctx.rootPc, 33, getTuning().midis);
      playBassMidi(rootMidi, 0.65);
    }
  }

  function getPresetSpecs(preset, modeId) {
    if (modeId === 'dorian' && preset.dorian) return preset.dorian.map(x => ({ ...x }));
    if (modeId === 'mixolydian' && preset.mixolydian) return preset.mixolydian.map(x => ({ ...x }));
    const mode = MODE_BY_ID[modeId] || MODE_BY_ID.major;
    const list = mode.isMinorFamily ? preset.minor : preset.major;
    return list.map(x => ({ ...x }));
  }

  function loadPreset(presetId) {
    stopProgression();
    const preset = PROG_PRESETS[presetId];
    if (!preset) return;
    state.progPreset = presetId;
    state.progSpecs = getPresetSpecs(preset, state.modeId);
    renderAll(false);
  }

  function appendChordToProgression(degreeIndex) {
    if (state.progSpecs.length >= 8) {
      state.progSpecs.shift();
    }
    state.progPreset = '';
    state.progSpecs.push({ d: degreeIndex });
    renderAll(false);
  }

  function clearScheduledTimers() {
    state.activeTimers.forEach(id => clearTimeout(id));
    state.activeTimers.clear();
    state.activePadNodes.forEach(bundle => {
      try {
        bundle.oscs.forEach(osc => osc.stop());
        bundle.masterGain.disconnect();
      } catch {}
    });
    state.activePadNodes.clear();
  }

  function highlightPlaybackStep(step) {
    if (!state.playing) return;
    const barIdx = Math.floor(step / 4);
    const beatIdx = step % 4;
    const bars = state.generatedBars || [];
    const currentBar = bars[barIdx];
    if (!currentBar) return;

    progBarsNode.querySelectorAll('.cof-bar-card').forEach((card, bIdx) => {
      card.classList.toggle('is-playing', bIdx === barIdx);
      card.querySelectorAll('.cof-beat-pill').forEach((pill, btIdx) => {
        pill.classList.toggle('is-now', bIdx === barIdx && btIdx === beatIdx);
      });
    });

    wedgeGroups.forEach(item => {
      const match = currentBar.chord.wheelPos === item.pos && currentBar.chord.wheelRing === item.ring;
      item.group.classList.toggle('is-playing-chord', match);
    });

    if (beatIdx === 0) {
      const ctx = currentContext();
      const ch = currentBar.chord;
      window.dispatchEvent(new CustomEvent('basslinechordselect', {
        detail: {
          root: ch.rootSharp,
          keyRoot: ctx.rootSharp,
          tones: ch.tonesPc,
          tonesDisplay: ch.tonesDisplay,
          intervals: ch.intervalMap,
          funcLabel: `${ch.func} ${ch.funcLabel}`,
          label: `${ch.symbol}（${ch.roman}）`
        }
      }));
    }
  }

  function scheduleProgression() {
    const engine = window.InstrumentSampleEngine;
    const ctxAudio = engine?.context || (isGuitar() ? getAudioContext() : null);
    const bars = state.generatedBars || [];
    const totalSteps = bars.length * 4;
    if (!ctxAudio || !totalSteps) {
      stopProgression();
      return;
    }

    const stepSec = 60 / currentBpm();
    while (state.playNextTime < ctxAudio.currentTime + 0.14) {
      const step = state.playStep % totalSteps;
      const barIdx = Math.floor(step / 4);
      const beatIdx = step % 4;
      const bar = bars[barIdx];
      const beat = bar?.beats[beatIdx];

      if (beat) {
        if (isGuitar()) {
          playGuitarNotes(beat.notes, {
            duration: stepSec * (state.guitarStyle === 'arpeggio' ? 1.15 : beat.muted ? 0.35 : 0.92),
            when: state.playNextTime, strumGap: state.guitarStyle === 'arpeggio' ? 0 : 0.02,
            upstroke: Boolean(beat.upstroke), gainScale: beat.muted ? 0.55 : 0.9
          });
        } else {
          playBassMidi(beat.midi, stepSec * 0.9, state.playNextTime);
          if (beatIdx === 0 && state.padEnabled) playChordPad(bar.chord, stepSec * 3.85, state.playNextTime);
        }
        const delayMs = Math.max(0, (state.playNextTime - ctxAudio.currentTime) * 1000);
        const timerId = setTimeout(() => {
          state.activeTimers.delete(timerId);
          highlightPlaybackStep(step);
        }, delayMs);
        state.activeTimers.add(timerId);
      }

      state.playNextTime += stepSec;
      state.playStep = (step + 1) % totalSteps;
    }
  }

  async function startProgression() {
    if (state.playing) return;
    const ctx = currentContext();
    const bars = isGuitar() ? generateGuitarBars(ctx, state.progSpecs, state.guitarStyle, getTuning()) : generateBasslineBars(ctx, state.progSpecs, state.bassStyle, getTuning());
    if (!bars.length) return;
    state.generatedBars = isGuitar() ? mapGuitarBarsToTab(bars, state.guitarStyle, getTuning()).bars : mapNotesToBassTab(bars, getTuning()).bars;
    const engine = window.InstrumentSampleEngine;
    state.playbackDegree = state.activeDegree;
    state.playing = true;
    const session = state.playSession = (state.playSession || 0) + 1;
    progPlayBtn.setAttribute('aria-pressed', 'true');
    progPlayBtn.textContent = '■ 停止走线';
    if (engine?.unlock) await engine.unlock().catch(() => {});
    if (!state.playing || state.playSession !== session) return;
    const audioCtx = engine?.context || (isGuitar() ? getAudioContext() : null);
    if (!audioCtx) { stopProgression(); return; }
    state.playStep = 0;
    state.playNextTime = audioCtx.currentTime + 0.05;
    progPlayBtn.textContent = '■ 停止走线';
    progPlayBtn.setAttribute('aria-pressed', 'true');
    clearInterval(state.playTimer);
    state.playTimer = setInterval(scheduleProgression, 25);
    scheduleProgression();
  }

  function stopProgression() {
    if (!state.playing && !state.playTimer) return;
    clearInterval(state.playTimer);
    state.playTimer = 0;
    state.playing = false;
    state.playStep = 0;
    clearScheduledTimers();
    progPlayBtn.textContent = '▶ 播放走线';
    progPlayBtn.setAttribute('aria-pressed', 'false');
    progBarsNode.querySelectorAll('.cof-bar-card').forEach(c => c.classList.remove('is-playing'));
    progBarsNode.querySelectorAll('.cof-beat-pill').forEach(p => p.classList.remove('is-now'));
    wedgeGroups.forEach(item => item.group.classList.remove('is-playing-chord'));
    const degree = state.playbackDegree ?? -1;
    state.playbackDegree = -1;
    if (degree >= 0) selectDiatonicChord(degree, { audition: false });
    else window.dispatchEvent(new CustomEvent('basslinechordclear'));
  }

  // ==========================================
  // 7. Wire Controls & External Studio Events
  // ==========================================
  buildStaticWheelSvg();

  panel.querySelectorAll('[data-seventh]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopProgression();
      state.seventh = btn.dataset.seventh === '1';
      panel.querySelectorAll('[data-seventh]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      if (state.activeDegree >= 0) selectDiatonicChord(state.activeDegree, { audition: false });
      else renderAll(false);
    });
  });

  flat6Btn.addEventListener('click', () => {
    state.flat6 = !state.flat6;
    renderAll(false);
  });

  auditionBtn.addEventListener('click', () => {
    state.auditionOnClick = !state.auditionOnClick;
    auditionBtn.setAttribute('aria-pressed', String(state.auditionOnClick));
    auditionBtn.textContent = state.auditionOnClick ? '🔊 点击试听' : '🔇 静音浏览';
    saveState();
  });

  rotateModeBtn.addEventListener('click', () => {
    state.rotateToTop = !state.rotateToTop;
    rotateModeBtn.setAttribute('aria-pressed', String(state.rotateToTop));
    rotateModeBtn.textContent = state.rotateToTop ? '🎯 主调置顶' : '🧭 C 置顶';
    renderWheel(currentContext());
    saveState();
  });

  panel.querySelector('#cofStepCCW').addEventListener('click', () => {
    setKeyAndMode((state.rootPc + 5) % 12, state.modeId, { audition: true });
  });

  panel.querySelector('#cofStepCW').addEventListener('click', () => {
    setKeyAndMode((state.rootPc + 7) % 12, state.modeId, { audition: true });
  });

  coreNode.addEventListener('click', () => {
    const ctx = currentContext();
    if (ctx.modeId === 'major') {
      setKeyAndMode(ctx.relativeMinorSharp, 'minor', { audition: true });
    } else {
      setKeyAndMode(ctx.parentMajorSharp, 'major', { audition: true });
    }
  });

  panel.querySelectorAll('.cof-func-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.funcFilter = btn.dataset.func || 'ALL';
      panel.querySelectorAll('.cof-func-pill').forEach(b => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      const ctx = currentContext();
      renderChords(ctx);
      renderWheel(ctx);
    });
  });

  clearChordBtn.addEventListener('click', clearSelectedChord);

  function bindStyleButtons() { styleGroup.querySelectorAll('[data-style]').forEach(btn => btn.addEventListener('click', () => {
    stopProgression();
    state[isGuitar() ? 'guitarStyle' : 'bassStyle'] = btn.dataset.style;
    renderAll(false);
  })); }

  padToggle.addEventListener('change', () => {
    state.padEnabled = padToggle.checked;
    saveState();
  });

  bpmBadge.addEventListener('click', e => {
    const cur = currentBpm();
    const presets = [75, 90, 105, 120, 135];
    const next = e.shiftKey
      ? Math.max(40, cur - 5)
      : (presets.find(v => v > cur) ?? presets[0]);
    if (typeof window.setMetronomeBpm === 'function') {
      window.setMetronomeBpm(next);
    } else {
      const input = document.querySelector('#metroBpm');
      if (input) {
        input.value = String(next);
        input.dispatchEvent(new Event('change'));
      }
    }
    bpmBadge.textContent = `${currentBpm()} BPM`;
  });

  progPlayBtn.addEventListener('click', () => {
    if (state.playing) stopProgression();
    else startProgression();
  });

  panel.querySelector('#cofProgReset').addEventListener('click', () => {
    loadPreset(state.progPreset || 'pop');
  });

  panel.querySelector('#cofProgClear').addEventListener('click', () => {
    stopProgression();
    state.progPreset = '';
    state.progSpecs = [];
    renderAll(false);
  });

  // External Studio Listeners
  const keySelect = document.querySelector('#key');
  const modeSelect = document.querySelector('#mode');
  const handleExternalKeyMode = () => {
    if (!keySelect) return;
    const nextPc = pcIndex(keySelect.value);
    const nextMode = normalizeModeId(modeSelect?.value || 'major');
    if (nextPc !== state.rootPc || nextMode !== state.modeId) {
      setKeyAndMode(nextPc, nextMode, { audition: false, syncBoard: false });
    }
  };
  keySelect?.addEventListener('change', handleExternalKeyMode);
  modeSelect?.addEventListener('change', handleExternalKeyMode);

  window.addEventListener('basslinechordclear', () => {
    if (state.activeDegree >= 0) {
      state.activeDegree = -1;
      renderAll(false);
    }
  });

  window.addEventListener('basslinechordaudition', () => {
    const ctx = currentContext();
    const chord = state.activeDegree >= 0 ? ctx.chords[state.activeDegree] : null;
    if (chord) { if (isGuitar()) auditionChord(chord, 'strum'); else auditionChordArpeggio(chord, false); }
  });

  window.addEventListener('basslinetuningchange', () => renderAll(false));
  window.addEventListener('basslinesettingschange', () => {
    state.flat6 = window.basslineSettings?.accidental === 'flat';
    renderAll(false);
  });

  const metroBpmInput = document.querySelector('#metroBpm');
  metroBpmInput?.addEventListener('change', () => {
    bpmBadge.textContent = `${currentBpm()} BPM`;
  });
  new MutationObserver(() => {
    bpmBadge.textContent = `${currentBpm()} BPM`;
  }).observe(document.querySelector('#metroPillText') || document.body, { childList: true, characterData: true, subtree: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.playing) stopProgression();
  });


  function updateProfileUI() {
    MODES = window.InstrumentProfile.modes;
    MODE_BY_ID = Object.fromEntries(MODES.map(mode => [mode.id, mode]));
    window.BasslineCircleEngine.MODES = MODES;
    panel.querySelector('h2').textContent = `五度圈与${window.InstrumentProfile.shortLabel}和声工作台`;
    panel.querySelector('.cof-prog-head').querySelector('strong').textContent = isGuitar() ? '吉他和弦进行与扫弦 / 琶音实验室' : 'Bassline 进行与 Walking Bass 实验室';
    styleGroup.innerHTML = window.InstrumentProfile.progressionStyles;
    panel.querySelector('.cof-guide').innerHTML = window.InstrumentProfile.circleGuide;
    padToggle.parentElement.hidden = isGuitar();
    staffSvg.setAttribute('aria-label', isGuitar() ? '高音谱号调号五线谱' : '低音谱号调号五线谱');
    panel.querySelector('.card-subtitle').textContent = isGuitar() ? '七大教会调式 · 高音谱号调号 · 和弦指型 · 扫弦 / 琶音 / 强力 / 壳式和弦' : '七大教会调式 · 低音谱号调号 · 和声功能映射 · Walking Bass 走线生成';
    panel.querySelector('#cofTabHint').textContent = isGuitar() ? '播放时同步高亮六弦指板的和弦内音' : 'Beat 4 橙标 = 半音趋近音（Chromatic Approach）';
    bindStyleButtons();
  }
  window.addEventListener('instrumentwillchange', () => { stopProgression(); saveState(); });
  window.addEventListener('instrumentchange', () => { restoreState(); updateProfileUI(); renderAll(true); });
  updateProfileUI();
  window.getStudioCircleState = () => JSON.parse(JSON.stringify(Object.fromEntries(savedFields.map(name => [name, state[name]]))));

  window.addEventListener('studiobeforebackup', saveState);
  // Initial sync from current fretboard selects
  if (restoredState) renderAll(true);
  else setKeyAndMode(keySelect?.value || 'C', modeSelect?.value || 'major', { audition: false, syncBoard: false });
})();
