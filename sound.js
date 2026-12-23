import { woods, woodResponse } from "./balance.js";
import { isASMR, preference } from "./profile.js";
const rand = Math.random,
  tau = Math.PI * 2;
let ac, bus, send, noise, master, workGain, ambienceGain;
let wind,
  roof,
  nextBird = 0,
  nextDrip = 0,
  nextTap = 0,
  nextWoodpecker = 12,
  nextCricket = 3,
  lastMix = -1;
const liveClimate = { rain: 0, snow: 0, fog: 0, light: 1 };
const woodClimate = () => {
  const wet = Math.max(liveClimate.rain, liveClimate.fog * 0.45);
  const dry = Math.max(
    0,
    1 - liveClimate.rain * 1.4 - liveClimate.snow * 0.9 - liveClimate.fog * 0.6,
  );
  return {
    pitch: 1 - wet * 0.05 + dry * 0.025,
    cutoff: 1 - wet * 0.24 - liveClimate.snow * 0.22 + dry * 0.12,
  };
};
export let enabled = true,
  haptic = true;
const volumeMix = {
  master: 1,
  woodwork: 1,
  ambience: isASMR ? 0.72 : 1,
};
const clampVolume = (v, fallback) =>
  Number.isFinite(+v) ? Math.max(0, Math.min(1, +v)) : fallback;
