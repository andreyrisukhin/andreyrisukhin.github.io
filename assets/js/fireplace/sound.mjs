// Hearth fire audio + spatialized vintage tabletop radio playing our Web Audio
// renders of real seasonal pieces (18 ground-truth MusicXML / MIDI scores across
// Christmas, Halloween, Valentine's Day, and the 4th of July).

import { SONG_SCORES } from "./song-scores.mjs";

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function decodePiece(id) {
  const raw = SONG_SCORES[id];
  if (!raw) throw new Error(`Missing song score: ${id}`);
  const ev = raw.events;
  const notes = [];
  for (let i = 0; i < ev.length; i += 4) {
    notes.push([ev[i] / 100, ev[i + 1] / 100, ev[i + 2], ev[i + 3]]);
  }
  return Object.freeze({
    id,
    title: raw.title,
    style: raw.style,
    bpm: raw.bpm,
    loopSec: raw.loopSec,
    notes: Object.freeze(notes),
  });
}

const PIECES = Object.freeze(Object.fromEntries(Object.keys(SONG_SCORES).map((id) => [id, decodePiece(id)])));

const ZONE_NAMES = {
  elvis: "Hearth",
  fire: "Firebox",
  classical: "Window",
  lullaby: "Corner",
};

const VALID_HOLIDAYS = new Set(["dec", "oct", "feb", "jul"]);

const ELVIS_CHRISTMAS = [PIECES["dec-blue-christmas"], PIECES["dec-silent-night"]];
const ELVIS_HALLOWEEN = [PIECES["oct-this-is-halloween"]];
const ELVIS_VALENTINE = [PIECES["feb-dont-speak"], PIECES["feb-weight-of-love"]];
const ELVIS_SUMMER = [PIECES["jul-stars-and-stripes"]];

const FIRE_BY_HOLIDAY = {
  dec: [PIECES["dec-jingle-bell-rock"]],
  oct: [PIECES["oct-mountain-king"]],
  feb: [PIECES["feb-burning-love"]],
  jul: [PIECES["jul-yankee-doodle"]],
};

const CLASSICAL_BY_HOLIDAY = {
  dec: [PIECES["dec-carol-of-the-bells"]],
  oct: [PIECES["oct-into-the-unknown"]],
  feb: [PIECES["feb-clair-de-lune"]],
  jul: [PIECES["jul-america-beautiful"]],
};

const LULLABY_BY_HOLIDAY = {
  dec: [PIECES["dec-greensleeves"]],
  oct: [PIECES["oct-danse-macabre"]],
  feb: [PIECES["feb-cant-help-falling"]],
  jul: [PIECES["jul-shenandoah"]],
};

export function getRadioSuite(zone, holiday) {
  if (zone === "fire") return FIRE_BY_HOLIDAY[holiday] || FIRE_BY_HOLIDAY.dec;
  if (zone === "classical") return CLASSICAL_BY_HOLIDAY[holiday] || CLASSICAL_BY_HOLIDAY.dec;
  if (zone === "lullaby") return LULLABY_BY_HOLIDAY[holiday] || LULLABY_BY_HOLIDAY.dec;
  if (holiday === "oct") return ELVIS_HALLOWEEN;
  if (holiday === "feb") return ELVIS_VALENTINE;
  if (holiday === "jul") return ELVIS_SUMMER;
  return ELVIS_CHRISTMAS;
}

const getSuite = getRadioSuite;

