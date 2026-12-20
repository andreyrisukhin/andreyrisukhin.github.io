// Short envelopes on noise and resonant tones, plus a gentle holiday music box
// medley, all driven by simulation time/events.

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Public-domain winter/holiday medley: [midiNoteOrNull, beats, bassChordMidiArray?]
// Kept in a warm middle register (C4-F5) so it stays soft behind the hearth crackle.
const HOLIDAY_SUITE = [
  // Silent Night (C major, 6/8; 1 beat = 0.36s)
  {
    beatSec: 0.36,
    notes: [
      [67, 1.5, [48, 55, 60]],
      [69, 0.5],
      [67, 1],
      [64, 3, [48, 55]],
      [67, 1.5, [48, 55, 60]],
      [69, 0.5],
      [67, 1],
      [64, 3, [48, 55]],
      [74, 2, [43, 50, 55]],
      [74, 1],
      [71, 3, [43, 53]],
      [72, 2, [48, 55, 60]],
      [72, 1],
      [67, 3, [48, 52]],
      [69, 2, [45, 53, 57]],
      [69, 1],
      [72, 1.5, [45, 53]],
      [71, 0.5],
      [69, 1],
      [67, 1.5, [48, 55, 60]],
      [69, 0.5],
      [67, 1],
      [64, 3, [48, 55]],
      [69, 2, [45, 53, 57]],
      [69, 1],
      [72, 1.5, [45, 53]],
      [71, 0.5],
      [69, 1],
      [67, 1.5, [48, 55, 60]],
      [69, 0.5],
      [67, 1],
      [64, 3, [48, 55]],
      [74, 2, [43, 50, 55]],
      [74, 1],
      [77, 1.5, [43, 53]],
      [74, 0.5],
      [71, 1],
      [72, 3, [48, 55, 60]],
      [76, 3, [48, 55]],
      [72, 1.5, [48, 55]],
      [67, 0.5],
      [64, 1],
      [67, 1.5, [43, 53]],
      [65, 0.5],
      [62, 1],
      [60, 5, [48, 52, 55]],
      [null, 3],
    ],
  },
  // O Tannenbaum / O Christmas Tree (F major, 3/4; 1 beat = 0.48s)
  {
    beatSec: 0.48,
    notes: [
      [60, 1],
      [65, 1.5, [41, 53, 57]],
      [65, 0.5],
      [65, 1],
      [67, 1, [48, 55]],
      [69, 1.5, [41, 53, 57]],
      [69, 0.5],
      [69, 2],
      [69, 0.5, [46, 53]],
      [67, 0.5],
      [69, 1],
      [70, 1, [46, 55]],
      [64, 1, [48, 55]],
      [67, 1],
      [65, 2, [41, 53, 57]],
      [60, 1],
      [65, 1.5, [41, 53, 57]],
      [65, 0.5],
      [65, 1],
      [67, 1, [48, 55]],
      [69, 1.5, [41, 53, 57]],
      [69, 0.5],
      [69, 2],
      [69, 0.5, [46, 53]],
      [67, 0.5],
      [69, 1],
      [70, 1, [46, 55]],
      [64, 1, [48, 55]],
      [67, 1],
      [65, 2, [41, 53, 57]],
      [72, 0.5, [41, 53]],
      [72, 0.5],
      [69, 1],
      [74, 2, [46, 53, 58]],
      [72, 0.5, [48, 55]],
      [72, 0.5],
      [70, 1],
      [70, 2, [43, 55, 58]],
      [70, 0.5, [48, 55]],
      [70, 0.5],
      [67, 1],
      [72, 2, [48, 55, 60]],
      [70, 0.5, [41, 53]],
      [70, 0.5],
      [69, 1],
      [69, 2, [41, 53, 57]],
      [60, 1],
      [65, 1.5, [41, 53, 57]],
      [65, 0.5],
      [65, 1],
      [67, 1, [48, 55]],
      [69, 1.5, [41, 53, 57]],
      [69, 0.5],
      [69, 2],
      [69, 0.5, [46, 53]],
      [67, 0.5],
      [69, 1],
      [70, 1, [46, 55]],
      [64, 1, [48, 55]],
      [67, 1],
      [65, 3, [41, 53, 57]],
      [null, 3],
    ],
  },
  // Greensleeves / What Child Is This (D minor, 6/8; 1 beat = 0.36s)
  {
    beatSec: 0.36,
    notes: [
      [62, 1],
      [65, 2, [50, 57]],
      [67, 1],
      [69, 1.5, [50, 57]],
      [71, 0.5],
      [69, 1],
      [67, 2, [48, 55]],
      [64, 1],
      [60, 1.5, [48, 55]],
      [62, 0.5],
      [64, 1],
      [65, 2, [50, 57]],
      [62, 1],
      [62, 1.5, [50, 57]],
      [61, 0.5],
      [62, 1],
      [64, 2, [45, 52]],
      [61, 1],
      [57, 2, [45, 52]],
      [62, 1],
      [65, 2, [50, 57]],
      [67, 1],
      [69, 1.5, [50, 57]],
      [71, 0.5],
      [69, 1],
      [67, 2, [48, 55]],
      [64, 1],
      [60, 1.5, [48, 55]],
      [62, 0.5],
      [64, 1],
      [65, 1.5, [50, 57]],
      [64, 0.5],
      [62, 1],
      [61, 1.5, [45, 52]],
      [59, 0.5],
      [61, 1],
      [62, 5, [50, 57, 62]],
      [null, 1],
      [72, 3, [48, 55, 60]],
      [72, 1.5],
      [71, 0.5],
      [69, 1],
      [67, 2, [48, 55]],
      [64, 1],
      [60, 1.5, [48, 55]],
      [62, 0.5],
      [64, 1],
      [65, 2, [50, 57]],
      [62, 1],
      [62, 1.5, [50, 57]],
      [61, 0.5],
      [62, 1],
      [64, 2, [45, 52]],
      [61, 1],
      [57, 3, [45, 52]],
      [72, 3, [48, 55, 60]],
      [72, 1.5],
      [71, 0.5],
      [69, 1],
      [67, 2, [48, 55]],
      [64, 1],
      [60, 1.5, [48, 55]],
      [62, 0.5],
      [64, 1],
      [65, 1.5, [50, 57]],
      [64, 0.5],
      [62, 1],
      [61, 1.5, [45, 52]],
      [59, 0.5],
      [61, 1],
      [62, 5, [50, 57, 62]],
      [null, 4],
    ],
  },
];