try {
  enabled = localStorage[preference("splitSound")] !== "off";
  haptic = localStorage[preference("splitTouch")] !== "off";
  for (const key of Object.keys(volumeMix)) {
    const stored = localStorage[preference("volume:" + key)];
    if (stored != null) volumeMix[key] = clampVolume(stored, volumeMix[key]);
  }
} catch {}
export function settings(s, h) {
  enabled = s;
  haptic = h;
  try {
    localStorage[preference("splitSound")] = s ? "on" : "off";
    localStorage[preference("splitTouch")] = h ? "on" : "off";
  } catch {}
  if (master)
    master.gain.setTargetAtTime(
      s ? 0.85 * volumeMix.master : 0,
      ac.currentTime,
      0.015,
    );
}
export function volumes() {
  return { ...volumeMix };
}
export function setVolumes(values = {}) {
  for (const key of Object.keys(volumeMix)) {
    if (!Object.hasOwn(values, key)) continue;
    volumeMix[key] = clampVolume(values[key], volumeMix[key]);
    try {
      localStorage[preference("volume:" + key)] = String(volumeMix[key]);
    } catch {}
  }
  if (!ac) return;
  const now = ac.currentTime;
  master.gain.setTargetAtTime(enabled ? 0.85 * volumeMix.master : 0, now, 0.015);
  workGain.gain.setTargetAtTime(volumeMix.woodwork, now, 0.015);
  ambienceGain.gain.setTargetAtTime(volumeMix.ambience, now, 0.015);
}
export function pause(value) {
  if (ac) value ? ac.suspend() : ac.resume();
}
const sampleManifest = {
  heavy: ["wood_heavy_0.ogg", "wood_heavy_1.ogg", "wood_heavy_2.ogg"],
  medium: ["wood_medium_0.ogg", "wood_medium_1.ogg", "wood_medium_2.ogg"],
  light: ["wood_light_0.ogg", "wood_light_1.ogg", "wood_light_2.ogg"],
  stack: ["plank_stack_0.ogg", "plank_stack_1.ogg", "plank_stack_2.ogg"],
  floor: ["floor_thud_0.ogg", "floor_thud_1.ogg", "floor_thud_2.ogg"],
  thunder: ["thunder_0.ogg", "thunder_1.ogg", "thunder_2.ogg", "thunder_3.ogg"],
  ice: ["ice_0.ogg", "ice_1.ogg", "ice_2.ogg"],
};
const sampleBank = Object.fromEntries(
  Object.keys(sampleManifest).map((k) => [k, []]),
);
const lastPick = {};
let samplesRequested = false;
function loadSamples() {
  if (samplesRequested || !ac || typeof fetch !== "function") return;
  samplesRequested = true;
  for (const [group, files] of Object.entries(sampleManifest)) {
    for (const file of files) {
      const url = new URL(`./audio/${file}`, import.meta.url);
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((buf) => (buf && ac ? ac.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) sampleBank[group].push(decoded);
        })
        .catch(() => {});
    }
  }
}
function playSample(group, t, vol, rate = 1, x = 0, cutoff = 0) {
  const pool = sampleBank[group];
  if (!ac || !pool || !pool.length) return false;
  let idx = Math.floor(rand() * pool.length);
  if (pool.length > 1 && idx === lastPick[group])
    idx = (idx + 1 + Math.floor(rand() * (pool.length - 1))) % pool.length;
  lastPick[group] = idx;
  const src = ac.createBufferSource();
  src.buffer = pool[idx];
  src.playbackRate.value = Math.max(
    0.55,
    Math.min(1.65, rate * (0.94 + rand() * 0.12)),
  );
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  if (cutoff > 0) {
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    src.connect(f);
    f.connect(g);
  } else {
    src.connect(g);
  }
  route(g, x);
  src.start(t);
  return true;
}
export function unlock() {
  if (ac) {
    ac.resume();
    return;
  }
  ac = new AudioContext({ latencyHint: "interactive" });
  master = ac.createGain();
  master.gain.value = enabled ? 0.8 * volumeMix.master : 0;
  master.connect(ac.destination);
  workGain = ac.createGain();
  workGain.gain.value = volumeMix.woodwork;
  workGain.connect(master);
  ambienceGain = ac.createGain();
  ambienceGain.gain.value = volumeMix.ambience;
  ambienceGain.connect(master);
  bus = ac.createDynamicsCompressor();
  bus.threshold.value = -14;
  bus.ratio.value = 6;
  bus.attack.value = 0.002;
  bus.connect(workGain);
  loadSamples();
  let room = ac.createConvolver(),
    ir = ac.createBuffer(2, ac.sampleRate * 0.65, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    let d = ir.getChannelData(ch);
    for (let i = 0; i < d.length; i++)
      d[i] =
        (rand() - 0.5) *
        Math.exp((-i * 10) / d.length) *
        (i > ac.sampleRate * 0.032 ? 1 : 0);
  }
  room.buffer = ir;
  send = ac.createGain();
  send.gain.value = 0.18;
  send.connect(room).connect(bus);
  noise = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate);
  let a = noise.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = 2 * rand() - 1;
  wind = ac.createGain();
  wind.connect(ambienceGain);
  roof = ac.createGain();
  roof.gain.value = 0;
  roof.connect(ambienceGain);
  for (const pan of [-0.65, 0.65]) {
    const n = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      p = ac.createStereoPanner();
    n.buffer = noise;
    n.loop = true;
    n.playbackRate.value = 1 + pan * 0.15;
    f.type = "lowpass";
    f.frequency.value = 3100;
    p.pan.value = pan;
    n.connect(f).connect(p).connect(roof);
    n.start(0, pan + 1);
  }
  for (let f of [270, 940, 4700]) {
    let src = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = 0.7 + rand() * 0.45;
    filter.type = "bandpass";
    filter.frequency.value = f;
    filter.Q.value = 0.74;
    gain.gain.value = f > 1000 ? 0.011 : 0.078;
    let breath = ac.createOscillator(),
      amp = ac.createGain();
    breath.frequency.value = 0.065 + rand() * 0.135;
    amp.gain.value = gain.gain.value * 0.36;
    breath.connect(amp).connect(gain.gain);
    breath.start();
    src.connect(filter).connect(gain).connect(wind);
    src.start();
  }
  if (pendingDiscovery != null) {
    discovery(pendingDiscovery);
    pendingDiscovery = null;
  }
  if (pendingLegendary) {
    pendingLegendary = false;
    legendaryDiscovery();
  }
}
function route(node, pan, channel = "woodwork") {
  let p = ac.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  node.connect(p);
  if (channel === "ambience") p.connect(ambienceGain);
  else {
    p.connect(bus);
    p.connect(send);
  }
}
function burst(t, hz, end, vol, life, pan, rise = 0.001, channel = "woodwork") {
  let n = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  n.buffer = noise;
  f.type = "bandpass";
  f.Q.value = 1.1;
  f.frequency.setValueAtTime(hz, t);
  f.frequency.exponentialRampToValueAtTime(end, t + life);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + rise);
  g.gain.exponentialRampToValueAtTime(0.0001, t + life);
  n.connect(f).connect(g);
  route(g, pan, channel);
  n.start(t, rand() * 4);
  n.stop(t + life);
}
// Cache modal waveforms, then vary the excitation pitch on playback. This
// avoids rebuilding six resonances during every contact frame.
const modalBuffers = new Map();
const neutralAudio = woodResponse.at(-1).audio;
function knock(t, base, vol, pan, profile = neutralAudio) {
  let buffer = modalBuffers.get(profile);
  if (!buffer) {
    buffer = ac.createBuffer(
      1,
      Math.floor(ac.sampleRate * 0.42),
      ac.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    // 8 natural wooden cylinder/billet vibrational modes for richer organic timbre
    for (const [mode, amplitude, decay] of [
      [1, 0.58, 20],
      [1.54, 0.38, 29],
      [2.41, 0.26, 44],
      [3.92, 0.19, 68],
      [6.15, 0.13, 98],
      [9.10, 0.09, 138],
      [12.8, 0.06, 182],
      [17.4, 0.035, 240],
    ]) {
      const rate = (96 * mode * (0.96 + rand() * 0.08) * tau) / ac.sampleRate;
      const loss = Math.exp((-decay * profile.decay) / ac.sampleRate);
      let gain = amplitude * (mode < 2.6 ? profile.resonance : 1);
      for (let i = 0; i < samples.length && gain > 0.00004; i++) {
        samples[i] += gain * Math.sin(rate * i);
        gain *= loss;
      }
    }
    modalBuffers.set(profile, buffer);
  }
  const source = ac.createBufferSource(),
    gain = ac.createGain();
  source.buffer = buffer;
  // Subtle natural pitch jitter so repeated impacts never sound mechanical
  source.playbackRate.value = (base / 96) * (0.96 + rand() * 0.08);
  gain.gain.value = vol;
  source.connect(gain);
  route(gain, pan);
  source.start(t);
}
function subThump(t, startHz, endHz, vol, dur) {
  const osc = ac.createOscillator(),
    g = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(startHz, t);
  osc.frequency.exponentialRampToValueAtTime(endHz, t + dur);
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
  osc.connect(g);
  route(g, 0);
  osc.start(t);
  osc.stop(t + dur + 0.01);
}
export function swing(duration, power, tone = 1) {
  if (!ac || !enabled) return;
  let t = ac.currentTime;
  burst(
    t,
    330 * tone,
    1700 * tone,
    0.24 + power * 0.22,
    duration + 0.06,
    0.18,
    duration * 0.87,
  );
  burst(
    t,
    170 * tone,
    490 * tone,
    0.64,
    duration + 0.08,
    0.06,
    duration * 0.83,
  );
}
export function impact(split, power, x, kind = 0, outcome = "normal") {
  const critical = outcome === "critical";
  const knot = outcome === "knot";
  const glance = outcome === "glance";
  if (haptic)
    navigator.vibrate?.(
      glance
        ? [9, 14, 6]
        : knot
          ? [28, 16, 14, 14, 10]
          : critical && split
            ? [24, 14, 38]
            : split
              ? [16, 18, 28]
              : 12,
    );
  if (!ac || !enabled) return;
  const clim = woodClimate();
  const tone = woods[kind].tone * clim.pitch;
  const profile = woodResponse[kind].audio;
  const t = ac.currentTime,
    v = 0.55 + power * 0.45;
  if (glance) {
    // Brisk glancing rim knock + recorded light wood graze + bark-shave scrape
    playSample("light", t, 0.44 * v, 0.96 * tone, x, 3600 * clim.cutoff);
    subThump(t, 98, 46, 0.13 * v, 0.06);
    knock(t, (132 + rand() * 26) * tone, 0.52 * v, x, profile);
    burst(t, (1850 + rand() * 500) * clim.cutoff, 480, 0.44 * v, 0.08, x, 0.004);
    burst(
      t + 0.009,
      (3600 + rand() * 800) * clim.cutoff,
      760,
      0.24 * v * profile.crackle,
      0.06,
      x,
      0.003,
    );
    for (let i = 0; i < 4; i++) {
      const delay = 0.015 + rand() * 0.065;
      const f = (2100 + rand() * 3000) * tone;
      burst(t + delay, f, f * 0.25, (0.05 + rand() * 0.04) * v, 0.024, x);
    }
    return;
  }
  if (profile.creak) {
    burst(
      t + 0.02,
      245 + rand() * 110,
      510,
      v * profile.creak * 0.14,
      0.13,
      x,
      0.026,
    );
  }
  if (profile.tearing) {
    const force = split ? 1 : 0.35;
    burst(
      t + 0.026,
      2300 + rand() * 800,
      700,
      v * profile.tearing * force * 0.3,
      0.14,
      x,
      0.011,
    );
    if (split)
      burst(
        t + 0.083,
        1400 + rand() * 530,
        420,
        v * profile.tearing * 0.3,
        0.15,
        x,
        0.019,
      );
  }
  if (knot) {
    // Dense stubborn hardwood rebound (warm wooden thud — no metallic ring)
    playSample("medium", t, 0.56 * v, 0.78 * tone, x, 1900 * clim.cutoff);
    subThump(t, 112, 44, 0.28 * v, 0.095);
    knock(t, (66 + rand() * 8) * tone, 0.72 * v, x, profile);
    burst(t, 520 * clim.cutoff, 140, 0.52 * v, 0.14, x);
    return;
  }
  // Recorded heavy wood impact layered with species-tuned wood resonance & fiber crackle
  playSample(
    split ? "heavy" : "medium",
    t,
    (split ? (critical ? 0.62 : 0.54) : 0.42) * v,
    (split ? 0.92 : 1.02) * tone,
    x,
    (split ? 4600 : 3400) * clim.cutoff,
  );
  subThump(
    t,
    split ? (critical ? 104 : 94) : 86,
    34,
    (split ? (critical ? 0.42 : 0.34) : 0.22) * v,
    split ? 0.14 : 0.085,
  );
  knock(
    t,
    (84 + rand() * 19) * tone * (critical ? 0.82 : 1),
    0.72 * v,
    x,
    profile,
  );
  if (critical && !split) {
    knock(t + 0.014, 118 * tone, 0.34, x, profile);
    burst(t + 0.021, 2200 * clim.cutoff, 460, 0.3 * v, 0.11, x);
  }
  const brightness = (kind === woods.length - 1 ? 1 : tone) * clim.cutoff;
  burst(t, 1320 * brightness, 210 * brightness, 0.68 * v, 0.16, x);
  burst(
    t,
    3900 * brightness,
    640 * brightness,
    0.22 * v * profile.crackle,
    0.075,
    x,
  );
  if (split) {
    playSample("light", t + 0.016, 0.34 * v, 1.08 * tone, x, 4200 * clim.cutoff);
    knock(t + 0.018, (176 + rand() * 48) * tone, 0.34, x, profile);
  }
  for (
    let i = 0;
    i <
    Math.round(
      (split ? (kind === woods.length - 1 ? 18 : 16) : 4) * profile.crackle,
    );
    i++
  ) {
    let delay = rand() ** 2 * (split ? 0.2 : 0.07),
      f = (1150 + rand() * 4600) * tone;
    burst(
      t + delay,
      f,
      f * 0.35,
      (split ? 0.38 : 0.1) * (1 - delay * 3),
      0.015 + rand() * 0.058,
      x + rand() * 0.6 - 0.3,
    );
  }
  // Post-bite wood fiber tension crackle: subtle dry fiber snaps as the cleft holds tension
  if (!split) {
    const snaps = kind >= 2 ? 4 : 2;
    for (let i = 0; i < snaps; i++) {
      const delay = 0.13 + i * 0.068 + rand() * 0.055;
      const f = (1650 + rand() * 2500) * tone * clim.cutoff;
      burst(
        t + delay,
        f,
        f * 0.28,
        (0.055 + rand() * 0.055) * profile.crackle * v,
        0.022 + rand() * 0.025,
        x + (rand() - 0.5) * 0.18,
      );
    }
  }
}
export function withdraw(x, kind = 0, deep = false) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  const clim = woodClimate();
  const tone = (woods[kind]?.tone ?? 1) * clim.pitch;
  // Soft wood-on-steel friction whisper as the blade pulls free from the kerf
  const src = ac.createBufferSource();
  src.buffer = noise;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 2.6;
  filter.frequency.setValueAtTime(520 * tone, t);
  filter.frequency.exponentialRampToValueAtTime(1040 * tone * clim.cutoff, t + 0.1);
  const g = ac.createGain();
  const peak = deep ? 0.11 : 0.075;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.024);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.115);
  src.connect(filter);
  filter.connect(g);
  route(g, x);
  src.start(t, rand() * 0.5, 0.125);
}
export function tuckPile() {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  const clim = woodClimate();
  for (let i = 0; i < 3; i++) {
    const when = t + i * 0.095;
    const pan = (i - 1) * 0.28;
    playSample("stack", when, 0.44 - i * 0.05, (0.86 + i * 0.05) * clim.pitch, pan, 2600 * clim.cutoff);
    knock(when, (112 + i * 16) * clim.pitch, 0.32, pan, neutralAudio);
  }
}
export function land(v, x, surface = "floor", kind = 0) {
  if (!ac || !enabled) return;
  let t = ac.currentTime;
  const clim = woodClimate();
  const tone = (woods[kind]?.tone ?? 1) * clim.pitch;
  const profile = woodResponse[kind]?.audio ?? neutralAudio;
  const amp = Math.min(1, v);
  if (surface === "wood") {
    // Crisp hollow wood-on-wood clack as falling/collapsing billets collide
    playSample("light", t, amp * 0.48, 0.96 * tone, x, 3400 * clim.cutoff);
    knock(t, (210 + rand() * 55) * tone, amp * 0.5, x, profile);
    burst(t, 1600 * tone * clim.cutoff, 520, amp * 0.2, 0.07, x);
    return;
  }
  if (surface === "stump") {
    // Solid chopping-block knock
    playSample("medium", t, amp * 0.46, 0.88 * tone, x, 2400 * clim.cutoff);
    subThump(t, 90, 42, amp * 0.2, 0.075);
    knock(t, (124 + rand() * 34) * tone, amp * 0.56, x, profile);
    burst(t, 900 * tone * clim.cutoff, 220, amp * 0.34, 0.13, x);
    return;
  }
  // Soft forest-floor landing: genuine muffled thud + gentle earth/bark settle
  playSample("floor", t, amp * 0.52, (0.9 + rand() * 0.14) * clim.pitch, x, 1600 * clim.cutoff);
  subThump(t, 74, 32, amp * 0.24, 0.085);
  knock(t, (92 + rand() * 42) * tone, amp * 0.4, x, profile);
  burst(t, 520 * clim.cutoff, 140, amp * 0.36, 0.17, x);
  burst(t + 0.018, 2600 * clim.cutoff, 1100, amp * 0.07, 0.1, x);
}

