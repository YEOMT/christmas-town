// Traditional melodies. Piano voicing, arpeggios, envelopes and instrument parts
// are synthesized here, without sampled recordings or third-party arrangements.
const chord = {
  C: [48, 55, 64],
  G: [43, 55, 62],
  F: [41, 53, 60],
  Am: [45, 52, 60],
  Dm: [50, 57, 65],
};
const songs = {
  silent: {
    title: '고요한 밤 거룩한 밤',
    tick: 0.315,
    bars: [
      ['C', 67, 3, 69, 1, 67, 2],
      ['C', 64, 6],
      ['C', 67, 3, 69, 1, 67, 2],
      ['C', 64, 6],
      ['G', 74, 4, 74, 2],
      ['G', 71, 6],
      ['C', 72, 4, 72, 2],
      ['C', 67, 6],
      ['F', 69, 4, 69, 2],
      ['F', 72, 3, 71, 1, 69, 2],
      ['C', 67, 3, 69, 1, 67, 2],
      ['C', 64, 6],
      ['F', 69, 4, 69, 2],
      ['F', 72, 3, 71, 1, 69, 2],
      ['C', 67, 3, 69, 1, 67, 2],
      ['C', 64, 6],
      ['G', 74, 4, 74, 2],
      ['G', 77, 3, 74, 1, 71, 2],
      ['C', 72, 6],
      ['C', 76, 6],
      ['C', 72, 2, 67, 2, 64, 2],
      ['G', 67, 3, 65, 1, 62, 2],
      ['C', 60, 6],
      ['C', 0, 6],
    ],
  },
  joy: {
    title: '기쁘다 구주 오셨네',
    tick: 0.225,
    bars: [
      ['C', 72, 3, 71, 1, 69, 2, 67, 3, 65, 1, 64, 2],
      ['G', 62, 2],
      ['C', 60, 4],
      ['G', 67, 2, 69, 3, 69, 1, 71, 3, 71, 1],
      ['C', 72, 5, 0, 1],
      ['C', 72, 2, 72, 1, 71, 1, 69, 1, 67, 1, 67, 2, 65, 1, 64, 1],
      ['F', 65, 2, 67, 2],
      ['C', 72, 2, 72, 1, 71, 1, 69, 1, 67, 1, 67, 2, 65, 1, 64, 1],
      ['F', 65, 2, 67, 2],
      ['C', 67, 1, 67, 1, 67, 1, 67, 1, 69, 2, 71, 2],
      ['C', 72, 3, 71, 1, 69, 2, 67, 2],
      ['F', 65, 2, 64, 2],
      ['G', 62, 2],
      ['C', 60, 6, 0, 2],
    ],
  },
  noel: {
    title: '저 들 밖에 한밤중에',
    tick: 0.28,
    bars: [
      ['C', 64, 1, 62, 1, 60, 3, 62, 1, 64, 2],
      ['F', 65, 2, 67, 4],
      ['Am', 69, 2, 71, 2, 72, 2],
      ['G', 71, 2, 69, 2, 67, 2],
      ['F', 69, 2, 71, 2, 72, 2],
      ['G', 71, 2, 69, 2, 67, 2],
      ['F', 65, 2, 64, 4],
      ['C', 64, 1, 62, 1, 60, 3, 62, 1, 64, 2],
      ['F', 65, 2, 67, 4],
      ['Am', 69, 2, 71, 2, 72, 2],
      ['G', 71, 2, 69, 2, 67, 2],
      ['F', 69, 2, 71, 2, 72, 2],
      ['G', 71, 2, 69, 2, 67, 2],
      ['C', 65, 2, 64, 4],
      ['C', 64, 1, 62, 1, 60, 3, 62, 1, 64, 2],
      ['F', 65, 2, 67, 4],
      ['Am', 72, 2, 71, 2, 69, 2],
      ['G', 67, 6],
      ['F', 72, 2, 71, 2, 69, 2],
      ['G', 67, 2, 65, 2, 64, 2],
      ['F', 65, 2, 64, 2, 62, 2],
      ['C', 60, 6, 0, 3],
    ],
  },
  plaza: {
    title: '광장의 종소리',
    tick: 0.41,
    bars: [
      ['C', 67, 2, 72, 2, 76, 2],
      ['Am', 74, 2, 72, 3, 0, 1],
      ['F', 69, 2, 72, 2, 77, 2],
      ['G', 74, 4, 0, 2],
      ['C', 67, 2, 76, 2, 79, 2],
      ['Am', 76, 2, 72, 3, 0, 1],
      ['G', 74, 2, 71, 2, 67, 2],
      ['C', 72, 5, 0, 1],
    ],
  },
};
export const instrumentCarols = Object.freeze({
  건반: 'silent',
  통기타: 'noel',
  드럼: 'joy',
  베이스: 'joy',
});
export const carolTitle = (name) => songs[instrumentCarols[name] || 'silent'].title;
function compile(song, instrument) {
  let beat = 0;
  const notes = [];
  for (const [symbol, ...melody] of song.bars) {
    const harmony = chord[symbol],
      start = beat;
    for (let i = 0; i < melody.length; i += 2) {
      const [midi, length] = melody.slice(i, i + 2);
      if (midi) notes.push({ beat, midi, length: length * 0.94, kind: 'lead' });
      beat += length;
    }
    for (let k = 0; start + k < beat; k += 2) {
      const lower = k === 0,
        midi = lower ? harmony[0] : harmony[1 + ((Math.floor(k / 2) - 1) % 2)];
      notes.push({
        beat: start + k,
        midi,
        length: lower ? 3 : 2.1,
        kind: lower ? 'bass' : 'chord',
      });
      if (instrument === '통기타' && !lower)
        notes.push({ beat: start + k + 0.16, midi: harmony[2], length: 1.5, kind: 'pluck' });
      if (instrument === '드럼' && k % 4 === 0)
        notes.push({ beat: start + k, midi: lower ? 34 : 64, length: 0.42, kind: 'drum' });
    }
  }
  return { notes: notes.sort((a, b) => a.beat - b.beat), length: beat };
}
export function createCarolAudio({
  Audio = globalThis.AudioContext || globalThis.webkitAudioContext,
  preference = null,
  onChange = () => {},
  setTimer = setInterval,
  clearTimer = clearInterval,
} = {}) {
  let area = 'plaza',
    instrument = '건반',
    paused = false,
    unlocked = false,
    ctx,
    pianoWave,
    bus,
    timer = null,
    key = '',
    track,
    notes,
    base = 0,
    index = 0,
    dead = false;
  const voices = new Set();
  const enabled = () => preference ?? area === 'church';
  function stop() {
    if (timer !== null) clearTimer(timer);
    timer = null;
    key = '';
    for (const node of voices) {
      node.onended = null;
      try {
        node.stop();
        node.disconnect();
      } catch {}
    }
    voices.clear();
    if (bus) {
      try {
        bus.disconnect();
      } catch {}
      bus = null;
    }
  }
  function voice(note, at) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      drum = note.kind === 'drum';
    const decay = Math.max(0.12, Math.min(2.4, note.length * track.tick + 0.18)),
      level =
        note.kind === 'lead'
          ? 0.072
          : note.kind === 'bass'
            ? instrument === '베이스'
              ? 0.052
              : 0.028
            : drum
              ? 0.026
              : 0.019;
    osc.type = drum || note.kind === 'bass' ? 'sine' : note.kind === 'pluck' ? 'triangle' : 'sine';
    if (pianoWave && (note.kind === 'lead' || note.kind === 'chord'))
      osc.setPeriodicWave(pianoWave);
    const hz = 440 * 2 ** ((note.midi - 69) / 12);
    osc.frequency.setValueAtTime(hz, at);
    if (drum) osc.frequency.exponentialRampToValueAtTime(hz * 0.38, at + decay);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at + 0.012);
    env.gain.exponentialRampToValueAtTime(level * 0.46, at + 0.105);
    env.gain.exponentialRampToValueAtTime(0.00018, at + decay);
    osc.connect(env);
    env.connect(bus);
    voices.add(osc);
    osc.onended = () => {
      voices.delete(osc);
      try {
        osc.disconnect();
        env.disconnect();
      } catch {}
    };
    osc.start(at);
    osc.stop(at + decay + 0.015);
    if (note.kind === 'lead') {
      const partial = ctx.createOscillator(),
        gain = ctx.createGain();
      partial.type = 'sine';
      partial.frequency.setValueAtTime(hz * 2.002, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.013, at + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.min(decay, 0.39));
      partial.connect(gain);
      gain.connect(bus);
      voices.add(partial);
      partial.onended = () => {
        voices.delete(partial);
        try {
          partial.disconnect();
          gain.disconnect();
        } catch {}
      };
      partial.start(at);
      partial.stop(at + Math.min(decay, 0.39) + 0.014);
    }
  }
  function pump() {
    if (!ctx || ctx.state !== 'running' || dead) return;
    const now = ctx.currentTime;
    if (base + notes.notes[index].beat * track.tick < now - 0.4) {
      index = 0;
      base = now + 0.035;
    }
    while (base + notes.notes[index].beat * track.tick < now + 0.24) {
      const n = notes.notes[index++];
      voice(n, Math.max(now + 0.006, base + n.beat * track.tick));
      if (index === notes.notes.length) {
        index = 0;
        base += notes.length * track.tick;
      }
    }
  }
  function sync() {
    if (!unlocked || !ctx || ctx.state !== 'running' || paused || !enabled() || dead) {
      if (timer !== null) stop();
      return;
    }
    const id = area === 'church' ? instrumentCarols[instrument] : 'plaza',
      next = area + '/' + (area === 'church' ? instrument : id);
    if (key === next) return;
    stop();
    key = next;
    track = songs[id];
    notes = compile(track, area === 'church' ? instrument : '');
    base = ctx.currentTime + 0.04;
    index = 0;
    bus = ctx.createGain();
    bus.gain.value = 1.53;
    bus.connect(ctx.destination);
    pump();
    timer = setTimer(pump, 105);
  }
  async function unlock() {
    if (dead || !Audio) return false;
    try {
      if (!ctx) {
        ctx = new Audio();
        // Quiet upper strings give sustained notes a round upright-piano tone.
        pianoWave = ctx.createPeriodicWave?.(
          new Float32Array(6),
          new Float32Array([0, 1, 0.19, 0.09, 0.045, 0.025]),
          { disableNormalization: true },
        );
      }
      if (ctx.state !== 'running') await ctx.resume();
      unlocked = ctx.state === 'running';
      sync();
      return unlocked;
    } catch {
      return false;
    }
  }
  return {
    unlock,
    enabled,
    area(value) {
      if (value !== area) {
        area = value;
        instrument = '건반';
        sync();
        onChange(enabled());
      }
    },
    select(name) {
      if (area !== 'church' || !Object.hasOwn(instrumentCarols, name)) return;
      instrument = name;
      sync();
    },
    pause(value) {
      paused = !!value;
      sync();
      if (!paused && unlocked && ctx?.state === 'suspended' && enabled()) unlock();
    },
    preference(value) {
      preference = !!value;
      sync();
      onChange(enabled());
    },
    destroy() {
      dead = true;
      stop();
      if (ctx) ctx.close().catch(() => {});
    },
    get title() {
      return area === 'church' ? carolTitle(instrument) : songs.plaza.title;
    },
  };
}