export function createHearthSound() {
  let ctx,
    noise,
    mix,
    roar,
    musicBus,
    musicGain,
    nextCrackle = 0,
    musicOn = true,
    pieceIndex = 0,
    noteIndex = 0,
    nextNoteTime = 0;
  const last = new Map();

  function setupMusicBus() {
    musicGain = ctx.createGain();
    musicGain.gain.value = musicOn ? 0.17 : 0;
    musicBus = ctx.createBiquadFilter();
    musicBus.type = "lowpass";
    musicBus.frequency.value = 2100;
    musicBus.Q.value = 0.5;
    musicBus.connect(musicGain).connect(mix);

    // Subtle warm room echo for the music box.
    if (typeof ctx.createDelay === "function") {
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.24;
      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = "lowpass";
      echoFilter.frequency.value = 1250;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.22;
      const wet = ctx.createGain();
      wet.gain.value = 0.24;
      musicBus.connect(delay);
      delay.connect(echoFilter);
      echoFilter.connect(feedback);
      feedback.connect(delay);
      echoFilter.connect(wet);
      wet.connect(musicGain);
    }
  }

  function scheduleVoice(midi, startTime, duration, level, harmonic) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, startTime);

    const release = Math.min(2.6, Math.max(0.45, duration * 1.45));
    const peak = Math.max(0.0001, level);
    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.014);
    env.gain.exponentialRampToValueAtTime(peak * 0.35, startTime + Math.min(duration * 0.65, 0.32));
    env.gain.exponentialRampToValueAtTime(0.00001, startTime + release);

    osc.connect(env).connect(musicBus);
    let overtone = null;
    let overGain = null;
    if (harmonic > 0) {
      overtone = ctx.createOscillator();
      overGain = ctx.createGain();
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(hz * 2, startTime);
      overGain.gain.setValueAtTime(0.00001, startTime);
      overGain.gain.linearRampToValueAtTime(peak * harmonic, startTime + 0.008);
      overGain.gain.exponentialRampToValueAtTime(0.00001, startTime + Math.min(0.45, release * 0.45));
      overtone.connect(overGain).connect(musicBus);
      overtone.start(startTime);
      overtone.stop(startTime + Math.min(0.5, release * 0.5) + 0.02);
    }
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
      if (overtone) overtone.disconnect();
      if (overGain) overGain.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + release + 0.03);
  }

  function stepMusic() {
    if (!ctx || !musicBus || ctx.state !== "running" || !musicOn) return;
    const now = ctx.currentTime;
    if (nextNoteTime < now - 0.1 || nextNoteTime === 0) nextNoteTime = now + 0.06;
    while (nextNoteTime < now + 0.18) {
      const piece = HOLIDAY_SUITE[pieceIndex];
      const [midi, beats, chord] = piece.notes[noteIndex];
      const dur = beats * piece.beatSec;
      if (midi !== null) scheduleVoice(midi, nextNoteTime, dur, 0.28, 0.18);
      if (chord) {
        const chordDur = Math.max(dur, piece.beatSec * 2.5);
        for (let i = 0; i < chord.length; i++) {
          scheduleVoice(chord[i], nextNoteTime + i * 0.028, chordDur, 0.095, 0.04);
        }
      }
      nextNoteTime += dur;
      noteIndex++;
      if (noteIndex >= piece.notes.length) {
        noteIndex = 0;
        pieceIndex = (pieceIndex + 1) % HOLIDAY_SUITE.length;
      }
    }
  }

  function wake() {
    if (!globalThis.AudioContext) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        mix = ctx.createDynamicsCompressor();
        mix.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const bed = ctx.createBufferSource(),
          low = ctx.createBiquadFilter();
        bed.buffer = noise;
        bed.loop = true;
        low.frequency.value = 340;
        roar = ctx.createGain();
        roar.gain.value = 0;
        bed.connect(low).connect(roar).connect(mix);
        bed.start();
        setupMusicBus();
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional; the scene still works. */
    }
  }

  function pulse(hz, duration, gain, delay = 0, tone = false, attack = 0.003) {
    const t = ctx.currentTime + delay,
      env = ctx.createGain();
    const source = tone ? ctx.createOscillator() : ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    hz *= 0.87 + Math.random() * 0.26;
    if (tone) {
      source.type = "triangle";
      source.frequency.setValueAtTime(hz, t);
      source.frequency.exponentialRampToValueAtTime(hz * 0.58, t + duration);
    } else source.buffer = noise;
    filter.type = tone ? "lowpass" : "bandpass";
    filter.frequency.value = tone ? hz * 4 : hz;
    env.gain.setValueAtTime(0.00001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    source.connect(filter).connect(env).connect(mix);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      env.disconnect();
    };
    if (tone) source.start(t);
    else source.start(t, Math.random());
    source.stop(t + duration);
  }

  function play(type) {
    if (!mix || ctx.state !== "running") return;
    const t = ctx.currentTime;
    if (t - (last.get(type) ?? -Infinity) < (type === "hiss" ? 0.55 : 0.18)) return;
    last.set(type, t);
    switch (type) {
      case "impact":
        pulse(115, 0.21, 0.23, 0, true);
        pulse(780, 0.06, 0.16);
        break;
      case "split":
        pulse(2200, 0.035, 0.32);
        pulse(170, 0.15, 0.21, 0.04, true);
        break;
      case "hiss":
        pulse(3900, 0.78, 0.24, 0, false, 0.045);
        break;
      case "boil":
        for (let i = 0; i < 6; i++) pulse(720 + i * 80, 0.07, 0.065, i * 0.09, true);
        break;
      case "strike":
        pulse(3100, 0.13, 0.23);
        pulse(770, 0.2, 0.14, 0.08);
        break;
      case "ignite":
      case "floor":
        pulse(510, 0.45, 0.25, 0, false, 0.045);
        break;
      case "fling":
        pulse(820, 0.23, 0.14, 0, false, 0.055);
        break;
      case "bark":
        for (let i = 0; i < 4; i++) pulse(3300, 0.035, 0.13, i * 0.045 * Math.random());
        break;
      case "wood":
        pulse(1100, 0.06, 0.15);
        pulse(350, 0.08, 0.08, 0.03, true);
        break;
      case "pour":
        pulse(1450, 0.35, 0.1, 0, false, 0.035);
        break;
    }
  }

  function setMusicEnabled(enabled) {
    musicOn = Boolean(enabled);
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(musicOn ? 0.17 : 0, ctx.currentTime, 0.12);
      if (musicOn && ctx.state === "running") {
        nextNoteTime = Math.max(nextNoteTime, ctx.currentTime + 0.05);
        stepMusic();
      }
    }
    return musicOn;
  }

  return {
    wake,
    play,
    pause() {
      if (ctx) ctx.suspend().catch(() => {});
    },
    musicEnabled: () => musicOn,
    setMusicEnabled,
    isRunning: () => Boolean(ctx && ctx.state === "running"),
    tick(events, state) {
      if (!roar || ctx.state !== "running") return;
      const intensity = state.burning || state.floor ? Math.min(1, state.output + state.floor * 0.06) : 0;
      roar.gain.setTargetAtTime(0.36 * intensity, ctx.currentTime, 0.18);
      for (const event of events) play(event.type);
      if (intensity > 0.015 && ctx.currentTime >= nextCrackle) {
        play(state.barkBurning && Math.random() < 0.7 ? "bark" : "wood");
        nextCrackle = ctx.currentTime + (0.25 + Math.random() * 0.8) / Math.max(0.25, intensity);
      }
      stepMusic();
    },
  };
}