// Individual wood-on-wood stacking clack: recorded CC0 wood plank clack layered with
// species-pitched resonance, subtle grain-slide whisper, and hollow secondary settle knock.
let lastStackHaptic = 0;
export function clunk(size, kind = 0, pan = 0.52) {
  const nowMs = performance.now();
  if (haptic && nowMs - lastStackHaptic > 75) {
    lastStackHaptic = nowMs;
    navigator.vibrate?.(7);
  }
  if (!ac || !enabled) return;
  const now = ac.currentTime;
  const clim = woodClimate();
  const tone = (woods[kind]?.tone ?? 1) * clim.pitch;
  const profile = woodResponse[kind]?.audio ?? neutralAudio;
  const clampedPan = Math.max(-0.9, Math.min(0.9, pan));
  // Thicker billets resonate lower; thin splinters clack brighter
  const pitchRate = Math.max(0.72, Math.min(1.28, (1.06 - 0.16 * size) * tone));
  const base = Math.max(82, (152 + rand() * 30 - 18 * size) * tone);
  // 1. Primary recorded wood-on-wood stacking clack + warm hollow resonance
  playSample("stack", now, 0.56, pitchRate, clampedPan, 3600 * clim.cutoff);
  knock(now, base, 0.46, clampedPan, profile);
  burst(now, 1720 * tone * clim.cutoff, 520 * tone, 0.19, 0.068, clampedPan);
  // 2. Brief wood-grain slide/settle friction whisper
  burst(now + 0.014, 880 * tone * clim.cutoff, 360 * tone, 0.11, 0.064, clampedPan + 0.02);
  // 3. Secondary micro-rock settle knock against adjacent stacked firewood
  const settleDelay = 0.044 + rand() * 0.024;
  playSample("light", now + settleDelay, 0.24, pitchRate * 1.15, clampedPan + 0.03, 2800 * clim.cutoff);
  knock(now + settleDelay, base * (1.36 + rand() * 0.22), 0.22, clampedPan + 0.03, profile);
}
// Short pitch envelopes for water drops and calls, with the same room reflection as the tools.
function note(t, hz, mid, end, length, volume, pan, channel = "woodwork") {
  const tone = ac.createOscillator(),
    gain = ac.createGain();
  tone.frequency.setValueAtTime(hz, t);
  tone.frequency.exponentialRampToValueAtTime(mid, t + length * 0.32);
  tone.frequency.exponentialRampToValueAtTime(end, t + length);
  gain.gain.setValueAtTime(0.00001, t);
  gain.gain.linearRampToValueAtTime(volume, t + length * 0.14);
  gain.gain.exponentialRampToValueAtTime(0.00001, t + length);
  tone.connect(gain);
  route(gain, pan, channel);
  tone.start(t);
  tone.stop(t + length);
}
export function ambience({ rain, cloud, light, snow, fog, gold }) {
  liveClimate.rain = rain;
  liveClimate.snow = snow;
  liveClimate.fog = fog;
  liveClimate.light = light;
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  if (t - lastMix < 0.085) return;
  lastMix = t;
  wind.gain.setTargetAtTime(
    0.76 + cloud * 0.39 + rain * 0.52 - snow * 0.52 - fog * 0.47,
    t,
    0.25,
  );
  roof.gain.setTargetAtTime(0.105 * rain, t, 0.17);
  if (rain > 0.02 && t >= nextTap) {
    // Scattered impacts on resonant roof boards above the steady wash.
    nextTap = t + 0.08 + rand() * 0.16;
    for (let i = 0; i < 1 + Math.floor(6 * rain); i++) {
      const when = t + rand() * 0.15,
        pan = rand() * 1.8 - 0.9,
        hz = 220 + rand() * 380;
      burst(
        when,
        1700 + rand() * 2400,
        hz,
        rain * (0.045 + rand() * 0.09),
        0.045 + rand() * 0.06,
        pan,
        0.001,
        "ambience",
      );
      note(when, hz, hz * 0.92, hz * 0.86, 0.062, 0.025 * rain, pan, "ambience");
    }
  }
  if (rain > 0.06 && t >= nextDrip) {
    nextDrip = t + (0.38 + rand() * 1.45) / (rain + 0.27);
    const pan = rand() < 0.5 ? -0.91 : 0.91,
      hz = 580 + rand() * 380;
    burst(t, 3600, 900, 0.095 * rain, 0.078, pan, 0.001, "ambience");
    note(t, hz, hz * 1.72, hz * 2, 0.087, 0.055 * rain, pan, "ambience");
  }
  if (t >= nextBird && light > 0.45 && rain < 0.29 && snow < 0.36) {
    nextBird = t + 5 + rand() * 11;
    const pan = rand() * 1.6 - 0.8,
      hz = 1900 + rand() * 920;
    const volume =
      0.026 * light * (1 - 0.66 * fog) * (1 + gold * 0.55) * (1 - 2 * rain);
    for (let i = 0, n = 2 + Math.floor(rand() * 4); i < n; i++) {
      const f = hz * (0.87 + rand() * 0.28);
      note(
        t + i * 0.19,
        f,
        f * (1.12 + rand() * 0.24),
        f * 0.84,
        0.15 + rand() * 0.13,
        volume * (0.5 + rand() * 0.5),
        pan,
        "ambience",
      );
    }
  }
  // Rare distant woodpecker tapping softly in the daytime woods
  if (t >= nextWoodpecker && light > 0.48 && rain < 0.24 && snow < 0.3) {
    nextWoodpecker = t + 18 + rand() * 20;
    const pan = rand() < 0.5 ? -0.78 : 0.78;
    const taps = 4 + Math.floor(rand() * 3);
    const cadence = 0.056 + rand() * 0.012;
    const vol = 0.042 * light * (1 - fog * 0.5);
    for (let i = 0; i < taps; i++) {
      const when = t + i * cadence;
      burst(when, 780 + rand() * 160, 260, vol * (0.75 + rand() * 0.35), 0.028, pan, 0.001, "ambience");
    }
  }
  // Gentle dusk/night crickets when the woods are dry and calm
  if (t >= nextCricket && light < 0.34 && rain < 0.28 && snow < 0.15) {
    nextCricket = t + 2.4 + rand() * 3.0;
    const pan = (rand() < 0.5 ? -1 : 1) * (0.55 + rand() * 0.35);
    const hz = 3950 + rand() * 380;
    const vol = 0.0085 * (1 - light * 2.2) * (1 - rain * 2);
    for (let i = 0, n = 3 + Math.floor(rand() * 2); i < n; i++) {
      note(t + i * 0.078, hz, hz * 1.015, hz * 0.99, 0.045, vol, pan, "ambience");
    }
  }
}
let pendingDiscovery, pendingLegendary = false;
export function discovery(tier) {
  if (!ac && enabled) pendingDiscovery = tier;
  if (!ac || !enabled) return;
  const hz = [392, 440, 523, 587, 659, 784][tier];
  for (let i = 0; i < 2 + Math.floor(tier / 2); i++) {
    const f = hz * [1, 1.5, 2, 2.5][i];
    note(
      ac.currentTime + 0.085 * i,
      f * 1.005,
      f,
      f * 0.999,
      0.48,
      0.034 / (i + 1),
      0.12 * i - 0.18,
    );
  }
}
export function epicDiscovery() {
  if (!ac && enabled) {
    pendingDiscovery = 3;
    return;
  }
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  for (const [index, hz] of [587, 880, 1174, 1568].entries())
    note(t + index * 0.075, hz, hz * 1.018, hz * 0.998, 0.68, 0.045 / (index + 1), index % 2 ? 0.18 : -0.18);
}
export function legendaryDiscovery() {
  if (!ac && enabled) {
    pendingLegendary = true;
    return;
  }
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  note(t, 880, 1320, 1100, 0.72, 0.046, -0.12);
  note(t + 0.09, 1320, 1760, 1650, 0.95, 0.04, 0.12);
  note(t + 0.18, 1760, 2200, 1980, 1.18, 0.032, 0);
}