// Individually decorated cassette tapes per season and song — each maps directly
// to one piece in the radio suites and carries its own shell, label, stripe, and motif.
export const CASSETTES = Object.freeze([
  // --- DEC 25 · Christmas (5 tapes) ---
  {
    id: "dec-blue-christmas",
    holiday: "dec",
    title: "Blue Christmas",
    zone: "elvis",
    pieceIndex: 0,
    shell: [66, 98, 138],
    label: [232, 238, 244],
    stripe: [58, 114, 168],
    accent: [242, 206, 108],
    pattern: "stripes",
    motif: "snowflake",
  },
  {
    id: "dec-silent-night",
    holiday: "dec",
    title: "Silent Night",
    zone: "elvis",
    pieceIndex: 1,
    shell: [44, 78, 52],
    label: [240, 232, 210],
    stripe: [34, 58, 92],
    accent: [246, 214, 118],
    pattern: "stars",
    motif: "star",
  },
  {
    id: "dec-jingle-bell-rock",
    holiday: "dec",
    title: "Jingle Bell Rock",
    zone: "fire",
    pieceIndex: 0,
    shell: [164, 52, 40],
    label: [246, 224, 174],
    stripe: [224, 116, 38],
    accent: [255, 224, 102],
    pattern: "chevron",
    motif: "flame",
  },
  {
    id: "dec-carol-of-the-bells",
    holiday: "dec",
    title: "Carol of the Bells",
    zone: "classical",
    pieceIndex: 0,
    shell: [86, 106, 132],
    label: [238, 234, 222],
    stripe: [128, 156, 186],
    accent: [64, 92, 132],
    pattern: "plaid",
    motif: "icicle",
  },
  {
    id: "dec-greensleeves",
    holiday: "dec",
    title: "Greensleeves",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [204, 190, 160],
    label: [244, 236, 218],
    stripe: [56, 98, 58],
    accent: [192, 54, 48],
    pattern: "dots",
    motif: "holly",
  },

  // --- OCT 31 · Halloween (4 tapes) ---
  {
    id: "oct-this-is-halloween",
    holiday: "oct",
    title: "This Is Halloween",
    zone: "elvis",
    pieceIndex: 0,
    shell: [84, 54, 112],
    label: [234, 224, 206],
    stripe: [54, 36, 78],
    accent: [246, 204, 104],
    pattern: "stripes",
    motif: "pumpkin",
  },
  {
    id: "oct-mountain-king",
    holiday: "oct",
    title: "Hall of the Mountain King",
    zone: "fire",
    pieceIndex: 0,
    shell: [204, 98, 30],
    label: [52, 40, 48],
    stripe: [236, 132, 38],
    accent: [255, 220, 96],
    pattern: "chevron",
    motif: "lightning",
  },
  {
    id: "oct-into-the-unknown",
    holiday: "oct",
    title: "Into the Unknown (OTGW)",
    zone: "classical",
    pieceIndex: 0,
    shell: [132, 74, 42],
    label: [238, 222, 192],
    stripe: [76, 96, 62],
    accent: [212, 92, 42],
    pattern: "plaid",
    motif: "leaf",
  },
  {
    id: "oct-danse-macabre",
    holiday: "oct",
    title: "Danse Macabre",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [216, 202, 174],
    label: [66, 46, 86],
    stripe: [122, 86, 152],
    accent: [255, 214, 96],
    pattern: "stars",
    motif: "moon",
  },

  // --- FEB 14 · Valentine's Day (5 tapes) ---
  {
    id: "feb-dont-speak",
    holiday: "feb",
    title: "Don't Speak",
    zone: "elvis",
    pieceIndex: 0,
    shell: [68, 56, 108],
    label: [244, 228, 224],
    stripe: [188, 86, 112],
    accent: [198, 52, 76],
    pattern: "diagonal",
    motif: "cracked",
  },
  {
    id: "feb-weight-of-love",
    holiday: "feb",
    title: "Weight of Love",
    zone: "elvis",
    pieceIndex: 1,
    shell: [152, 54, 76],
    label: [244, 232, 214],
    stripe: [118, 36, 56],
    accent: [224, 62, 86],
    pattern: "stripes",
    motif: "heart",
  },
  {
    id: "feb-burning-love",
    holiday: "feb",
    title: "Burning Love",
    zone: "fire",
    pieceIndex: 0,
    shell: [188, 46, 54],
    label: [248, 226, 182],
    stripe: [232, 112, 42],
    accent: [255, 214, 92],
    pattern: "chevron",
    motif: "fireheart",
  },
  {
    id: "feb-clair-de-lune",
    holiday: "feb",
    title: "Clair de Lune",
    zone: "classical",
    pieceIndex: 0,
    shell: [206, 146, 162],
    label: [242, 234, 236],
    stripe: [108, 72, 132],
    accent: [246, 226, 152],
    pattern: "stars",
    motif: "crescent",
  },
  {
    id: "feb-cant-help-falling",
    holiday: "feb",
    title: "Can't Help Falling in Love",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [126, 68, 52],
    label: [246, 224, 226],
    stripe: [184, 72, 92],
    accent: [76, 128, 72],
    pattern: "dots",
    motif: "rose",
  },

  // --- JUL 04 · 4th of July (4 tapes) ---
  {
    id: "jul-stars-and-stripes",
    holiday: "jul",
    title: "Stars and Stripes Forever",
    zone: "elvis",
    pieceIndex: 0,
    shell: [42, 68, 124],
    label: [244, 238, 222],
    stripe: [184, 48, 44],
    accent: [248, 212, 98],
    pattern: "stripes",
    motif: "star",
  },
  {
    id: "jul-yankee-doodle",
    holiday: "jul",
    title: "Yankee Doodle",
    zone: "fire",
    pieceIndex: 0,
    shell: [194, 142, 56],
    label: [244, 236, 218],
    stripe: [192, 52, 46],
    accent: [44, 76, 138],
    pattern: "stars",
    motif: "burst",
  },
  {
    id: "jul-america-beautiful",
    holiday: "jul",
    title: "America the Beautiful",
    zone: "classical",
    pieceIndex: 0,
    shell: [84, 114, 146],
    label: [242, 236, 216],
    stripe: [198, 152, 66],
    accent: [250, 224, 132],
    pattern: "plaid",
    motif: "sun",
  },
  {
    id: "jul-shenandoah",
    holiday: "jul",
    title: "Shenandoah",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [148, 102, 54],
    label: [44, 68, 50],
    stripe: [76, 112, 74],
    accent: [255, 232, 118],
    pattern: "dots",
    motif: "wave",
  },
]);

