import { preference } from "./profile.js";
import * as T from "./lib/three.module.js";
import { ambience } from "./sound.js";
const profiles = {
  clear: [0, 0, 0, 0],
  cloud: [0.72, 0, 0, 0],
  rain: [0.83, 0.38, 0.09, 0],
  storm: [1, 1, 0.17, 0],
  fog: [0.68, 0, 1, 0],
  snow: [0.8, 0, 0.26, 1],
};
const paths = {
  clear: ["cloud", "fog"],
  cloud: ["clear", "rain", "fog", "snow"],
  rain: ["storm", "cloud"],
  storm: ["rain"],
  fog: ["clear", "cloud", "snow"],
  snow: ["fog", "cloud"],
};
const hours = { dawn: 6.25, day: 12, dusk: 18.3, night: 0 };
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const lerp = (a, b, t) => a + (b - a) * t;
export function climate() {
  let hour = 9,
    auto = "clear",
    remaining = 75,
    mode = "auto",
    clock = "auto",
    elapsed = 0,
    duration = 1,
    from = profiles.clear,
    values = from,
    start = hour,
    turn = 0;
  function change(key, seconds) {
    from = values;
    mode = key;
    duration = seconds;
    elapsed = 0;
  }
  function select(key, time, initial = false) {
    if (mode !== key) change(key, initial ? 0 : 5);
    if (clock !== time) {
      clock = time;
      start = hour;
      turn = initial ? 1 : 0;
    }
  }
  function advance(dt) {
    if (mode === "auto" && (remaining -= dt) <= 0) {
      const choices = paths[auto];
      auto = choices[Math.floor(Math.random() * choices.length)];
      remaining = 75 + Math.random() * 65;
      change("auto", 32);
    }
    elapsed += dt;
    const dest = profiles[mode === "auto" ? auto : mode];
    values = dest.map((v, i) =>
      lerp(from[i], v, duration ? smooth(elapsed / duration) : 1),
    );
    if (clock === "auto") hour = (hour + dt / 30) % 24;
    else {
      turn = clamp(turn + dt / 5);
      hour =
        (start +
          (((hours[clock] - start + 36) % 24) - 12) * smooth(turn) +
          24) %
        24;
    }
    const elevation = -Math.cos((hour * Math.PI) / 12);
    const light = smooth((elevation + 0.32) / 0.64);
    const gold = Math.exp(-((elevation / 0.31) ** 2));
    const lamp = 1 - smooth((elevation + 0.16) / 0.29);
    const [cloud, rain, fog, snow] = values;
    return { hour, light, gold, lamp, cloud, rain, fog, snow };
  }
  return { select, advance };
}
export function atmosphere(scene, hemi, sun, rim, tool) {
  const $ = (s) => document.querySelector(s);
  const model = climate(),
    weather = $("#weather"),
    clock = $("#clock");
  for (const field of [weather, clock]) {
    try {
      field.value = localStorage[preference("spruce-" + field.id)] || "auto";
    } catch {}
    if (!field.value) field.value = "auto";
    field.onchange = () => {
      try {
        localStorage[preference("spruce-" + field.id)] = field.value;
      } catch {}
      model.select(weather.value, clock.value);
    };
  }
  model.select(weather.value, clock.value, true);
  const canvas = $("#outside"),
    ctx = canvas.getContext("2d"),
    shed = $(".shed"),
    lamp = $(".lamp"),
    glow = $(".glow");
  const lampLight = new T.PointLight(0xffad52, 0, 14, 1.56);
  lampLight.position.set(-2.6, 4.7, 1.7);
  scene.add(lampLight);
  let time = 0,
    acc = 1;
  const drops = Array.from({ length: 200 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  function outside({ light, rain, fog, snow, gold, cloud }) {
    const w = canvas.width,
      h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    for (let side of [0, 1]) {
      const x = side * w,
        sign = side ? -1 : 1;
      ctx.moveTo(x, 0);
      ctx.lineTo(x + sign * w * 0.101, 0);
      ctx.lineTo(x + sign * w * 0.101, h * 0.85);
      ctx.lineTo(x + sign * w * 0.08, h);
      ctx.lineTo(x, h);
      ctx.closePath();
    }
    ctx.clip();
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(
      0,
      "rgb(" +
        Math.round(175 + 80 * gold) +
        "," +
        Math.round(223 - 45 * gold) +
        "," +
        Math.round(255 - 138 * gold) +
        ")",
    );
    sky.addColorStop(1, "#bfdcdc00");
    ctx.globalAlpha = light * (0.13 + 0.34 * cloud) + gold * 0.2;
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    if (fog) {
      ctx.fillStyle = "#cee1ed";
      ctx.globalAlpha = fog * (0.28 + light * 0.43);
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const y = h * (0.5 + 0.45 * Math.sin(time * 0.15 + i * 1.6));
        const mist = ctx.createLinearGradient(0, y - h * 0.33, 0, y + h * 0.33);
        mist.addColorStop(0, "#e1e9ed00");
        mist.addColorStop(0.5, "#eef5fc");
        mist.addColorStop(1, "#e1e9ed00");
        ctx.globalAlpha = fog * (0.13 + 0.21 * light);
        ctx.fillStyle = mist;
        ctx.fillRect(0, 0, w, h);
      }
    }
    ctx.strokeStyle = "#d5ecff";
    ctx.fillStyle = "#fff";
    drops.forEach(([a, b, c], i) => {
      const x = (i % 2 ? 0.88 : 0) * w + a * w * 0.12;
      if (rain) {
        const drip = i < 6,
          t = (b + time * (drip ? 0.6 : 1.55 + c)) % 1;
        const y = drip ? t * t * h : t * h;
        ctx.globalAlpha =
          clamp(rain * 2 - i / 110 + 0.25) * (drip ? 0.83 : 0.22 + 0.32 * c);
        ctx.lineWidth = drip ? 2 : 0.65 + c;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (drip ? 0 : 2 + c * 2), y - (drip ? 9 : 9 + c * 19));
        ctx.stroke();
      }
      if (snow && i < 118) {
        const y = ((b + time * (0.095 + 0.15 * c)) % 1) * h;
        ctx.globalAlpha = snow * (0.55 + 0.45 * c);
        ctx.beginPath();
        ctx.arc(
          x + Math.sin(time * 1.25 + i) * 9,
          y,
          0.9 + 2.2 * c,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    });
    ctx.restore();
  }
  const cool = new T.Color(0x779bd8),
    warm = new T.Color(0xff9151),
    white = new T.Color(0xffebc8);
  let idleSky = null,
    lastPaint = -1;
  function tick(dt) {
    time += dt;
    acc += dt;
    if (acc < 1 / 24) return;
    const state = model.advance(acc);
    acc = 0;
    const { hour, light, gold, lamp: lit, cloud, rain, snow, fog } = state;
    const flame =
      lit * (0.98 + 0.015 * Math.sin(time * 8) + 0.014 * Math.sin(time * 13.4));
    const sunX = -Math.sin((hour * Math.PI) / 12);
    sun.position.set(sunX * 8, 3 + 6 * light, 3);
    sun.color
      .copy(white)
      .lerp(warm, gold)
      .lerp(cool, 1 - light);
    sun.intensity = 2.1 * light * (1 - 0.88 * cloud) + 0.12;
    hemi.color.set(0xfff4df).lerp(cool, clamp(1 - light + cloud * 0.53));
    hemi.intensity = 0.62 + 0.73 * light + snow * 0.14;
    rim.color.copy(cool).lerp(white, light);
    rim.intensity = 0.54 + 1.23 * light * (1 - 0.63 * cloud);
    lampLight.intensity = 19 * flame;
    lampLight.color.setHex(
      document.body.dataset.lamp === "5"
        ? 0x9ecfff
        : document.body.dataset.lamp === "4"
          ? 0xff851f
          : 0xffad52,
    );
    tool.traverse((o) =>
      o.material?.color?.setRGB(
        0.55 + 0.45 * light + 0.38 * flame,
        0.48 + 0.52 * light,
        0.4 + 0.6 * light,
      ),
    );
    shed.style.filter =
      "brightness(" +
      (0.27 + light * (0.73 - 0.29 * cloud)) +
      ") saturate(" +
      (0.33 + light * (0.67 - 0.63 * cloud)) +
      ")";
    if (time - lastPaint > 0.15 || lastPaint < 0) {
      lastPaint = time;
      glow.style.background =
        "radial-gradient(ellipse at 13% 28%,rgba(255,135,32," +
        flame * 0.58 +
        "),transparent 38%),radial-gradient(ellipse at 40% 66%,rgba(255,135,30," +
        flame * 0.24 +
        "),transparent 45%),linear-gradient(" +
        (90 + sunX * 75) +
        "deg,rgba(255,112,44," +
        gold * 0.32 +
        "),transparent),rgba(22,52,101," +
        (0.35 * (1 - light) + cloud * 0.09) +
        ")";
    }
    lamp.style.opacity = lit;
    lamp.style.filter = "brightness(" + 1.35 * flame + ")";
    document.body.style.setProperty("--day", 0.32 + 0.68 * light);
    if (cloud || gold > 0.005 || idleSky !== light) outside(state);
    idleSky = !cloud && gold <= 0.005 ? light : null;
    ambience(state);
  }
  tick(0);
  return tick;
}