export function goldenCrack(pan) {
  if (!ac || !enabled) return;
  note(ac.currentTime + 0.016, 680, 657, 614, 0.22, 0.019, pan);
}

export function fireImpact(heavy = false, pan = 0) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Warm sear hiss as heated steel bites into dry wood
  burst(
    t + 0.004,
    heavy ? 1850 : 1550,
    heavy ? 620 : 740,
    heavy ? 0.16 : 0.11,
    heavy ? 0.34 : 0.22,
    pan,
    0.008,
  );
  // Subtle low hearth whoosh on full split
  if (heavy) {
    burst(t + 0.01, 420, 145, 0.15, 0.28, pan, 0.015);
  }
  // Cozy campfire ember crackle pops
  const pops = heavy ? 7 : 4;
  for (let i = 0; i < pops; i++) {
    const when = t + 0.025 + rand() * (heavy ? 0.36 : 0.24);
    const hz = 2400 + rand() * 2600;
    burst(
      when,
      hz,
      hz * 0.62,
      (0.045 + rand() * 0.05) * (heavy ? 1.15 : 0.9),
      0.018 + rand() * 0.018,
      pan + (rand() - 0.5) * 0.32,
      0.001,
    );
  }
}

function playThunderSample(t, vol, rate = 1, pan = 0) {
  const pool = sampleBank.thunder;
  if (!ac || !pool || !pool.length) return false;
  let idx = Math.floor(rand() * pool.length);
  if (pool.length > 1 && idx === lastPick.thunder)
    idx = (idx + 1 + Math.floor(rand() * (pool.length - 1))) % pool.length;
  lastPick.thunder = idx;
  const src = ac.createBufferSource();
  src.buffer = pool[idx];
  src.playbackRate.value = Math.max(
    0.78,
    Math.min(1.22, rate * (0.94 + rand() * 0.12)),
  );
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  const p = ac.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  src.connect(g).connect(p);
  p.connect(workGain);
  p.connect(send);
  src.start(t);
  return true;
}