export function getCassettesForHoliday(holiday) {
  const list = CASSETTES.filter((tape) => tape.holiday === holiday);
  return list.length ? list : CASSETTES.filter((tape) => tape.holiday === "dec");
}

export function getCassetteById(id) {
  if (!id) return null;
  return CASSETTES.find((tape) => tape.id === id) || null;
}

export function getCassettePiece(id) {
  const tape = getCassetteById(id);
  if (!tape) return null;
  const suite = getRadioSuite(tape.zone, tape.holiday);
  return suite[tape.pieceIndex] || suite[0] || null;
}

function makeTubeCurve(drive = 1.2) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

// Shared polyphonic voice scheduler used by both the live tabletop radio and
// OfflineAudioContext verification renders. Every note starts dead-on pitch.
function scheduleVoiceOnBus(ctx, dest, style, midi, startTime, duration, role, register) {
  const hz = MIDI_TO_HZ(midi);
  const gate = Math.max(0.045, Math.min(duration * 0.94, 3.2));
  const endTime = startTime + gate;

  if (role === 2) {
    // Bass / left-hand low register
    const slap = style === "fire" || style === "march";
    const bellBass = style === "lullaby";
    const level = bellBass ? 0.14 : slap ? 0.22 : 0.19;
    const attack = 0.01;
    const release = Math.min(0.055, Math.max(0.016, gate * 0.2));
    const sustainEnd = Math.max(startTime + attack + 0.008, endTime - release);

    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = bellBass ? "sine" : "triangle";
    osc.frequency.setValueAtTime(hz, startTime);
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(slap ? 680 : bellBass ? 920 : 540, startTime);
    lp.frequency.exponentialRampToValueAtTime(260, endTime);

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.exponentialRampToValueAtTime(level * 0.45, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(lp).connect(env).connect(dest);
    if (register) register([osc], env, [osc, lp, env], startTime);
    osc.start(startTime);
    osc.stop(endTime + 0.01);
    return;
  }

  if (style === "lullaby") {
    // Crystalline celesta / music-box chime
    const level = role === 0 ? 0.24 : 0.11;
    const attack = 0.005;
    const release = Math.min(0.075, Math.max(0.018, gate * 0.22));
    const sustainEnd = Math.max(startTime + attack + 0.008, endTime - release);

    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const overGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, startTime);
    over.type = "sine";
    over.frequency.setValueAtTime(hz * 3.0, startTime);
    overGain.gain.setValueAtTime(role === 0 ? 0.13 : 0.06, startTime);
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(0.24, gate));

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.exponentialRampToValueAtTime(level * 0.36, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(env);
    over.connect(overGain).connect(env);
    env.connect(dest);
    if (register) register([osc, over], env, [osc, over, overGain, env], startTime);
    osc.start(startTime);
    over.start(startTime);
    osc.stop(endTime + 0.01);
    over.stop(endTime + 0.01);
    return;
  }

  if (style === "march") {
    // Bright cornet / parlor brass lead + warm reed harmony
    const isLead = role === 0;
    const level = isLead ? 0.22 : 0.105;
    const attack = Math.min(0.014, gate * 0.2);
    const release = Math.min(0.04, Math.max(0.014, gate * 0.18));
    const sustainEnd = Math.max(startTime + attack + 0.005, endTime - release);

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = isLead ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(hz, startTime);
    harm.type = "sine";
    harm.frequency.setValueAtTime(hz * 2, startTime);
    harmGain.gain.value = isLead ? 0.2 : 0.08;

    lp.type = "lowpass";
    lp.frequency.setValueAtTime(isLead ? 1200 : 950, startTime);
    lp.frequency.linearRampToValueAtTime(isLead ? 2450 : 1450, startTime + Math.min(0.03, gate * 0.3));
    lp.frequency.exponentialRampToValueAtTime(isLead ? 1650 : 1050, endTime);
    lp.Q.value = isLead ? 1.3 : 0.8;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.linearRampToValueAtTime(level * 0.82, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(lp);
    harm.connect(harmGain).connect(lp);
    lp.connect(env).connect(dest);
    if (register) register([osc, harm], env, [osc, harm, harmGain, lp, env], startTime);
    osc.start(startTime);
    harm.start(startTime);
    osc.stop(endTime + 0.01);
    harm.stop(endTime + 0.01);
    return;
  }

  if (style === "fire") {
    // Crisp plucked acoustic / rockabilly electric guitar
    const isLead = role === 0;
    const level = isLead ? 0.23 : 0.11;
    const attack = 0.006;
    const release = Math.min(0.045, Math.max(0.016, gate * 0.2));
    const sustainEnd = Math.max(startTime + attack + 0.008, endTime - release);

    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = isLead ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(hz, startTime);
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(isLead ? 2800 : 1900, startTime);
    lp.frequency.exponentialRampToValueAtTime(isLead ? 1050 : 760, endTime);
    lp.Q.value = isLead ? 1.4 : 0.9;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.exponentialRampToValueAtTime(level * 0.38, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(lp).connect(env).connect(dest);
    if (register) register([osc], env, [osc, lp, env], startTime);
    osc.start(startTime);
    osc.stop(endTime + 0.01);
    return;
  }

  if (style === "classical") {
    // Expressive parlor piano / chamber strings
    const isLead = role === 0;
    const level = isLead ? 0.23 : 0.115;
    const attack = Math.min(0.014, gate * 0.2);
    const release = Math.min(0.06, Math.max(0.018, gate * 0.2));
    const sustainEnd = Math.max(startTime + attack + 0.008, endTime - release);

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const o2Gain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();

    o1.type = "triangle";
    o2.type = isLead ? "sawtooth" : "sine";
    o1.frequency.setValueAtTime(hz, startTime);
    o2.frequency.setValueAtTime(isLead ? hz * 1.001 : hz * 2, startTime);
    o2Gain.gain.value = isLead ? 0.26 : 0.12;

    lp.type = "lowpass";
    lp.frequency.setValueAtTime(isLead ? 2350 : 1650, startTime);
    lp.frequency.exponentialRampToValueAtTime(isLead ? 1250 : 920, endTime);
    lp.Q.value = 0.8;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.exponentialRampToValueAtTime(level * 0.44, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    o1.connect(lp);
    o2.connect(o2Gain).connect(lp);
    lp.connect(env).connect(dest);
    if (register) register([o1, o2], env, [o1, o2, o2Gain, lp, env], startTime);
    o1.start(startTime);
    o2.start(startTime);
    o1.stop(endTime + 0.01);
    o2.stop(endTime + 0.01);
    return;
  }

  // Default: "elvis" / "rock" — warm vintage electric piano / tabletop tube radio
  const isLead = role === 0;
  const level = isLead ? 0.24 : 0.115;
  const attack = Math.min(0.012, gate * 0.2);
  const release = Math.min(0.055, Math.max(0.018, gate * 0.2));
  const sustainEnd = Math.max(startTime + attack + 0.008, endTime - release);

  const main = ctx.createOscillator();
  const over = ctx.createOscillator();
  const overGain = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  const env = ctx.createGain();

  main.type = style === "rock" && isLead ? "sawtooth" : "triangle";
  over.type = "sine";
  main.frequency.setValueAtTime(hz, startTime);
  over.frequency.setValueAtTime(hz * 2, startTime);
  overGain.gain.value = isLead ? 0.24 : 0.1;

  lp.type = "lowpass";
  lp.frequency.setValueAtTime(isLead ? 2400 : 1650, startTime);
  lp.frequency.exponentialRampToValueAtTime(isLead ? 1200 : 880, endTime);
  lp.Q.value = 0.9;

  env.gain.setValueAtTime(0.00001, startTime);
  env.gain.linearRampToValueAtTime(level, startTime + attack);
  env.gain.exponentialRampToValueAtTime(level * 0.45, sustainEnd);
  env.gain.exponentialRampToValueAtTime(0.00001, endTime);

  main.connect(lp);
  over.connect(overGain).connect(lp);
  lp.connect(env).connect(dest);
  if (register) register([main, over], env, [main, over, overGain, lp, env], startTime);
  main.start(startTime);
  over.start(startTime);
  main.stop(endTime + 0.01);
  over.stop(endTime + 0.01);
}

// Schedule a complete piece onto any Web Audio context (including OfflineAudioContext)
// using the exact tabletop-radio bus and voice engine for verification renders.
export function renderPieceToContext(ctx, dest, piece, maxSec = piece.loopSec) {
  const bus = ctx.createBiquadFilter();
  bus.type = "lowpass";
  bus.frequency.value = 3200;
  bus.Q.value = 0.55;
  bus.connect(dest);
  for (const [startSec, durSec, midi, role] of piece.notes) {
    if (startSec >= maxSec) break;
    scheduleVoiceOnBus(ctx, bus, piece.style, midi, startSec, Math.min(durSec, maxSec - startSec + 0.1), role, null);
  }
}

export function createHearthSound() {
  let ctx,
    noise,
    mix,
    roar,
    musicBus,
    musicDryOut,
    musicGain,
    musicPanner,
    delayNodes = [],
    nextCrackle = 0,
    musicOn = true,
    radioPan = 0,
    radioZone = "elvis",
    radioHoliday = "dec",
    activeTapeId = null,
    pieceIndex = 0,
    eventCursor = 0,
    pieceStartTime = 0,
    pausedOffsetSec = 0,
    lastBeatAt = 0,
    beatStrength = 0;
  const last = new Map();
  const activeVoices = new Set();

  function registerVoice(sources, env, nodes, startTime = 0) {
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      activeVoices.delete(voice);
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          /* Ignore already-disconnected nodes. */
        }
      }
    };
    const voice = {
      stop(now, fadeSec = 0.015) {
        if (cleaned) return;
        activeVoices.delete(voice);
        const notStartedYet = startTime > now;
        const stopAt = notStartedYet ? now : now + fadeSec + 0.004;
        if (env && env.gain) {
          try {
            if (typeof env.gain.cancelScheduledValues === "function") env.gain.cancelScheduledValues(now);
            if (notStartedYet) {
              env.gain.setValueAtTime(0.00001, now);
            } else {
              const cur = Math.max(0.00001, Number.isFinite(env.gain.value) ? env.gain.value : 0.00001);
              env.gain.setValueAtTime(cur, now);
              env.gain.linearRampToValueAtTime(0.00001, now + fadeSec);
            }
          } catch {
            /* Ignore param ramp errors on ended voices. */
          }
        }
        for (const src of sources) {
          if (!src) continue;
          try {
            src.stop(stopAt);
          } catch {
            /* Ignore already-stopped sources. */
          }
        }
        if (notStartedYet) cleanup();
      },
    };
    activeVoices.add(voice);
    if (sources[0]) sources[0].onended = cleanup;
    return voice;
  }

  function clearDelays() {
    for (const node of delayNodes) {
      try {
        node.disconnect();
      } catch {
        /* Ignore already-disconnected nodes. */
      }
    }
    delayNodes = [];
  }

  function ensureDelays() {
    if (delayNodes.length || !ctx || !musicDryOut || !musicGain || typeof ctx.createDelay !== "function") return;
    // Subtle vintage tabletop-radio room sheen — low enough that note clarity stays crisp.
    const slap = ctx.createDelay(0.5);
    slap.delayTime.value = 0.112;
    const slapFilter = ctx.createBiquadFilter();
    slapFilter.type = "lowpass";
    slapFilter.frequency.value = 1500;
    const slapFeedback = ctx.createGain();
    slapFeedback.gain.value = 0.05;
    const slapWet = ctx.createGain();
    slapWet.gain.value = 0.055;
    musicDryOut.connect(slap);
    slap.connect(slapFilter);
    slapFilter.connect(slapFeedback);
    slapFeedback.connect(slap);
    slapFilter.connect(slapWet);
    slapWet.connect(musicGain);

    const room = ctx.createDelay(0.6);
    room.delayTime.value = 0.27;
    const roomFilter = ctx.createBiquadFilter();
    roomFilter.type = "lowpass";
    roomFilter.frequency.value = 980;
    const roomFeedback = ctx.createGain();
    roomFeedback.gain.value = 0.04;
    const roomWet = ctx.createGain();
    roomWet.gain.value = 0.05;
    musicDryOut.connect(room);
    room.connect(roomFilter);
    roomFilter.connect(roomFeedback);
    roomFeedback.connect(room);
    roomFilter.connect(roomWet);
    roomWet.connect(musicGain);

    delayNodes = [slap, slapFilter, slapFeedback, slapWet, room, roomFilter, roomFeedback, roomWet];
  }

  function stopMusicVoices(fadeSec = 0.015, { preservePosition = false } = {}) {
    if (preservePosition && ctx && pieceStartTime > 0) {
      const suite = activeSuite();
      const piece = suite[pieceIndex] || suite[0];
      const elapsed = ctx.currentTime - pieceStartTime;
      pausedOffsetSec = piece && elapsed > 0 && elapsed < piece.loopSec ? elapsed : 0;
    } else if (!preservePosition) {
      pausedOffsetSec = 0;
      eventCursor = 0;
    }
    lastBeatAt = 0;
    beatStrength = 0;
    pieceStartTime = 0;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const voice of [...activeVoices]) voice.stop(now, fadeSec);
    activeVoices.clear();
    clearDelays();
    if (musicGain && musicGain.gain) {
      if (typeof musicGain.gain.cancelScheduledValues === "function") musicGain.gain.cancelScheduledValues(now);
      const cur = Number.isFinite(musicGain.gain.value) ? musicGain.gain.value : 0;
      musicGain.gain.setValueAtTime(cur, now);
      musicGain.gain.linearRampToValueAtTime(0, now + fadeSec);
    }
  }

  function setupMusicBus() {
    musicGain = ctx.createGain();
    musicGain.gain.value = musicOn ? 0.24 : 0;

    musicBus = ctx.createBiquadFilter();
    musicBus.type = "lowpass";
    musicBus.frequency.value = 3200;
    musicBus.Q.value = 0.55;

    let dryOut = musicBus;
    if (typeof ctx.createWaveShaper === "function") {
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeTubeCurve(1.2);
      musicBus.connect(shaper);
      dryOut = shaper;
    }
    musicDryOut = dryOut;

    let finalOut = mix;
    if (typeof ctx.createStereoPanner === "function") {
      musicPanner = ctx.createStereoPanner();
      musicPanner.pan.value = radioPan;
      musicPanner.connect(mix);
      finalOut = musicPanner;
    }
    dryOut.connect(musicGain).connect(finalOut);
    if (musicOn) ensureDelays();
  }

  function activeSuite() {
    const tapePiece = activeTapeId ? getCassettePiece(activeTapeId) : null;
    return tapePiece ? [tapePiece] : getSuite(radioZone, radioHoliday);
  }

  function stepMusic() {
    if (!ctx || !musicBus || ctx.state !== "running" || !musicOn) return;
    const now = ctx.currentTime;
    const horizon = now + 0.22;

    const suite = activeSuite();
    if (pieceIndex >= suite.length) pieceIndex = 0;

    if (pieceStartTime === 0) {
      const piece = suite[pieceIndex];
      const resumeAt = pausedOffsetSec > 0 && pausedOffsetSec < piece.loopSec ? pausedOffsetSec : 0;
      pieceStartTime = now + 0.04 - resumeAt;
      pausedOffsetSec = 0;
      eventCursor = 0;
      if (resumeAt > 0) {
        while (eventCursor < piece.notes.length && piece.notes[eventCursor][0] < resumeAt - 0.02) {
          eventCursor++;
        }
      }
    } else if (pieceStartTime + suite[pieceIndex].loopSec < now - 1.5) {
      // Recover cleanly after an extreme main-thread stall without blasting missed notes.
      pieceStartTime = now + 0.04;
      eventCursor = 0;
    }

    let safety = 0;
    while (safety++ < 128) {
      const piece = suite[pieceIndex];
      const notes = piece.notes;
      const minBeatGap = (60 / Math.max(55, piece.bpm)) * 0.72;

      while (eventCursor < notes.length) {
        const [startSec, durSec, midi, role] = notes[eventCursor];
        const when = pieceStartTime + startSec;
        if (when >= horizon) return;
        if (when >= now - 0.12) {
          scheduleVoiceOnBus(ctx, musicBus, piece.style, midi, Math.max(now, when), durSec, role, registerVoice);
          if ((role === 0 || role === 2) && when - lastBeatAt >= minBeatGap) {
            lastBeatAt = when;
            beatStrength = role === 2 ? 0.88 : 0.72;
          }
        }
        eventCursor++;
      }

      const loopEnd = pieceStartTime + piece.loopSec;
      if (loopEnd >= horizon) return;
      pieceStartTime = Math.max(now + 0.02, loopEnd);
      eventCursor = 0;
      pieceIndex = (pieceIndex + 1) % suite.length;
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
      const wasSuspended = ctx.state !== "running";
      if (wasSuspended) ctx.resume().catch(() => {});
      if (musicOn && musicGain && (wasSuspended || !delayNodes.length)) {
        ensureDelays();
        const now = ctx.currentTime;
        if (typeof musicGain.gain.cancelScheduledValues === "function") musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setValueAtTime(Number.isFinite(musicGain.gain.value) ? musicGain.gain.value : 0, now);
        musicGain.gain.linearRampToValueAtTime(0.24, now + 0.025);
      }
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
    if (t - (last.get(type) ?? -Infinity) < (type === "hiss" ? 0.55 : 0.14)) return;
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
      case "tune":
        pulse(1900, 0.09, 0.12, 0, false, 0.01);
        pulse(3400, 0.07, 0.07, 0.04, false, 0.01);
        break;
      case "page":
        pulse(2400, 0.08, 0.11, 0, false, 0.008);
        break;
      case "cassette_in":
        pulse(1950, 0.04, 0.18, 0, false, 0.004);
        pulse(280, 0.09, 0.2, 0.045, true, 0.005);
        pulse(1350, 0.05, 0.14, 0.065, false, 0.004);
        break;
      case "cassette_out":
        pulse(420, 0.06, 0.16, 0, true, 0.004);
        pulse(2350, 0.05, 0.13, 0.03, false, 0.004);
        break;
    }
  }

  function setMusicEnabled(enabled) {
    const next = Boolean(enabled);
    musicOn = next;
    if (!next) {
      stopMusicVoices(0.015);
    } else if (musicGain && ctx) {
      ensureDelays();
      const now = ctx.currentTime;
      if (typeof musicGain.gain.cancelScheduledValues === "function") musicGain.gain.cancelScheduledValues(now);
      const cur = Number.isFinite(musicGain.gain.value) ? musicGain.gain.value : 0;
      musicGain.gain.setValueAtTime(cur, now);
      musicGain.gain.linearRampToValueAtTime(0.24, now + 0.025);
      if (ctx.state === "running") {
        pieceStartTime = now + 0.03;
        eventCursor = 0;
        stepMusic();
      }
    }
    return musicOn;
  }

  function nowPlaying() {
    const suite = activeSuite();
    const idx = pieceIndex < suite.length ? pieceIndex : 0;
    const piece = suite[idx] || suite[0];
    if (activeTapeId) {
      const tape = getCassetteById(activeTapeId);
      if (tape) {
        return {
          mode: "tape",
          zone: radioZone,
          zoneName: ZONE_NAMES[radioZone] || "Hearth",
          holiday: radioHoliday,
          tapeId: tape.id,
          title: tape.title,
          trackNumber: 1,
          trackCount: 1,
          durationSec: piece ? piece.loopSec : 0,
        };
      }
    }
    return {
      mode: "am",
      zone: radioZone,
      zoneName: ZONE_NAMES[radioZone] || "Hearth",
      holiday: radioHoliday,
      tapeId: null,
      title: piece ? piece.title : "Blue Christmas",
      trackNumber: idx + 1,
      trackCount: suite.length,
      durationSec: piece ? piece.loopSec : 0,
    };
  }

  function currentStationLabel() {
    const info = nowPlaying();
    if (info.mode === "tape") return `Tape: ${info.title}`;
    const trackSuffix = info.trackCount > 1 ? ` (${info.trackNumber}/${info.trackCount})` : "";
    return `AM ${info.zoneName} · ${info.title}${trackSuffix}`;
  }

  function setRadioState({ pan, zone, holiday, tapeId } = {}) {
    if (typeof pan === "number" && Number.isFinite(pan)) {
      radioPan = Math.max(-0.95, Math.min(0.95, pan));
      if (musicPanner && ctx) {
        musicPanner.pan.setTargetAtTime(radioPan, ctx.currentTime, 0.05);
      }
    }
    let changed = false;
    let tapeChanged = false;
    if (zone && ZONE_NAMES[zone] && zone !== radioZone) {
      radioZone = zone;
      if (!activeTapeId) changed = true;
    }
    if (holiday && VALID_HOLIDAYS.has(holiday) && holiday !== radioHoliday) {
      radioHoliday = holiday;
      const loaded = getCassetteById(activeTapeId);
      if (loaded && loaded.holiday !== holiday) activeTapeId = null;
      changed = true;
    }
    if (tapeId !== undefined) {
      const nextId = tapeId ? getCassetteById(tapeId)?.id || null : null;
      if (nextId !== activeTapeId) {
        activeTapeId = nextId;
        changed = true;
        tapeChanged = true;
      }
    }
    if (changed) {
      pieceIndex = 0;
      eventCursor = 0;
      stopMusicVoices(0.015);
      if (musicOn && musicGain && ctx) {
        ensureDelays();
        const now = ctx.currentTime;
        musicGain.gain.setValueAtTime(0, now + 0.016);
        musicGain.gain.linearRampToValueAtTime(0.24, now + 0.04);
        if (ctx.state === "running") {
          pieceStartTime = now + 0.05;
          if (!tapeChanged) play("tune");
        }
      }
    }
    return currentStationLabel();
  }

  function musicPulse() {
    if (!musicOn) return 0;
    if (ctx && ctx.state === "running") {
      const elapsed = Math.max(0, ctx.currentTime - lastBeatAt);
      return Math.max(0, beatStrength * Math.exp(-elapsed * 8.5));
    }
    return 0;
  }

  return {
    wake,
    play,
    pause() {
      stopMusicVoices(0.01, { preservePosition: true });
      if (ctx) ctx.suspend().catch(() => {});
    },
    musicEnabled: () => musicOn,
    setMusicEnabled,
    setRadioState,
    activeTapeId: () => activeTapeId,
    nowPlaying,
    radioStationLabel: currentStationLabel,
    musicPulse,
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
