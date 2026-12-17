import { asset } from './local-assets.js';

// The chapel keeps its own synthesized piano and instrument arrangements.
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
      ['C', 72, 2, 71, 1.5, 69, 0.5, 67, 3, 65, 1],
      ['C', 64, 2],
      ['G', 62, 2],
      ['C', 60, 4],
      ['G', 67, 2, 69, 1.5, 69, 0.5, 71, 1.5, 71, 0.5],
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
      if (midi && !instrument && (length >= 3 || (song === songs.joy && beat === start)))
        notes.push({
          beat: beat + (song === songs.joy ? 0.025 : 0.09),
          midi: midi + 12,
          length: Math.min(4.5, length + 1),
          kind: 'bell',
        });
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
      // A quiet off-beat reply under the melody, voiced above the left hand.
      if (!instrument && k + 1 < beat - start) {
        const pitch = { C: 60, G: 59, F: 57, Am: 60, Dm: 62 }[symbol];
        notes.push({
          beat: start + k + 1.02,
          midi: pitch + (k === 2 ? 12 : 0),
          length: 1.75,
          kind: 'reply',
        });
      }
      if (instrument === '통기타' && !lower)
        notes.push({ beat: start + k + 0.16, midi: harmony[2], length: 1.5, kind: 'pluck' });
      if (instrument === '드럼' && k % 4 === 0)
        notes.push({ beat: start + k, midi: lower ? 34 : 64, length: 0.42, kind: 'drum' });
    }
  }
  return { notes: notes.sort((a, b) => a.beat - b.beat), length: beat };
}
export function musicSettings(role, read) {
  const legacy = read('town-music-preference', null);
  const key = 'town-carol:' + role;
  const saved = read(key, null);
  const volume = saved?.volume;
  return {
    key,
    enabled: saved?.enabled ?? (typeof legacy === 'boolean' ? legacy : role !== 'guest'),
    volume: Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.65,
  };
}
export function createCarolAudio({
  Audio = globalThis.AudioContext || globalThis.webkitAudioContext,
  preference = null,
  onChange = () => {},
  setTimer = setInterval,
  clearTimer = clearInterval,
  loadRecording = async (ctx) => {
    const response = await fetch(asset('assets/first-noel.m4a'));
    if (!response.ok) throw Error('Audio unavailable');
    return ctx.decodeAudioData(await response.arrayBuffer());
  },
} = {}) {
  let area = 'plaza',
    instrument = '건반',
    paused = false,
    unlocked = false,
    ctx,
    pianoWave,
    stage = '',
    volume = 0.65,
    active,
    fading,
    timer = null,
    dead = false;
  const enabled = () => preference === true;
  const trackId = () => (!stage && area === 'church' ? instrumentCarols[instrument] : 'noel');
  const mix = () => {
    if (['prayer', 'farewell', 'game', 'practice'].includes(stage)) return 0;
    if (stage === 'john') return 0.055;
    if (['prologue', 'verse'].includes(stage)) return 0.2;
    return stage === 'ready' ? 0.68 : 1;
  };
  function release(layer) {
    if (!layer) return;
    for (const node of layer.voices) {
      node.onended = null;
      try {
        node.stop();
        node.disconnect();
      } catch {}
    }
    layer.voices.clear();
    layer.bus.disconnect();
  }
  function stop() {
    if (timer !== null) clearTimer(timer);
    timer = null;
    release(active);
    release(fading);
    active = fading = null;
  }
  function voice(layer, note, at) {
    const { track, voices, bus, part } = layer;
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      drum = note.kind === 'drum';
    const bell = note.kind === 'bell';
    const decay = Math.max(
      0.12,
      Math.min(3, note.length * track.tick + (bell ? 1.06 : drum ? 0.15 : part ? 0.24 : 0.69)),
    );
    const level =
      note.kind === 'lead'
        ? 0.072
        : note.kind === 'bass'
          ? part === '베이스'
            ? 0.052
            : 0.028
          : drum
            ? 0.026
            : bell
              ? track === songs.joy
                ? 0.018
                : 0.014
              : note.kind === 'reply'
                ? 0.009
                : 0.019;
    osc.type = drum || note.kind === 'bass' ? 'sine' : note.kind === 'pluck' ? 'triangle' : 'sine';
    if (pianoWave && ['lead', 'chord', 'reply'].includes(note.kind)) osc.setPeriodicWave(pianoWave);
    const hz = 440 * 2 ** ((note.midi - 69) / 12);
    osc.frequency.setValueAtTime(hz, at);
    if (drum) osc.frequency.exponentialRampToValueAtTime(hz * 0.38, at + decay);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at + (bell ? 0.004 : 0.011));
    env.gain.exponentialRampToValueAtTime(level * (bell ? 0.59 : 0.5), at + 0.115);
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
    if (note.kind === 'lead' || bell) {
      const partial = ctx.createOscillator(),
        gain = ctx.createGain();
      partial.type = 'sine';
      partial.frequency.setValueAtTime(hz * (bell ? 2.706 : 2.002), at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(bell ? 0.0035 : 0.016, at + 0.007);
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
  function schedule(layer, now) {
    const { notes, track } = layer;
    const seconds = notes.length * track.tick;
    if (now > layer.base + seconds) {
      layer.base += seconds * Math.floor((now - layer.base) / seconds);
      layer.index = 0;
    }
    // Catch up after throttling without replaying old notes.
    while (true) {
      const note = notes.notes[layer.index],
        at = layer.base + note.beat * track.tick;
      if (at >= now + 0.25) break;
      if (at >= now - 0.045 && (layer.target > 0 || layer === fading))
        voice(layer, note, Math.max(now + 0.004, at));
      if (++layer.index === notes.notes.length) {
        layer.index = 0;
        layer.base += seconds;
      }
    }
  }
  function pump() {
    if (!active || dead || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (fading && now >= fading.until) {
      release(fading);
      fading = null;
    }
    if (fading) schedule(fading, now);
    schedule(active, now);
  }
  function ramp(layer, target, seconds) {
    if (layer.target === target) return;
    const gain = layer.bus.gain,
      now = ctx.currentTime;
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
    else {
      const value = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(value, now);
    }
    gain.linearRampToValueAtTime(target, now + seconds);
    layer.target = target;
  }
  let resumePoint, recording;
  // A single, gapless buffer source across plaza, cafe and every journey phase.
  // Do not let an outstanding decode restart music after mute, navigation or pagehide.
  function playRecording(layer, offset) {
    recording ??= loadRecording(ctx);
    recording
      .then((buffer) => {
        if (active !== layer || dead) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(layer.bus);
        layer.voices.add(source);
        const position = offset % buffer.duration;
        layer.base = ctx.currentTime - position;
        source.start(0, position);
      })
      .catch(() => {
        recording = null;
        if (active === layer) stop();
      });
  }
  function sync() {
    if (!unlocked || !ctx || paused || !enabled() || dead) {
      if (active)
        resumePoint = { key: active.key, elapsed: Math.max(0, ctx.currentTime - active.base) };
      stop();
      return;
    }
    if (ctx.state !== 'running') return;
    const id = trackId(),
      part = !stage && area === 'church' ? instrument : '',
      key = id + '/' + part;
    // Match the recording's level to the quieter synthesized instruments.
    const target = mix() * volume * (part ? 1.48 : 0.25);
    if (active?.key === key) {
      if (!target) {
        release(fading);
        fading = null;
      }
      ramp(active, target, stage === 'john' ? 1.5 : !target ? 0.08 : 0.38);
      return;
    }
    if (!part || (active && !active.part)) stop();
    release(fading);
    fading = null;
    if (active) {
      if (target > 0 && active.target > 0) {
        fading = active;
        fading.until = ctx.currentTime + 1.5;
        ramp(fading, 0, 1.5);
      } else release(active);
    }
    const bus = ctx.createGain(),
      track = songs[id];
    bus.gain.value = 0;
    bus.connect(ctx.destination);
    const offset = resumePoint?.key === key ? resumePoint.elapsed : 0;
    resumePoint = null;
    active = {
      key,
      part,
      bus,
      track,
      voices: new Set(),
      notes: part ? compile(track, part) : null,
      index: 0,
      base: ctx.currentTime + 0.04 - offset,
    };
    ramp(active, target, fading ? 1.5 : 0.45);
    if (!part) {
      playRecording(active, offset);
      return;
    }
    pump();
    if (timer === null) timer = setTimer(pump, 90);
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
    stage(value) {
      if (stage === value) return;
      stage = value;
      sync();
    },
    volume(value) {
      if (Number.isFinite(value)) {
        volume = Math.max(0, Math.min(1, value));
        sync();
      }
      return volume;
    },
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
      if (!paused && unlocked && ['suspended', 'interrupted'].includes(ctx?.state) && enabled())
        unlock();
    },
    preference(value) {
      preference = !!value;
      sync();
      onChange(enabled());
    },
    destroy() {
      dead = true;
      stop();
      recording = null;
      if (ctx) ctx.close().catch(() => {});
    },
    get title() {
      return songs[trackId()].title;
    },
  };
}