export function thunderImpact(surge = false, broken = false, pan = 0) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Crisp high-voltage static snap
  burst(
    t,
    surge ? 5400 : 4400,
    1100,
    surge ? 0.22 : 0.14,
    surge ? 0.11 : 0.075,
    pan,
    0.001,
  );
  // Brief electric arc crackle
  const arcs = surge ? 4 : 2;
  for (let i = 0; i < arcs; i++) {
    const when = t + 0.012 + i * (0.022 + rand() * 0.018);
    burst(
      when,
      3400 + rand() * 2200,
      950,
      surge ? 0.095 : 0.06,
      0.03 + rand() * 0.025,
      pan + (rand() - 0.5) * 0.28,
      0.001,
    );
  }
  // Real recorded thunderclap on Thunder Surge or full split
  if (surge || broken) {
    playThunderSample(
      t + 0.02,
      surge ? 0.68 : 0.38,
      surge ? 1.02 : 1.1,
      pan * 0.45,
    );
  }
}

export function stormThunder(pan = 0) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Sharp electric lightning crack fused with the real recorded thunderclap
  burst(t, 4600, 850, 0.28, 0.1, pan, 0.001);
  for (let i = 0; i < 3; i++) {
    burst(
      t + 0.015 + i * 0.024,
      3400 + rand() * 2200,
      900,
      0.11 + rand() * 0.04,
      0.032,
      pan + (rand() - 0.5) * 0.55,
      0.001,
    );
  }
  // Full-volume genuine recorded thunderclap (rotates across 4 distinct CC0 recordings)
  if (!playThunderSample(t, 1.05, 0.96, pan * 0.35)) {
    // Fallback only if samples are still decoding on the very first tap
    burst(t + 0.02, 480, 110, 0.55, 1.4, pan * 0.35, 0.08);
  }
}

export function frostImpact(broken = false, pan = 0) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Genuine CC0 recorded ice-crack / shatter sample (rotates across 3 recordings)
  const pool = sampleBank.ice;
  if (pool && pool.length) {
    let idx = Math.floor(rand() * pool.length);
    if (pool.length > 1 && idx === lastPick.ice)
      idx = (idx + 1 + Math.floor(rand() * (pool.length - 1))) % pool.length;
    lastPick.ice = idx;
    const src = ac.createBufferSource();
    src.buffer = pool[idx];
    src.playbackRate.value = (broken ? 0.94 : 1.08) * (0.94 + rand() * 0.12);
    const g = ac.createGain();
    g.gain.setValueAtTime(broken ? 0.92 : 0.62, t);
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan * 0.55));
    src.connect(g).connect(p);
    p.connect(workGain);
    p.connect(send);
    src.start(t);
  } else {
    burst(t, 3600, 1400, 0.25, 0.14, pan, 0.001);
  }
  // Crisp high crystalline frost tinkle on shatter
  const chimes = broken ? 3 : 1;
  for (let i = 0; i < chimes; i++) {
    const hz = 2400 + rand() * 1900;
    note(
      t + 0.01 + i * 0.032,
      hz,
      hz * 1.01,
      hz * 0.995,
      broken ? 0.24 : 0.13,
      broken ? 0.022 : 0.014,
      pan + (rand() - 0.5) * 0.35,
    );
  }
}

export function sunImpact(broken = false, pan = 0) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Warm tuned golden bell / anvil harmonic resonance
  const tones = broken ? [528, 792, 1056] : [528, 792];
  for (let i = 0; i < tones.length; i++) {
    const f = tones[i] * (0.99 + rand() * 0.02);
    note(
      t + i * 0.028,
      f * 1.006,
      f,
      f * 0.998,
      broken ? 0.85 : 0.42,
      (broken ? 0.036 : 0.022) / (i * 0.7 + 1),
      pan + (i - 1) * 0.14,
    );
  }
}

export function obsidianImpact(broken = false, pan = 0) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Deep velvet sub-bass void slice
  const osc = ac.createOscillator(),
    g = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(broken ? 148 : 122, t);
  osc.frequency.exponentialRampToValueAtTime(46, t + (broken ? 0.42 : 0.24));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(broken ? 0.34 : 0.22, t + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (broken ? 0.46 : 0.26));
  osc.connect(g);
  g.connect(workGain);
  osc.start(t);
  osc.stop(t + 0.48);
  // Sleek glassy volcanic ping
  note(
    t + 0.008,
    2180,
    1820,
    1640,
    broken ? 0.28 : 0.15,
    broken ? 0.024 : 0.015,
    pan,
  );
}

export function sylvanImpact(broken = false, pan = 0) {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Soft woodland breeze / leaf rustle
  burst(
    t + 0.01,
    1550,
    780,
    broken ? 0.11 : 0.07,
    broken ? 0.38 : 0.22,
    pan,
    0.02,
  );
  // Warm organic amber-wood marimba resonance
  const notes = broken ? [392, 588] : [392];
  for (let i = 0; i < notes.length; i++) {
    const f = notes[i] * (0.98 + rand() * 0.04);
    note(
      t + 0.012 + i * 0.045,
      f,
      f * 0.996,
      f * 0.99,
      broken ? 0.44 : 0.26,
      broken ? 0.032 : 0.02,
      pan + (i ? 0.16 : -0.1),
    );
  }
}

export function woodpileComplete() {
  if (!ac || !enabled) return;
  const t = ac.currentTime;
  // Warm cozy Dmaj9 woodland hearth chime + gentle wooden settle
  const chord = [293.66, 440, 554.37, 659.25, 880];
  for (let i = 0; i < chord.length; i++) {
    const f = chord[i];
    note(
      t + i * 0.085,
      f * 1.004,
      f,
      f * 0.998,
      1.35,
      0.038 / (1 + i * 0.18),
      (i - 2) * 0.16,
    );
  }
  tuckPile();
}
