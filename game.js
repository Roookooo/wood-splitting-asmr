import { woodFeedback } from "./feedback.js";
import { stackCapacityLayer } from "./stack-capacity.js";
import { barkFacet, crackSurface, fragmentCracks } from "./cracks.js";
import { classifyStrike } from "./strike.js";
import { effective, logResetDuration, speciesPower } from "./progression.js";
import {
  axes,
  premiumAxes,
  woods as species,
  woodResponse,
  bladeImpact,
  rules,
  strikeDamage,
  strikeMultiplier,
  progression,
  sizes,
  swingDuration,
  logCategory,
  fragmentFraction,
  pieceHP,
} from "./balance.js";
import { loadLog } from "./economy.js";
import { extras } from "./extras.js";
import { journal } from "./journal.js";
import { atmosphere } from "./weather.js";
import { piles } from "./pile.js";
import {
  plan,
  needsCut,
  section,
  inside,
  extendCrack,
  naturalChecks,
  naturalCheck,
} from "./split.js";
import * as T from "./lib/three.module.js";
import {
  rand,
  PI,
  textures,
  round,
  area,
  center,
  orient,
  limits,
  timber,
} from "./wood.js";
import { axe } from "./axe.js";
import * as audio from "./sound.js";
import { clearing, fragment, clearance } from "./physics.js";
import { isASMR, preference, saveKey } from "./profile.js";
import {
  asmrAchievementDefs,
  asmrAxeProfile,
  asmrConfiguration,
  asmrMasteryMax,
  asmrSpecies,
  asmrSpeciesSpec,
  blockTimberMultiplier,
  choppingBlockProfile,
  createAsmrQuest,
  isAxeUnlocked,
  isBlockUnlocked,
  isSpeciesUnlocked,
  masteryCost,
  masteryEffects,
  masteryMax,
  readAchievements,
  readCosmetics,
  readHotbar,
  readMastery,
  readQuest,
  saveAchievements,
  saveCosmetic,
  saveHotbar,
  saveMastery,
  saveQuest,
  unlockedBlockCount,
} from "./asmr-config.js";
const $ = (q) => document.querySelector(q),
  canvas = $("canvas"),
  help = $("#help"),
  menu = $("dialog");
const feedback = woodFeedback();
canvas.addEventListener("webglcontextcreationerror", () => {
  help.textContent = "Open in a browser with WebGL 2 enabled.";
});
const renderer = new T.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(),
  V = T.Vector3;
let width, height;
const tilt = 0.42;
// The camera is registered to the fixed woodshed backdrop.
const baseCamY = 1.65 + Math.sin(tilt) * 16;
let hitstop = 0;
camera.position.set(0, baseCamY, Math.cos(tilt) * 16);
camera.rotation.x = -tilt;
function resize() {
  let ratio = canvas.clientWidth / canvas.clientHeight;
  width = Math.max(6.7, ratio * 11.6);
  height = width / ratio;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  Object.assign(camera, {
    left: -width / 2,
    right: width / 2,
    top: height / 2,
    bottom: -height / 2,
    near: 0.1,
    far: 60,
  });
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener("resize", resize);
const hemi = new T.HemisphereLight(0xfff4df, 0xcdab8d, 1.35);
scene.add(hemi);
const sun = new T.DirectionalLight(0xffebc8, 2.1);
sun.position.set(-5, 9, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -5,
  right: 5,
  bottom: -5,
  top: 5,
  near: 1,
  far: 22,
});
sun.shadow.normalBias = 0.018;
sun.shadow.bias = -0.0003;
sun.shadow.radius = 3;
scene.add(sun);
let rim = new T.DirectionalLight(0xffddb1, 1.8);
rim.position.set(-4, 5, -4);
scene.add(rim);
await textures();
const R = 2.06,
  H = 2.32,
  world = clearing(R, H),
  stump = new T.Group(),
  stumpPoly = round(R, 80);
stump.position.y = -H / 2;
scene.add(stump);
const stumpTexCache = new Map();
function makeStumpTopTexture(style) {
  if (stumpTexCache.has(style)) return stumpTexCache.get(style);
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const cx = size / 2,
    cy = size / 2,
    rad = size * 0.49;
  const palettes = {
    "seasoned-oak": { base: "#a97643", mid: "#8c5c30", ring: "#5f391a", edge: "#4a2c16", scar: "#42240e" },
    "birch-stump": { base: "#e6d4b3", mid: "#d4bc94", ring: "#a88b60", edge: "#e2ded4", scar: "#8d6f49" },
    "iron-banded": { base: "#8b5c34", mid: "#6c4322", ring: "#432612", edge: "#2e1a0d", scar: "#2a1609" },
    "mossy-ancient": { base: "#8f653b", mid: "#6e4b28", ring: "#4a2f16", edge: "#3e5c2a", scar: "#3b2310" },
    "charred-ember": { base: "#2d2420", mid: "#1d1715", ring: "#120e0d", edge: "#100c0b", scar: "#ff6618" },
    "frostbite-stump": { base: "#b7c9d6", mid: "#8ea8bc", ring: "#638199", edge: "#dff3ff", scar: "#4c6a82" },
    "runed-granite": { base: "#686e75", mid: "#555b62", ring: "#42474d", edge: "#3a3f45", scar: "#35393e" },
  };
  const pal = palettes[style] ?? palettes["seasoned-oak"];
  const grad = ctx.createRadialGradient(cx - 14, cy - 12, 12, cx, cy, rad);
  grad.addColorStop(0, pal.base);
  grad.addColorStop(0.72, pal.mid);
  grad.addColorStop(0.95, pal.edge);
  grad.addColorStop(1, pal.edge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (style === "runed-granite") {
    // Chiseled granite speckle + inlaid gold runic circle
    for (let i = 0; i < 2400; i++) {
      const x = ((i * 73.13) % size),
        y = ((i * 137.71) % size);
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.09)";
      ctx.fillRect(x, y, 2 + (i % 3), 2 + ((i + 1) % 3));
    }
    ctx.strokeStyle = "rgba(255, 206, 94, 0.72)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.84, 0, PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.74, 0, PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rad * 0.74, cy + Math.sin(a) * rad * 0.74);
      ctx.lineTo(cx + Math.cos(a) * rad * 0.84, cy + Math.sin(a) * rad * 0.84);
      ctx.stroke();
    }
  } else {
    // Organic annual growth rings
    for (let r = 14; r < rad * 0.94; r += 8 + (r % 5)) {
      ctx.strokeStyle = pal.ring;
      ctx.globalAlpha = 0.22 + (r / rad) * 0.25;
      ctx.lineWidth = 1.4 + (r % 3) * 0.6;
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * PI * 2;
        const wob =
          Math.sin(a * 3 + r * 0.05) * 4 + Math.cos(a * 5 - r * 0.03) * 2.5;
        const px = cx + Math.cos(a) * (r + wob);
        const py = cy + Math.sin(a) * (r + wob);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Radial seasoning checks / cracks
    for (let i = 0; i < 9; i++) {
      const a = i * 0.72 + 0.3;
      const len = rad * (0.45 + (i % 3) * 0.18);
      ctx.strokeStyle = style === "charred-ember" ? "rgba(255,95,20,0.75)" : "rgba(25,12,4,0.45)";
      ctx.lineWidth = style === "charred-ember" ? 3.2 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
      ctx.lineTo(cx + Math.cos(a + 0.04) * len, cy + Math.sin(a + 0.04) * len);
      ctx.stroke();
    }
    // Weathered axe-chop scar marks in the center
    ctx.strokeStyle = pal.scar;
    ctx.globalAlpha = style === "charred-ember" ? 0.35 : 0.28;
    for (let i = 0; i < 18; i++) {
      const ox = Math.sin(i * 4.3) * rad * 0.32;
      const oy = Math.cos(i * 2.9) * rad * 0.32;
      const ang = (i * 1.1) % PI;
      const half = 16 + (i % 4) * 8;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + ox - Math.cos(ang) * half, cy + oy - Math.sin(ang) * half);
      ctx.lineTo(cx + ox + Math.cos(ang) * half, cy + oy + Math.sin(ang) * half);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (style === "mossy-ancient") {
      // Soft mossy patches creeping over outer rim
      for (let i = 0; i < 24; i++) {
        const a = i * 0.57;
        const dist = rad * (0.76 + (i % 3) * 0.07);
        const mx = cx + Math.cos(a) * dist,
          my = cy + Math.sin(a) * dist;
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 38);
        mg.addColorStop(0, "rgba(74, 118, 48, 0.85)");
        mg.addColorStop(1, "rgba(52, 86, 34, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 38, 0, PI * 2);
        ctx.fill();
      }
    } else if (style === "frostbite-stump") {
      const fg = ctx.createRadialGradient(cx, cy, rad * 0.55, cx, cy, rad);
      fg.addColorStop(0, "rgba(220,245,255,0)");
      fg.addColorStop(1, "rgba(225,248,255,0.82)");
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, size, size);
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  stumpTexCache.set(style, tex);
  return tex;
}
function contourBand(poly, yCenter, bandH, radialOut, mat) {
  const n = poly.length;
  const pos = [];
  const idx = [];
  const y0 = yCenter - bandH / 2,
    y1 = yCenter + bandH / 2;
  for (let i = 0; i <= n; i++) {
    const p = poly[i % n];
    const d = Math.hypot(p.x, p.z) || 1;
    const ox = p.x + (p.x / d) * radialOut;
    const oz = p.z + (p.z / d) * radialOut;
    pos.push(ox, y0, oz, ox, y1, oz);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
function contourTopCap(poly, yTop, mat) {
  const shape = new T.Shape();
  poly.forEach((p, i) => {
    if (i === 0) shape.moveTo(p.x, -p.z);
    else shape.lineTo(p.x, -p.z);
  });
  shape.closePath();
  const geo = new T.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / (R * 2.08) + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / (R * 2.08) + 0.5;
  }
  geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
  const mesh = new T.Mesh(geo, mat);
  mesh.rotation.x = -PI / 2;
  mesh.position.y = yTop;
  mesh.receiveShadow = true;
  return mesh;
}
const stumpLoader = new T.TextureLoader();
function loadStumpTex(filename, repeatU = 1) {
  const key = `${filename}@${repeatU}`;
  if (stumpTexCache.has(key)) return stumpTexCache.get(key);
  const url = new URL(`./stumps/${filename}`, import.meta.url).href;
  const tex = stumpLoader.load(url, () => {
    renderer.shadowMap.needsUpdate = true;
    if (paused) renderer.render(scene, camera);
  });
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatU > 1) {
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.ClampToEdgeWrapping;
    tex.repeat.set(repeatU, 1);
  }
  stumpTexCache.set(key, tex);
  return tex;
}
function contourSide(poly, height, mat) {
  const n = poly.length;
  const pos = [];
  const uv = [];
  const idx = [];
  const y0 = -height / 2,
    y1 = height / 2;
  let totalLen = 0;
  const cum = [0];
  for (let i = 0; i < n; i++) {
    const a = poly[i],
      b = poly[(i + 1) % n];
    totalLen += Math.hypot(b.x - a.x, b.z - a.z);
    cum.push(totalLen);
  }
  for (let i = 0; i <= n; i++) {
    const p = poly[i % n];
    const u = cum[i] / (totalLen || 1);
    pos.push(p.x, y0, p.z, p.x, y1, p.z);
    uv.push(u, 0, u, 1);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
function rebuildStump(blockId = "seasoned-oak") {
  while (stump.children.length) {
    const child = stump.children[0];
    stump.remove(child);
    child.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => m?.dispose?.());
      }
    });
  }
  const addTimberBase = (woodKind = 0, tintHex = null, darkScale = 1) => {
    const base = timber(stumpPoly, H, true, 0, false, woodKind);
    if (tintHex !== null || darkScale !== 1) {
      const cloneMat = (m) => {
        const c = m.clone();
        if (tintHex !== null) c.color.multiply(new T.Color(tintHex));
        if (darkScale !== 1) c.color.multiplyScalar(darkScale);
        return c;
      };
      base.material = Array.isArray(base.material)
        ? base.material.map(cloneMat)
        : cloneMat(base.material);
    }
    stump.add(base);
    return base;
  };
  const addTopCap = (style, extra = {}) => {
    const mat = new T.MeshStandardMaterial({
      map: makeStumpTopTexture(style),
      roughness: 0.88,
      metalness: 0.04,
      ...extra,
    });
    stump.add(contourTopCap(stumpPoly, H / 2 + 0.005, mat));
  };
  const addTexturedStump = ({
    poly = stumpPoly,
    sideFile,
    topFile,
    repeatU = 3,
    sideExtra = {},
    topExtra = {},
  }) => {
    const sideMat = new T.MeshStandardMaterial({
      map: loadStumpTex(sideFile, repeatU),
      roughness: 0.9,
      metalness: 0.04,
      side: T.DoubleSide,
      ...sideExtra,
    });
    const topMat = new T.MeshStandardMaterial({
      map: loadStumpTex(topFile, 1),
      roughness: 0.86,
      metalness: 0.04,
      ...topExtra,
    });
    stump.add(contourSide(poly, H, sideMat));
    stump.add(contourTopCap(poly, H / 2 + 0.002, topMat));
  };
  if (blockId === "birch-stump") {
    addTexturedStump({
      sideFile: "birch-side.jpg",
      topFile: "birch-top.jpg",
      repeatU: 3,
    });
  } else if (blockId === "iron-banded") {
    addTimberBase(0, 0xcab094, 0.78);
    addTopCap("iron-banded");
    const ironMat = new T.MeshStandardMaterial({
      color: 0x383c42,
      roughness: 0.44,
      metalness: 0.84,
      side: T.DoubleSide,
    });
    const rivetMat = new T.MeshStandardMaterial({
      color: 0x7c828c,
      roughness: 0.32,
      metalness: 0.9,
    });
    for (const bandY of [H * 0.27, -H * 0.14]) {
      stump.add(contourBand(stumpPoly, bandY, 0.135, 0.024, ironMat));
      for (let i = 0; i < 14; i++) {
        const p = stumpPoly[Math.floor((i / 14) * stumpPoly.length)];
        const d = Math.hypot(p.x, p.z) || 1;
        const rivet = new T.Mesh(new T.SphereGeometry(0.032, 8, 6), rivetMat);
        rivet.position.set(
          p.x + (p.x / d) * 0.034,
          bandY,
          p.z + (p.z / d) * 0.034,
        );
        stump.add(rivet);
      }
    }
  } else if (blockId === "mossy-ancient") {
    addTexturedStump({
      sideFile: "moss-side.jpg",
      topFile: "moss-top.jpg",
      repeatU: 3,
      sideExtra: { roughness: 0.95 },
      topExtra: { roughness: 0.92 },
    });
  } else if (blockId === "charred-ember") {
    addTexturedStump({
      sideFile: "ember-side.jpg",
      topFile: "ember-top.jpg",
      repeatU: 3,
      sideExtra: {
        emissiveMap: loadStumpTex("ember-side.jpg", 3),
        emissive: 0xff5a18,
        emissiveIntensity: 0.45,
        roughness: 0.92,
      },
      topExtra: {
        emissiveMap: loadStumpTex("ember-top.jpg", 1),
        emissive: 0xff5a18,
        emissiveIntensity: 0.55,
        roughness: 0.9,
      },
    });
  } else if (blockId === "frostbite-stump") {
    addTexturedStump({
      sideFile: "frost-side.jpg",
      topFile: "frost-top.jpg",
      repeatU: 3,
      sideExtra: { roughness: 0.62, metalness: 0.08 },
      topExtra: { roughness: 0.52, metalness: 0.1 },
    });
  } else if (blockId === "runed-granite") {
    const stonePoly = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * PI * 2;
      return { x: Math.cos(a) * R, z: Math.sin(a) * R };
    });
    addTexturedStump({
      poly: stonePoly,
      sideFile: "granite-side.jpg",
      topFile: "granite-top.jpg",
      repeatU: 2,
      sideExtra: { roughness: 0.78, metalness: 0.22 },
      topExtra: { roughness: 0.74, metalness: 0.24 },
    });
  } else {
    addTimberBase(0);
    addTopCap("seasoned-oak");
  }
  renderer.shadowMap.needsUpdate = true;
}
rebuildStump("seasoned-oak");
function shade(size, y, opacity) {
  let sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  let ctx = sheet.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#100703");
  g.addColorStop(0.57, "#100703cb");
  g.addColorStop(1, "#10070300");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  let plane = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(sheet),
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -PI / 2;
  plane.position.y = y;
  scene.add(plane);
  return plane;
}
shade(6.6, -H, 0.93);
let contact = shade(3.35, 0.008, 0.85);
const floor = new T.Mesh(
  new T.PlaneGeometry(30, 30),
  new T.ShadowMaterial({ opacity: 0.34 }),
);
floor.receiveShadow = true;
floor.rotation.x = -PI / 2;
floor.position.y = -H - 0.01;
scene.add(floor);
const tool = await axe();
scene.add(tool);
const weatherTick = atmosphere(scene, hemi, sun, rim, tool);
const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
let kind = 0,
  splitNumber = 0,
  finishedNumber = 0,
  sourceLogId = null,
  axeId = 0,
  asmrAxe = asmrAxeProfile(null),
  stackMode = "manual",
  interfaceHidden = false;
let active,
  poly,
  queue = [],
  pieces = [],
  chips = [],
  h,
  whoosh,
  time = 0,
  phase = "idle",
  age = 0,
  buffered,
  targetZ = 0,
  cut,
  aim = 0,
  power = 0,
  damage = 0,
  knots = [],
  cracks = [],
  paused = false,
  rounds = 0,
  shift,
  depth,
  glancing = false,
  logRockX = 0,
  logRockZ = 0,
  logRockVelX = 0,
  logRockVelZ = 0,
  thunderHits = 0,
  wallAlmostNoticed = false,
  wallCompleting = false,
  wallFinishTimer = 0,
  devIntroStage = "none",
  devPullAge = 0,
  devStackTipShown = false,
  asmrBannerTimer = 0,
  asmrMastery = isASMR ? readMastery(localStorage) : null;
function formatCompactTimber(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}k`;
  return n.toLocaleString("en-US");
}
function refreshTimberUI() {
  if (!isASMR || !asmrMastery) return;
  const countEl = $("#asmr-timber-count");
  if (countEl) countEl.textContent = formatCompactTimber(asmrMastery.timber);
  const totalEl = $("#upgrades-timber-total");
  if (totalEl) totalEl.textContent = asmrMastery.timber.toLocaleString("en-US");
  const pill = $("#asmr-timber");
  if (pill) {
    const canBuyUpgrade = [
      "power",
      "rhythm",
      "stacking",
      "stackBatch",
      "doubleStrike",
      "critChance",
      "critDamage",
    ].some((k) => asmrMastery.timber >= masteryCost(k, asmrMastery[k]));
    const canBuyAxe = asmrConfiguration.cosmetics.axe.some(
      (a) =>
        !isAxeUnlocked(asmrMastery, a.id) &&
        asmrMastery.timber >= (a.cost ?? Infinity),
    );
    const canBuySpecies = asmrSpecies
      .slice(0, 6)
      .some(
        (sp) =>
          !isSpeciesUnlocked(asmrMastery, sp.id) &&
          asmrMastery.timber >= (sp.unlockCost ?? Infinity),
      );
    pill.classList.toggle("can-upgrade", canBuyUpgrade || canBuyAxe || canBuySpecies);
  }
  refreshAchievementBadge();
}
function totalAsmrBillets() {
  return (player?.stats?.collected ?? []).reduce((sum, n) => sum + (n || 0), 0);
}
function addAsmrTimber(amount) {
  if (!isASMR || !asmrMastery || !amount) return;
  const exact = amount * blockTimberMultiplier(totalAsmrBillets());
  const total = (asmrMastery.timberFrac ?? 0) + Math.max(0, exact);
  const whole = Math.floor(total);
  asmrMastery.timber += whole;
  asmrMastery.timberFrac = total - whole;
  saveMastery(localStorage, asmrMastery);
  refreshTimberUI();
}
let asmrQuest = isASMR && asmrMastery ? readQuest(localStorage, asmrMastery) : null;
let rapidHitTimes = [];
function refreshQuestUI() {
  if (!isASMR || !asmrQuest) return;
  const btn = $("#asmr-quest");
  if (!btn) return;
  const ready = asmrQuest.progress >= asmrQuest.target;
  const pct = Math.min(100, Math.round((asmrQuest.progress / asmrQuest.target) * 100));
  const textEl = $("#asmr-quest-text");
  const metaEl = $("#asmr-quest-meta");
  const barEl = $("#asmr-quest-bar");
  btn.classList.toggle("ready", ready);
  if (textEl) textEl.textContent = ready ? `Order complete!` : asmrQuest.title;
  if (metaEl) {
    metaEl.textContent = ready
      ? `Tap to claim +${formatCompactTimber(asmrQuest.reward)} 🪵`
      : `${asmrQuest.progress.toLocaleString("en-US")}/${asmrQuest.target.toLocaleString("en-US")} · +${formatCompactTimber(asmrQuest.reward)} 🪵`;
  }
  if (barEl) barEl.style.width = `${pct}%`;
}
function progressAsmrQuest(type, amount = 1) {
  if (!isASMR || !asmrQuest || devIntroStage !== "none") return;
  if (asmrQuest.type !== type || asmrQuest.progress >= asmrQuest.target) return;
  asmrQuest.progress = Math.min(asmrQuest.target, asmrQuest.progress + amount);
  if (asmrQuest.progress >= asmrQuest.target && !asmrQuest.notified) {
    asmrQuest.notified = true;
    audio.land(0.45, 0);
  }
  saveQuest(localStorage, asmrQuest);
  refreshQuestUI();
}
function recordRapidHit() {
  if (!isASMR || !asmrQuest || devIntroStage !== "none") return;
  if (asmrQuest.type !== "rapid" || asmrQuest.progress >= asmrQuest.target) return;
  const now = performance.now();
  rapidHitTimes.push(now);
  rapidHitTimes = rapidHitTimes.filter((t) => now - t <= 10000);
  asmrQuest.progress = Math.min(asmrQuest.target, rapidHitTimes.length);
  if (asmrQuest.progress >= asmrQuest.target && !asmrQuest.notified) {
    asmrQuest.notified = true;
    audio.land(0.45, 0);
    saveQuest(localStorage, asmrQuest);
  }
  refreshQuestUI();
}
function pruneRapidHits() {
  if (!isASMR || !asmrQuest || asmrQuest.type !== "rapid") return;
  if (asmrQuest.progress >= asmrQuest.target || !rapidHitTimes.length) return;
  const now = performance.now();
  const prev = rapidHitTimes.length;
  rapidHitTimes = rapidHitTimes.filter((t) => now - t <= 10000);
  if (rapidHitTimes.length !== prev) {
    asmrQuest.progress = rapidHitTimes.length;
    refreshQuestUI();
  }
}
function claimAsmrQuest() {
  if (!isASMR || !asmrQuest || asmrQuest.progress < asmrQuest.target) return;
  const reward = asmrQuest.reward;
  const doneCount = (asmrQuest.completed ?? 0) + 1;
  const prevType = asmrQuest.type;
  rapidHitTimes = [];
  addAsmrTimber(reward);
  audio.woodpileComplete();
  showAsmrBanner(
    {
      kicker: `ORDER #${doneCount} COMPLETE`,
      title: `+${reward.toLocaleString("en-US")} 🪵 Timber`,
      note: "New woodshed order posted",
    },
    3200,
  );
  asmrQuest = createAsmrQuest(asmrMastery, doneCount, prevType);
  saveQuest(localStorage, asmrQuest);
  refreshQuestUI();
  refreshAchievementBadge();
}
let asmrAch = isASMR ? readAchievements(localStorage) : null;
function achievementMetric(id) {
  if (!player) return 0;
  if (id === "billets") return totalAsmrBillets();
  if (id === "crits") return player.stats?.criticalHits ?? 0;
  if (id === "strikes") return player.stats?.validStrikes ?? 0;
  if (id === "piles") return player.stats?.woodpiles ?? 0;
  if (id === "orders") return asmrQuest?.completed ?? 0;
  if (id === "doubles") return asmrAch?.doubles ?? 0;
  if (id === "mastery") {
    return (
      (asmrMastery?.power ?? 0) +
      (asmrMastery?.rhythm ?? 0) +
      (asmrMastery?.stacking ?? 0) +
      (asmrMastery?.stackBatch ?? 0) +
      (asmrMastery?.doubleStrike ?? 0) +
      (asmrMastery?.critChance ?? 0) +
      (asmrMastery?.critDamage ?? 0)
    );
  }
  return 0;
}
function claimableAchievementCount() {
  if (!isASMR || !asmrAch) return 0;
  let n = 0;
  for (const def of asmrAchievementDefs) {
    const lv = asmrAch.claimed[def.id] ?? 0;
    if (lv < def.targets.length && achievementMetric(def.id) >= def.targets[lv]) {
      n++;
    }
  }
  return n;
}
function refreshAchievementBadge() {
  if (!isASMR || !asmrAch) return;
  const btn = $("#asmr-ach-btn");
  const dot = $("#asmr-ach-dot");
  if (!btn || !dot) return;
  const ready = claimableAchievementCount();
  btn.classList.toggle("has-claim", ready > 0);
  dot.hidden = ready <= 0;
  if (ready > 0) dot.textContent = String(ready);
}
function renderAchievementsDialog() {
  if (!isASMR || !asmrAch) return;
  const list = $("#asmr-ach-list");
  const summary = $("#ach-summary");
  const totalTiers = asmrAchievementDefs.reduce((s, d) => s + d.targets.length, 0);
  const claimedTiers = asmrAchievementDefs.reduce((s, d) => s + (asmrAch.claimed[d.id] ?? 0), 0);
  if (summary) summary.textContent = `${claimedTiers} / ${totalTiers}`;
  if (!list) return;
  list.innerHTML = asmrAchievementDefs
    .map((def) => {
      const lv = asmrAch.claimed[def.id] ?? 0;
      const maxLv = def.targets.length;
      const maxed = lv >= maxLv;
      const val = achievementMetric(def.id);
      const target = maxed ? def.targets[maxLv - 1] : def.targets[lv];
      const reward = maxed ? 0 : def.rewards[lv];
      const canClaim = !maxed && val >= target;
      const pct = maxed ? 100 : Math.min(100, Math.round((val / target) * 100));
      return `<div class="upgrade-card">
        <div class="upgrade-head">
          <strong>${def.name}</strong>
          <span>Lv ${lv} / ${maxLv}</span>
        </div>
        <p class="upgrade-desc">${def.desc}</p>
        <div class="upgrade-foot">
          <div class="upgrade-meta">
            <em>${maxed ? "All 10 tiers complete" : `${val.toLocaleString("en-US")} / ${target.toLocaleString("en-US")}`}</em>
            <small>${maxed ? "Mastered 🏆" : `Reward: +${reward.toLocaleString("en-US")} 🪵`}</small>
          </div>
          <button type="button" class="upgrade-btn" data-ach-claim="${def.id}" ${canClaim ? "" : "disabled"}>${maxed ? "Done" : canClaim ? `Claim +${formatCompactTimber(reward)} 🪵` : `${pct}%`}</button>
        </div>
        <div class="upgrade-bar"><i style="width:${pct}%"></i></div>
      </div>`;
    })
    .join("");
}
function claimAsmrAchievement(id) {
  if (!isASMR || !asmrAch) return;
  const def = asmrAchievementDefs.find((d) => d.id === id);
  if (!def) return;
  const lv = asmrAch.claimed[id] ?? 0;
  if (lv >= def.targets.length) return;
  if (achievementMetric(id) < def.targets[lv]) return;
  const reward = def.rewards[lv];
  asmrAch.claimed[id] = lv + 1;
  saveAchievements(localStorage, asmrAch);
  addAsmrTimber(reward);
  audio.woodpileComplete();
  renderAchievementsDialog();
  refreshAchievementBadge();
}
function showAsmrBanner(content, ms = 3600) {
  const banner = $("#asmr-discovery");
  if (!banner) return;
  if (typeof content === "string") {
    banner.textContent = content;
  } else {
    banner.innerHTML =
      (content.kicker ? `<small>${content.kicker}</small>` : "") +
      (content.title ? `<strong>${content.title}</strong>` : "") +
      (content.note ? `<em>${content.note}</em>` : "");
  }
  banner.hidden = false;
  clearTimeout(asmrBannerTimer);
  if (ms > 0) {
    asmrBannerTimer = setTimeout(() => {
      banner.hidden = true;
    }, ms);
  }
}
const debris = new T.BoxGeometry(1, 1, 1),
  tones = [0x865331, 0xc58245, 0xf7c37a, 0xffdb94].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
const barkTones = [0x4b3321, 0x62442c, 0x3a2618, 0x7a5638].map(
  (color) => new T.MeshStandardMaterial({ color, roughness: 0.92 }),
);
const elementLight = new T.PointLight(0xff7a22, 0, 5.4, 1.5);
scene.add(elementLight);
const sparkGeo = new T.OctahedronGeometry(0.036, 0);
const fireSparkMats = [0xff4d00, 0xff8c1a, 0xffcf4d].map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
);
const thunderSparkMats = [0x3bc2ff, 0x8fe4ff, 0xe8fbff].map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
);
const frostSparkMats = [0x9eeeff, 0xd8f8ff, 0xffffff].map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
);
const sunSparkMats = [0xffc940, 0xffe68a, 0xfff7cf].map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
);
const voidSparkMats = [0x8b42ff, 0xc382ff, 0xf0d8ff].map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
);
const sylvanSparkMats = [0x86e86b, 0xdff57a, 0xffbe42].map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
);
const sparkPools = {
  fire: fireSparkMats,
  thunder: thunderSparkMats,
  frost: frostSparkMats,
  sun: sunSparkMats,
  void: voidSparkMats,
  sylvan: sylvanSparkMats,
};
const boltMat = new T.LineBasicMaterial({
  color: 0xaeeeff,
  transparent: true,
  opacity: 0.95,
  blending: T.AdditiveBlending,
  depthWrite: false,
});
let sparks = [],
  bolts = [],
  elementFlash = 0,
  emberCarry = 0,
  arcCooldown = 0.25;
const elemA = new V(),
  elemB = new V();
function spawnSpark(x, y, z, vx, vy, vz, element, life, size) {
  if (sparks.length >= 44) {
    const oldest = sparks.shift();
    scene.remove(oldest.mesh);
  }
  const pool = sparkPools[element] ?? thunderSparkMats;
  const mesh = new T.Mesh(sparkGeo, pool[(Math.random() * pool.length) | 0]);
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(size);
  scene.add(mesh);
  const gravity =
    element === "fire"
      ? 1.8
      : element === "sun" || element === "sylvan"
        ? 0.45
        : element === "void"
          ? 0.9
          : element === "frost"
            ? -3.4
            : -7.5;
  const swirl =
    element === "fire" || element === "sylvan"
      ? (Math.random() - 0.5) * 2.2
      : element === "frost" || element === "sun" || element === "void"
        ? (Math.random() - 0.5) * 1.4
        : 0;
  sparks.push({
    mesh,
    v: new V(vx, vy, vz),
    t: 0,
    life,
    size,
    gravity,
    swirl,
  });
}
function spawnBolt(ax, ay, az, bx, by, bz, jitter = 0.14, segs = 6, life = 0.11) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const edge = i === 0 || i === segs ? 0 : 1;
    pts.push(
      new V(
        mix(ax, bx, f) + (Math.random() - 0.5) * jitter * edge,
        mix(ay, by, f) + (Math.random() - 0.5) * jitter * edge,
        mix(az, bz, f) + (Math.random() - 0.5) * jitter * 0.5 * edge,
      ),
    );
  }
  const geo = new T.BufferGeometry().setFromPoints(pts);
  const line = new T.Line(geo, boltMat);
  scene.add(line);
  bolts.push({ line, t: 0, life });
}
function triggerElementImpact(element, x, y, z, broken, surge = false) {
  if (element === "fire") {
    elementFlash = broken ? 2.4 : 1.45;
    const count = broken ? 20 : 11;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * PI * 2;
      const spd = (broken ? 1.1 : 0.7) + Math.random() * 1.4;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.24,
        y + 0.04,
        z + (Math.random() - 0.5) * 0.24,
        Math.cos(a) * spd,
        1.2 + Math.random() * (broken ? 2.6 : 1.7),
        Math.sin(a) * spd * 0.7,
        "fire",
        0.55 + Math.random() * 0.55,
        0.75 + Math.random() * 0.85,
      );
    }
    audio.fireImpact(broken, x * 0.5);
  } else if (element === "thunder") {
    elementFlash = surge ? 3.8 : broken ? 2.6 : 1.8;
    const count = surge ? 20 : 11;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * PI * 2;
      const spd = (surge ? 2.1 : 1.3) + Math.random() * 1.8;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.2,
        y + 0.06,
        z + (Math.random() - 0.5) * 0.2,
        Math.cos(a) * spd,
        1.4 + Math.random() * 2.4,
        Math.sin(a) * spd * 0.7,
        "thunder",
        0.24 + Math.random() * 0.22,
        0.65 + Math.random() * 0.75,
      );
    }
    const boltCount = surge ? 3 : 2;
    for (let b = 0; b < boltCount; b++) {
      const spread = surge ? 0.85 : 0.52;
      spawnBolt(
        x + (Math.random() - 0.5) * 0.28,
        y + (surge ? 1.35 : 0.75),
        z + 0.14,
        x + (Math.random() - 0.5) * spread,
        y - (broken ? 0.25 : 0.05),
        z + (Math.random() - 0.5) * 0.36,
        surge ? 0.26 : 0.16,
        surge ? 8 : 6,
        surge ? 0.2 : 0.12,
      );
    }
    audio.thunderImpact(surge, broken, x * 0.5);
  } else if (element === "storm") {
    elementFlash = 5.6;
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * PI * 2;
      const spd = 1.8 + Math.random() * 2.8;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.34,
        y + 0.08,
        z + (Math.random() - 0.5) * 0.34,
        Math.cos(a) * spd,
        1.8 + Math.random() * 3.4,
        Math.sin(a) * spd * 0.75,
        "thunder",
        0.28 + Math.random() * 0.32,
        0.85 + Math.random() * 1.05,
      );
    }
    // Towering sky-to-log main thunderbolt + parallel hot core
    spawnBolt(x + (Math.random() - 0.5) * 0.4, y + 5.2, z + 0.2, x, y - 0.12, z + 0.08, 0.46, 12, 0.28);
    spawnBolt(x + (Math.random() - 0.5) * 0.25, y + 4.8, z + 0.24, x + 0.06, y - 0.08, z + 0.1, 0.3, 10, 0.22);
    // 5 outward branching lightning forks crackling across the log and stump
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * PI * 2 + Math.random() * 0.6;
      const reach = 0.75 + Math.random() * 0.95;
      spawnBolt(
        x + (Math.random() - 0.5) * 0.2,
        y + 0.15 + Math.random() * 0.9,
        z + 0.16,
        x + Math.cos(ang) * reach,
        y - 0.25 + (Math.random() - 0.5) * 0.45,
        z + Math.sin(ang) * reach * 0.55,
        0.28,
        7,
        0.18 + Math.random() * 0.1,
      );
    }
    audio.stormThunder(x * 0.5);
  } else if (element === "frost") {
    elementFlash = broken ? 2.8 : 1.65;
    const count = broken ? 24 : 13;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * PI * 2;
      const spd = (broken ? 1.35 : 0.85) + Math.random() * 1.9;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.28,
        y + 0.05,
        z + (Math.random() - 0.5) * 0.28,
        Math.cos(a) * spd,
        1.1 + Math.random() * (broken ? 2.5 : 1.6),
        Math.sin(a) * spd * 0.75,
        "frost",
        0.5 + Math.random() * 0.5,
        0.8 + Math.random() * 0.95,
      );
    }
    audio.frostImpact(broken, x * 0.5);
  } else if (element === "sun") {
    elementFlash = broken ? 2.6 : 1.5;
    const count = broken ? 20 : 10;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * PI * 2;
      const spd = (broken ? 1.1 : 0.65) + Math.random() * 1.4;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.28,
        y + 0.05,
        z + (Math.random() - 0.5) * 0.28,
        Math.cos(a) * spd,
        0.9 + Math.random() * 1.8,
        Math.sin(a) * spd * 0.7,
        "sun",
        0.65 + Math.random() * 0.55,
        0.7 + Math.random() * 0.85,
      );
    }
    audio.sunImpact(broken, x * 0.5);
  } else if (element === "void") {
    elementFlash = broken ? 3.1 : 1.8;
    const count = broken ? 22 : 12;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * PI * 2;
      const spd = (broken ? 1.4 : 0.9) + Math.random() * 1.7;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.25,
        y + 0.06,
        z + (Math.random() - 0.5) * 0.25,
        Math.cos(a) * spd,
        0.7 + Math.random() * 1.9,
        Math.sin(a) * spd * 0.7,
        "void",
        0.45 + Math.random() * 0.4,
        0.75 + Math.random() * 0.85,
      );
    }
    audio.obsidianImpact(broken, x * 0.5);
  } else if (element === "sylvan") {
    elementFlash = broken ? 2.1 : 1.25;
    const count = broken ? 18 : 9;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * PI * 2;
      const spd = (broken ? 0.95 : 0.55) + Math.random() * 1.1;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.3,
        y + 0.06,
        z + (Math.random() - 0.5) * 0.3,
        Math.cos(a) * spd,
        0.75 + Math.random() * 1.4,
        Math.sin(a) * spd * 0.7,
        "sylvan",
        0.8 + Math.random() * 0.65,
        0.65 + Math.random() * 0.75,
      );
    }
    audio.sylvanImpact(broken, x * 0.5);
  } else if (element === "dev") {
    elementFlash = 2.2;
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * PI * 2;
      const spd = 1.2 + Math.random() * 1.8;
      spawnSpark(
        x + (Math.random() - 0.5) * 0.2,
        y + 0.05,
        z + (Math.random() - 0.5) * 0.2,
        Math.cos(a) * spd,
        1.1 + Math.random() * 1.8,
        Math.sin(a) * spd * 0.7,
        "sylvan",
        0.3 + Math.random() * 0.25,
        0.65 + Math.random() * 0.65,
      );
    }
  }
}
function updateElementals(dt) {
  const elem = isASMR ? asmrAxe.element : null;
  elementFlash = Math.max(0, elementFlash - dt * 7.5);
  if (elem && tool.visible) {
    tool.updateMatrixWorld();
    tool.localToWorld(elemA.set(0.05, 0.34, 0.18));
    elementLight.position.copy(elemA);
    if (elem === "fire") {
      elementLight.color.setHex(0xff7824);
      elementLight.intensity =
        1.15 + 0.28 * Math.sin(time * 9.5) + 0.16 * Math.sin(time * 17.3) + elementFlash;
      emberCarry += dt;
      if (emberCarry >= 0.075) {
        emberCarry = 0;
        tool.localToWorld(
          elemB.set((Math.random() - 0.5) * 0.58, Math.random() * 0.42, 0.06),
        );
        spawnSpark(
          elemB.x,
          elemB.y,
          elemB.z,
          (Math.random() - 0.5) * 0.35,
          0.65 + Math.random() * 0.75,
          (Math.random() - 0.5) * 0.2,
          "fire",
          0.55 + Math.random() * 0.45,
          0.55 + Math.random() * 0.55,
        );
      }
    } else if (elem === "thunder") {
      const charged =
        asmrAxe.chargeEvery && thunderHits % asmrAxe.chargeEvery === asmrAxe.chargeEvery - 1;
      elementLight.color.setHex(0x56ceff);
      elementLight.intensity =
        (charged ? 0.95 : 0.48) + 0.18 * Math.sin(time * 13) + elementFlash;
      arcCooldown -= dt;
      if (arcCooldown <= 0) {
        arcCooldown = charged
          ? 0.14 + Math.random() * 0.18
          : 0.24 + Math.random() * 0.42;
        tool.localToWorld(elemA.set(-0.32 + Math.random() * 0.25, 0.04 + Math.random() * 0.2, 0.06));
        tool.localToWorld(elemB.set(0.15 + Math.random() * 0.32, 0.35 + Math.random() * 0.48, 0.06));
        spawnBolt(elemA.x, elemA.y, elemA.z, elemB.x, elemB.y, elemB.z, charged ? 0.18 : 0.12, 5, 0.085);
      }
    } else if (elem === "storm") {
      elementLight.color.setHex(0x6ad8ff);
      elementLight.intensity =
        1.45 + 0.35 * Math.sin(time * 16) + 0.25 * Math.sin(time * 29) + elementFlash;
      arcCooldown -= dt;
      if (arcCooldown <= 0) {
        arcCooldown = 0.06 + Math.random() * 0.075;
        // Arc 1: crackling across the massive bearded blade & runic cheek
        tool.localToWorld(elemA.set(-0.5 + Math.random() * 0.4, 0.05 + Math.random() * 0.45, 0.08));
        tool.localToWorld(elemB.set(0.2 + Math.random() * 0.65, 0.45 + Math.random() * 0.95, 0.08));
        spawnBolt(elemA.x, elemA.y, elemA.z, elemB.x, elemB.y, elemB.z, 0.24, 6, 0.095);
        // Arc 2: lightning leaping off the axe head outward into the air!
        tool.localToWorld(elemA.set(-0.2 + Math.random() * 0.5, 0.25 + Math.random() * 0.75, 0.1));
        const ang = Math.random() * PI * 2;
        const len = 0.55 + Math.random() * 0.75;
        spawnBolt(
          elemA.x,
          elemA.y,
          elemA.z,
          elemA.x + Math.cos(ang) * len,
          elemA.y + Math.sin(ang) * len,
          elemA.z + (Math.random() - 0.5) * 0.35,
          0.26,
          6,
          0.09,
        );
        // Popping electric sparks flying off the head
        spawnSpark(
          elemA.x,
          elemA.y,
          elemA.z,
          (Math.random() - 0.5) * 2.2,
          0.8 + Math.random() * 1.9,
          (Math.random() - 0.5) * 1.1,
          "thunder",
          0.22 + Math.random() * 0.2,
          0.7 + Math.random() * 0.7,
        );
      }
    } else if (elem === "frost") {
      elementLight.color.setHex(0x9beeff);
      elementLight.intensity =
        0.95 + 0.18 * Math.sin(time * 6.5) + elementFlash;
      emberCarry += dt;
      if (emberCarry >= 0.065) {
        emberCarry = 0;
        tool.localToWorld(
          elemB.set((Math.random() - 0.5) * 0.65, Math.random() * 0.48, 0.08),
        );
        spawnSpark(
          elemB.x,
          elemB.y,
          elemB.z,
          (Math.random() - 0.5) * 0.3,
          -0.25 - Math.random() * 0.45,
          (Math.random() - 0.5) * 0.2,
          "frost",
          0.65 + Math.random() * 0.5,
          0.55 + Math.random() * 0.6,
        );
      }
    } else if (elem === "sun") {
      elementLight.color.setHex(0xffd05c);
      elementLight.intensity =
        1.15 + 0.2 * Math.sin(time * 5.2) + elementFlash;
      emberCarry += dt;
      if (emberCarry >= 0.095) {
        emberCarry = 0;
        tool.localToWorld(
          elemB.set((Math.random() - 0.5) * 0.72, Math.random() * 0.55, 0.08),
        );
        spawnSpark(
          elemB.x,
          elemB.y,
          elemB.z,
          (Math.random() - 0.5) * 0.25,
          0.25 + Math.random() * 0.45,
          (Math.random() - 0.5) * 0.15,
          "sun",
          0.8 + Math.random() * 0.55,
          0.5 + Math.random() * 0.55,
        );
      }
    } else if (elem === "void") {
      elementLight.color.setHex(0xa855ff);
      elementLight.intensity =
        1.05 + 0.25 * Math.sin(time * 8.4) + elementFlash;
      emberCarry += dt;
      if (emberCarry >= 0.08) {
        emberCarry = 0;
        tool.localToWorld(
          elemB.set((Math.random() - 0.5) * 0.68, Math.random() * 0.45, 0.08),
        );
        spawnSpark(
          elemB.x,
          elemB.y,
          elemB.z,
          (Math.random() - 0.5) * 0.32,
          0.35 + Math.random() * 0.55,
          (Math.random() - 0.5) * 0.2,
          "void",
          0.6 + Math.random() * 0.45,
          0.55 + Math.random() * 0.55,
        );
      }
    } else if (elem === "sylvan") {
      elementLight.color.setHex(0xc8e858);
      elementLight.intensity =
        0.95 + 0.22 * Math.sin(time * 4.5) + elementFlash;
      emberCarry += dt;
      if (emberCarry >= 0.11) {
        emberCarry = 0;
        tool.localToWorld(
          elemB.set((Math.random() - 0.5) * 0.85, 0.1 + Math.random() * 0.65, 0.1),
        );
        spawnSpark(
          elemB.x,
          elemB.y,
          elemB.z,
          (Math.random() - 0.5) * 0.42,
          0.2 + Math.random() * 0.4,
          (Math.random() - 0.5) * 0.25,
          "sylvan",
          0.95 + Math.random() * 0.7,
          0.5 + Math.random() * 0.55,
        );
      }
    } else if (elem === "dev") {
      elementLight.color.setHex(0x2eff9b);
      elementLight.intensity =
        (devIntroStage === "stuck" ? 1.55 : 1.05) +
        0.28 * Math.sin(time * (devIntroStage === "stuck" ? 6.5 : 12)) +
        elementFlash;
      if (devIntroStage === "stuck") {
        emberCarry += dt;
        if (emberCarry >= 0.14) {
          emberCarry = 0;
          tool.localToWorld(
            elemB.set((Math.random() - 0.5) * 0.55, Math.random() * 0.4, 0.08),
          );
          spawnSpark(
            elemB.x,
            elemB.y,
            elemB.z,
            (Math.random() - 0.5) * 0.3,
            0.55 + Math.random() * 0.65,
            (Math.random() - 0.5) * 0.2,
            "sylvan",
            0.7 + Math.random() * 0.45,
            0.55 + Math.random() * 0.55,
          );
        }
      }
    }
  } else {
    elementLight.intensity = elementFlash;
  }
  sparks = sparks.filter((s) => {
    s.t += dt;
    if (s.t >= s.life) {
      scene.remove(s.mesh);
      return false;
    }
    s.v.y += s.gravity * dt;
    s.v.x += Math.sin(time * 9 + s.swirl) * s.swirl * dt;
    s.mesh.position.addScaledVector(s.v, dt);
    const remain = 1 - s.t / s.life;
    s.mesh.scale.setScalar(s.size * remain);
    return true;
  });
  bolts = bolts.filter((b) => {
    b.t += dt;
    if (b.t >= b.life) {
      scene.remove(b.line);
      b.line.geometry.dispose();
      return false;
    }
    return true;
  });
}
let sweeping = null;
const staticChips = [];
const goldChip = new T.MeshStandardMaterial({
  color: 0xc79539,
  roughness: 0.43,
  metalness: 0.3,
});
function chip(x, y, z, flying, golden = false) {
  let mesh = new T.Mesh(
    debris,
    golden ? goldChip : tones[Math.floor(rand() * 4)],
  );
  mesh.scale.set(
    0.02 + rand() * 0.046,
    0.009 + rand() * 0.019,
    0.035 + rand() * 0.16,
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = rand() * 6.28;
  scene.add(mesh);
  if (!flying) staticChips.push(mesh);
  if (flying)
    chips.push({
      mesh,
      v: new V(rand() * 8 - 4, rand() * 4 + 1, rand() * 6 - 2),
      t: 0,
    });
}
function barkChip(x, y, z, outX, outZ) {
  const isBark = rand() < 0.72;
  const palette = isBark ? barkTones : tones;
  const mesh = new T.Mesh(debris, palette[Math.floor(rand() * palette.length)]);
  mesh.scale.set(
    isBark ? 0.024 + rand() * 0.034 : 0.014 + rand() * 0.024,
    isBark ? 0.006 + rand() * 0.009 : 0.007 + rand() * 0.012,
    isBark ? 0.04 + rand() * 0.085 : 0.045 + rand() * 0.11,
  );
  mesh.position.set(x, y, z);
  mesh.rotation.set(rand() * 1.4, rand() * 6.28, rand() * 1.4);
  scene.add(mesh);
  chips.push({
    mesh,
    v: new V(
      outX * (2.6 + rand() * 3.0) + (rand() - 0.5) * 2.1,
      1.8 + rand() * 2.7,
      outZ * (2.0 + rand() * 2.4) + (rand() - 0.5) * 1.9,
    ),
    t: 0,
  });
}
for (let i = 0; i < 148; i++) {
  let a = rand() * PI * 2,
    r = 2.11 + rand() * 2.2;
  chip(Math.sin(a) * r, -H + 0.015, Math.cos(a) * r, false);
}
for (let i = 0; i < 32; i++) {
  let a = rand() * PI * 2,
    r = 1.6 + rand() * 0.38;
  chip(Math.sin(a) * r, 0.019, Math.cos(a) * r, false);
}
for (let mat of tones) {
  const subset = staticChips.filter((m) => m.material === mat);
  const batch = new T.InstancedMesh(debris, mat, subset.length);
  subset.forEach((m, i) => {
    m.updateMatrix();
    batch.setMatrixAt(i, m.matrix);
    scene.remove(m);
  });
  scene.add(batch);
}
function dispose(obj) {
  scene.remove(obj);
  obj.traverse((o) => {
    o.geometry?.dispose();
    if (o.material && !o.material.map) o.material.dispose();
  });
}
function setPhase(p) {
  age = 0;
  phase = p;
  canvas.dataset.phase = p;
}
const rackOverlay = $("#rack-overlay");
const stackCapacity = $("#stack-capacity");
const stackCount = stackCapacity.querySelector("span");
const stackProgress = stackCapacity.querySelector("progress");
const emptyLogs = $("#empty-logs");
const stackLayer = stackCapacityLayer(stackCapacity, canvas, scene, camera);
const yard = await piles(
  scene,
  dispose,
  shade,
  () => ({ width, height, tilt }),
  (count, capacity, top) => {
    const label = count + " / " + capacity;
    if (stackCount.textContent !== label) {
      stackCount.textContent = label;
      stackProgress.max = capacity;
      stackProgress.value = Math.min(count, capacity);
      stackProgress.setAttribute(
        "aria-valuetext",
        count + " of " + capacity + " pieces",
      );
      stackCapacity.classList.toggle("full", count >= capacity);
    }
    rackOverlay.style.setProperty("--rack-top", top + "dvh");
    stackLayer.invalidate();
  },
);
window.addEventListener("resize", yard.refresh);
const player = yard.player;
const saleTip = "Visit the Merchant to sell your firewood.";
function savedPreference(key, fallback) {
  try {
    return localStorage.getItem(preference(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function storePreference(key, value) {
  try {
    localStorage.setItem(preference(key), value);
  } catch {}
}
function formatPlayTime(seconds) {
  const total = Math.floor(seconds || 0),
    hours = Math.floor(total / 3600),
    minutes = Math.floor((total % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}
function refreshASMRStatistics() {
  if (!isASMR) return;
  const stats = player.stats ?? {};
  const logs = stats.logs ?? [];
  const collected = stats.collected ?? [];
  const wallPct = Math.round(yard.wallFill() * 100);
  const tuckBtn = $("#asmr-tuck");
  if (tuckBtn) tuckBtn.textContent = `Tidy woodpile (${wallPct}% full)`;
  const rows = [
    ["Completed woodpiles", stats.woodpiles ?? 0],
    ["Current woodpile", `${wallPct}%`],
    ["Original logs split", logs.reduce((sum, value) => sum + value, 0)],
    ["Total damage dealt", Math.round(stats.totalDamage ?? 0)],
    ["Axe strikes", stats.strikes ?? 0],
    ["Firewood pieces stacked", collected.reduce((sum, value) => sum + value, 0)],
    ["Golden Oak surprises", stats.golden ?? 0],
    ["Active play time", formatPlayTime(stats.activeSeconds ?? stats.seconds)],
    ...species.slice(0, 6).map(({ name }, i) => [`${name} logs`, logs[i] ?? 0]),
  ];
  const list = $("#asmr-statistics");
  if (list)
    list.innerHTML = rows
      .map(
        ([label, value]) =>
          `<dt>${label}</dt><dd>${typeof value === "number" ? value.toLocaleString("en-US") : value}</dd>`,
      )
      .join("");
}
function setupASMRControls() {
  if (!isASMR) return;
  $("#audio").checked = audio.enabled;
  $("#vibrate").checked = audio.haptic;
  const speciesSelect = $("#asmr-species");
  const syncSpeciesDropdown = () => {
    speciesSelect.innerHTML = asmrSpecies
      .slice(0, 6)
      .map((sp) => {
        const unlocked = isSpeciesUnlocked(asmrMastery, sp.id);
        return `<option value="${sp.id}"${unlocked ? "" : " disabled"}>${unlocked ? sp.name : `🔒 ${sp.name} (${sp.unlockCost.toLocaleString("en-US")} 🪵)`}</option>`;
      })
      .join("");
    speciesSelect.value = String(player.wood);
  };
  if (
    !Number.isInteger(player.wood) ||
    player.wood < 0 ||
    player.wood >= 6 ||
    !isSpeciesUnlocked(asmrMastery, player.wood)
  )
    player.wood = asmrConfiguration.selectedSpecies;
  syncSpeciesDropdown();
  speciesSelect.addEventListener("change", () => {
    const nextSp = Number(speciesSelect.value);
    if (!isSpeciesUnlocked(asmrMastery, nextSp)) {
      speciesSelect.value = String(player.wood);
      return;
    }
    player.wood = nextSp;
    yard.batch();
  });

  stackMode = savedPreference("stacking-mode", "manual");
  if (!asmrConfiguration.stackingModes.includes(stackMode)) stackMode = "manual";
  $("#stacking-mode").value = stackMode;
  $("#stacking-mode").addEventListener("change", (event) => {
    stackMode = asmrConfiguration.stackingModes.includes(event.target.value)
      ? event.target.value
      : "manual";
    storePreference("stacking-mode", stackMode);
  });

  const mix = audio.volumes();
  for (const [id, key] of [
    ["volume-master", "master"],
    ["volume-woodwork", "woodwork"],
    ["volume-ambience", "ambience"],
  ]) {
    const slider = $("#" + id);
    slider.value = String(Math.round(mix[key] * 100));
    slider.addEventListener("input", () =>
      audio.setVolumes({ [key]: Number(slider.value) / 100 }),
    );
  }

  const selectedCosmetics = readCosmetics(localStorage);
  asmrAxe = asmrAxeProfile(selectedCosmetics.axe);
  const cosmeticSelectors = {
    choppingBlock: "#cosmetic-block",
    axe: "#cosmetic-axe",
    woodshed: "#cosmetic-shed",
    lantern: "#cosmetic-lantern",
  };
  const axeIcons = {
    "camp-hatchet":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 6l4-2 2 5-4 2-2-1v9h-2.4V9.5L8.5 8.5 10 5l3 1z"/></svg>',
    "heritage-splitter":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.5 4l5.5-1.5 1.5 7-5.5 1.5-1.5-1v11h-2.5V9.5L7.5 8.5 9 4.5l3.5-.5z"/></svg>',
    "splitting-maul":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h6.5L19.5 3l1.5 9-8 1.5H11V21H8.4v-7.5H5v-9z"/></svg>',
    "inferno-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.8 2.6c.4 3-1.4 4.7-2.6 6.2-1.4 1.8-2.2 3.3-2.2 5.2a4.6 4.6 0 0 0 9.2 0c0-2.5-1.4-4.7-2.8-6.4-.3 1.3-1 2.2-1.8 2.7.5-2.6 1.2-5.1.2-7.7zm-.7 14.9a2.1 2.1 0 0 1-2.1-2.1c0-1.1.7-2 1.8-2.8.8 1 1.6 1.7 1.6 2.9 0 1.1-.6 2-1.3 2z"/></svg>',
    "thunder-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 2.5L5.8 13.1h5.1l-1.5 8.4 8.8-11.2h-5.2l.6-7.8z"/></svg>',
    "twinfang-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5c3.2 0 5.5 1.3 7.5 3.4V4h3v4.4C15.5 6.3 17.8 5 21 5c0 4.5-1.8 8-5.5 9.5l-2-.8V21h-3v-7.3l-2 .8C4.8 13 3 9.5 3 5z"/></svg>',
    stormcleaver:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.8 2L4.2 12.2h4.7L7.3 21l8.4-10.6h-4.6L11.8 2zm7.4 1.5l-4.1 6.2h2.8l-1.1 5.6 5.4-6.9h-3l0-4.9z"/></svg>',
    "frostbite-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2h2v4.2l2.1-2.1 1.4 1.4L13 9v2h2l3.5-3.5 1.4 1.4L17.8 11H22v2h-4.2l2.1 2.1-1.4 1.4L15 13h-2v2l3.5 3.5-1.4 1.4L13 17.8V22h-2v-4.2l-2.1 2.1-1.4-1.4L11 15v-2H9l-3.5 3.5-1.4-1.4L6.2 13H2v-2h4.2L4.1 8.9l1.4-1.4L9 11h2V9L7.5 5.5l1.4-1.4L11 6.2V2z"/></svg>',
    "sunforged-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.8 4.4L18.4 4l-1.4 4.6L22 10.4l-4.2 2.4L20.4 17l-4.8-.2L14 21.6 12 17.4 10 21.6 8.4 16.8l-4.8.2 2.6-4.2L2 10.4l5-1.8L5.6 4l4.6 2.4L12 2zm0 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>',
    "obsidian-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L4.5 10.5 12 22l7.5-11.5L12 2zm0 3.4l4.4 5.1L12 18.2l-4.4-7.7L12 5.4z"/></svg>',
    "sylvan-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 3.5C13 3.5 7.4 6.7 5.5 13.1c-.4 1.5-.4 3.1.1 4.4l-2.3 2.3 1.4 1.4 2.3-2.3c1.3.5 2.9.5 4.4.1 6.4-1.9 9.6-7.5 9.6-14v-1.5h-1.5zm-4.1 5.6l-6.3 6.3-1.1-1.1 6.3-6.3 1.1 1.1z"/></svg>',
    "dev-axe":
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.7 6.3L3 12l5.7 5.7 1.4-1.4L5.8 12l4.3-4.3-1.4-1.4zm6.6 0l-1.4 1.4L18.2 12l-4.3 4.3 1.4 1.4L21 12l-5.7-5.7zM13.6 4.5l-4.5 14.5 1.8.6 4.5-14.5-1.8-.6z"/></svg>',
  };
  let hotbar = readHotbar(localStorage);
  let editingSlot = -1;
  const dock = $("#asmr-dock");
  const slotPicker = $("#asmr-slot-picker");
  const closeSlotPicker = () => {
    editingSlot = -1;
    if (slotPicker) slotPicker.hidden = true;
    dock?.querySelectorAll("button.editing").forEach((b) => b.classList.remove("editing"));
  };
  const timberBtn = $("#asmr-timber");
  const upgradesDialog = $("#asmr-upgrades");
  const woodGrid = $("#asmr-wood-grid");
  const upgradeList = $("#asmr-upgrade-list");
  const axeShop = $("#asmr-axe-shop");
  let openUpgrades = () => {};
  const isUnlockedOrIntro = (id) =>
    isAxeUnlocked(asmrMastery, id) ||
    (id === "dev-axe" && devIntroStage !== "none");
  const syncAxeDropdowns = () => {
    const optionsHtml = asmrConfiguration.cosmetics.axe
      .map((item) => {
        const unlocked = isUnlockedOrIntro(item.id);
        return `<option value="${item.id}"${unlocked ? "" : " disabled"}>${unlocked ? item.name : `🔒 ${item.shortName} (${(item.cost ?? 0).toLocaleString("en-US")} 🪵)`}</option>`;
      })
      .join("");
    for (let s = 0; s < 3; s++) {
      const sel = $(`#hotbar-slot-${s}`);
      if (!sel) continue;
      sel.innerHTML = optionsHtml;
      sel.value = hotbar[s];
    }
    const axeSel = $("#cosmetic-axe");
    if (axeSel) {
      axeSel.innerHTML = optionsHtml;
      axeSel.value = asmrAxe.id;
    }
  };
  const renderDock = () => {
    if (!dock) return;
    dock.innerHTML = hotbar
      .map((axeId, slot) => {
        const item = asmrAxeProfile(axeId);
        const locked = !isUnlockedOrIntro(item.id);
        return `<button type="button" data-slot="${slot}" data-axe="${item.id}" data-element="${item.element ?? ""}" title="${locked ? `${item.shortName} · Unlock for ${(item.cost ?? 0).toLocaleString("en-US")} 🪵` : `${item.name} (Hold to change)`}" class="${item.id === asmrAxe.id ? "active" : ""}${slot === editingSlot ? " editing" : ""}${locked ? " locked" : ""}">${axeIcons[item.id] ?? ""}<span>${item.shortName}</span></button>`;
      })
      .join("");
    syncAxeDropdowns();
  };
  const selectASMRAxe = (id, force = false) => {
    if (!force && !isUnlockedOrIntro(id)) {
      openUpgrades(true);
      return;
    }
    if (!saveCosmetic(localStorage, "axe", id)) return;
    if (asmrAxe.id !== id) thunderHits = 0;
    asmrAxe = asmrAxeProfile(id);
    const axeSelect = $("#cosmetic-axe");
    if (axeSelect) axeSelect.value = id;
    document.body.dataset.cosmeticAxe = id;
    renderDock();
    equip();
    if (paused) renderer.render(scene, camera);
  };
  const assignHotbarSlot = (slot, id) => {
    if (!isUnlockedOrIntro(id)) {
      closeSlotPicker();
      openUpgrades(true);
      return;
    }
    hotbar[slot] = id;
    saveHotbar(localStorage, hotbar);
    closeSlotPicker();
    selectASMRAxe(id);
  };
  const openSlotPicker = (slot) => {
    if (!slotPicker) return;
    editingSlot = slot;
    renderDock();
    slotPicker.innerHTML =
      `<div class="picker-title">Slot ${slot + 1} · Choose axe</div>` +
      asmrConfiguration.cosmetics.axe
        .map((item) => {
          const locked = !isUnlockedOrIntro(item.id);
          return `<button type="button" data-pick="${item.id}" data-element="${item.element ?? ""}" class="${item.id === hotbar[slot] ? "current" : ""}${locked ? " locked" : ""}">${axeIcons[item.id] ?? ""}<span>${locked ? `🔒 ${item.shortName}` : item.shortName}</span></button>`;
        })
        .join("");
    slotPicker.hidden = false;
  };
  if (dock) {
    renderDock();
    let holdTimer = 0;
    let holdTriggered = false;
    const cancelHold = () => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = 0;
      }
    };
    dock.addEventListener("pointerdown", (event) => {
      const btn = event.target.closest("button[data-slot]");
      if (!btn || event.button === 2) return;
      holdTriggered = false;
      cancelHold();
      const slot = Number(btn.dataset.slot);
      holdTimer = setTimeout(() => {
        holdTimer = 0;
        holdTriggered = true;
        audio.unlock();
        openSlotPicker(slot);
      }, 420);
    });
    dock.addEventListener("pointerup", cancelHold);
    dock.addEventListener("pointerleave", cancelHold);
    dock.addEventListener("pointercancel", cancelHold);
    dock.addEventListener("contextmenu", (event) => {
      const btn = event.target.closest("button[data-slot]");
      if (!btn) return;
      event.preventDefault();
      cancelHold();
      audio.unlock();
      openSlotPicker(Number(btn.dataset.slot));
    });
    dock.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-slot]");
      if (!btn) return;
      if (holdTriggered) {
        holdTriggered = false;
        return;
      }
      audio.unlock();
      closeSlotPicker();
      selectASMRAxe(btn.dataset.axe);
    });
  }
  if (slotPicker) {
    slotPicker.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-pick]");
      if (!btn || editingSlot < 0) return;
      audio.unlock();
      assignHotbarSlot(editingSlot, btn.dataset.pick);
    });
    document.addEventListener("pointerdown", (event) => {
      if (slotPicker.hidden) return;
      if (slotPicker.contains(event.target) || dock?.contains(event.target)) return;
      closeSlotPicker();
    });
  }
  for (let s = 0; s < 3; s++) {
    const sel = $(`#hotbar-slot-${s}`);
    if (!sel) continue;
    sel.addEventListener("change", () => {
      if (!isUnlockedOrIntro(sel.value)) {
        sel.value = hotbar[s];
        return;
      }
      hotbar[s] = sel.value;
      saveHotbar(localStorage, hotbar);
      renderDock();
    });
  }
  let asmrBlock = isBlockUnlocked(
    totalAsmrBillets(),
    selectedCosmetics.choppingBlock,
  )
    ? selectedCosmetics.choppingBlock
    : "seasoned-oak";
  let lastUnlockedBlocks = unlockedBlockCount(totalAsmrBillets());
  const blockShop = $("#asmr-block-shop");
  const blockBonusEl = $("#asmr-block-bonus");
  const syncBlockDropdown = () => {
    const sel = $("#cosmetic-block");
    if (!sel) return;
    const total = totalAsmrBillets();
    sel.innerHTML = asmrConfiguration.cosmetics.choppingBlock
      .map((b) => {
        const unlocked = isBlockUnlocked(total, b.id);
        return `<option value="${b.id}"${unlocked ? "" : " disabled"}>${unlocked ? b.name : `🔒 ${b.shortName} (${b.unlockAt.toLocaleString("en-US")} billets)`}</option>`;
      })
      .join("");
    sel.value = asmrBlock;
  };
  const selectASMRBlock = (id) => {
    if (!isBlockUnlocked(totalAsmrBillets(), id)) return;
    if (!saveCosmetic(localStorage, "choppingBlock", id)) return;
    asmrBlock = id;
    document.body.dataset.cosmeticChoppingBlock = id;
    rebuildStump(id);
    syncBlockDropdown();
    if (paused) renderer.render(scene, camera);
  };
  for (const [key, selector] of Object.entries(cosmeticSelectors)) {
    const control = $(selector),
      choices = asmrConfiguration.cosmetics[key];
    control.innerHTML = choices
      .map(({ id, name }) => `<option value="${id}">${name}</option>`)
      .join("");
    control.value = selectedCosmetics[key];
    control.addEventListener("change", () => {
      if (key === "axe") {
        selectASMRAxe(control.value);
        return;
      }
      if (key === "choppingBlock") {
        selectASMRBlock(control.value);
        return;
      }
      if (!saveCosmetic(localStorage, key, control.value)) return;
      document.body.dataset["cosmetic" + key[0].toUpperCase() + key.slice(1)] =
        control.value;
    });
    document.body.dataset["cosmetic" + key[0].toUpperCase() + key.slice(1)] =
      selectedCosmetics[key];
  }
  syncAxeDropdowns();
  syncBlockDropdown();
  rebuildStump(asmrBlock);
  const upgradeSpecs = [
    {
      key: "power",
      title: "Axe Power",
      desc: "Splits harder logs in fewer swings.",
      stat: (fx) => `Damage: ${fx.powerMult.toFixed(2)}×`,
      next: (fx) => `Next: ${fx.powerMult.toFixed(2)}×`,
    },
    {
      key: "rhythm",
      title: "Axe Speed",
      desc: "Faster swing cycle and smoother chopping pace.",
      stat: (fx) => `Speed: ${fx.rhythmMult.toFixed(2)}×`,
      next: (fx) => `Next: ${fx.rhythmMult.toFixed(2)}×`,
    },
    {
      key: "stacking",
      title: "Stacking Speed",
      desc: "Faster firewood stacking animation.",
      stat: (fx) => `Speed: ${(1 / fx.stackDurationScale).toFixed(2)}×`,
      next: (fx) => `Next: ${(1 / fx.stackDurationScale).toFixed(2)}×`,
    },
    {
      key: "stackBatch",
      title: "Stack Batch",
      desc: "Stack more billets at once with every tap.",
      stat: (fx) => `Batch: ${fx.stackBatch} billets/tap`,
      next: (fx) => `Next: ${fx.stackBatch} billets/tap`,
    },
    {
      key: "doubleStrike",
      title: "Double Strike",
      desc: "Chance to land an instant follow-up swing.",
      stat: (fx) => `Chance: ${(fx.doubleStrikeChance * 100).toFixed(1).replace(/\.0$/, "")}%`,
      next: (fx) => `Next: ${(fx.doubleStrikeChance * 100).toFixed(1).replace(/\.0$/, "")}%`,
    },
    {
      key: "critChance",
      title: "Crit Chance",
      desc: "Chance for any clean strike to land a critical hit.",
      stat: (fx) => `Chance: ${(fx.critChance * 100).toFixed(1).replace(/\.0$/, "")}%`,
      next: (fx) => `Next: ${(fx.critChance * 100).toFixed(1).replace(/\.0$/, "")}%`,
    },
    {
      key: "critDamage",
      title: "Crit Damage",
      desc: "Multiplies damage dealt by critical hits.",
      stat: (fx) => `Crit: ${fx.critDamage.toFixed(1)}×`,
      next: (fx) => `Next: ${fx.critDamage.toFixed(1)}×`,
    },
  ];
  const renderUpgradesDialog = () => {
    if (!asmrMastery) return;
    refreshTimberUI();
    if (woodGrid) {
      woodGrid.innerHTML = asmrSpecies
        .slice(0, 6)
        .map((sp) => {
          const unlocked = isSpeciesUnlocked(asmrMastery, sp.id);
          const afford = !unlocked && asmrMastery.timber >= sp.unlockCost;
          return `<button type="button" data-species="${sp.id}" class="${player.wood === sp.id ? "active" : ""}${unlocked ? "" : " locked"}${afford ? " can-unlock" : ""}" ${!unlocked && !afford ? "disabled" : ""}><strong>${unlocked ? sp.name : `🔒 ${sp.name}`}</strong><span>${sp.hp} HP · +${sp.timber} 🪵</span>${unlocked ? "" : `<em>Unlock · 🪵 ${sp.unlockCost.toLocaleString("en-US")}</em>`}</button>`;
        })
        .join("");
    }
    if (upgradeList) {
      const fxNow = masteryEffects(asmrMastery);
      upgradeList.innerHTML = upgradeSpecs
        .map((spec) => {
          const lv = asmrMastery[spec.key] ?? 0;
          const maxLv = masteryMax(spec.key);
          const maxed = lv >= maxLv;
          const cost = masteryCost(spec.key, lv);
          const afford = !maxed && asmrMastery.timber >= cost;
          const fxNext = maxed
            ? fxNow
            : masteryEffects({ ...asmrMastery, [spec.key]: lv + 1 });
          const pct = Math.round((lv / maxLv) * 100);
          return `<div class="upgrade-card">
            <div class="upgrade-head"><strong>${spec.title}</strong><span>Lv ${lv} / ${maxLv}</span></div>
            <p class="upgrade-desc">${spec.desc}</p>
            <div class="upgrade-foot">
              <div class="upgrade-meta"><em>${spec.stat(fxNow)}</em>${maxed ? "<small>Mastered</small>" : `<small>${spec.next(fxNext)}</small>`}</div>
              <button type="button" class="upgrade-btn" data-upgrade="${spec.key}" ${afford ? "" : "disabled"}>${maxed ? "MAX" : `🪵 ${cost.toLocaleString("en-US")}`}</button>
            </div>
            <div class="upgrade-bar"><i style="width:${pct}%"></i></div>
          </div>`;
        })
        .join("");
    }
    if (axeShop) {
      axeShop.innerHTML = asmrConfiguration.cosmetics.axe
        .map((item) => {
          const unlocked = isAxeUnlocked(asmrMastery, item.id);
          const equipped = asmrAxe.id === item.id;
          const cost = item.cost ?? 0;
          const afford = !unlocked && asmrMastery.timber >= cost;
          const isDev = item.id === "dev-axe";
          const sub = isDev
            ? "Turbo · Max all Lv 20"
            : `${item.powerScale} dmg${item.doubleStrikeBonus ? ` · +${Math.round(item.doubleStrikeBonus * 100)}% double` : item.critBonus ? ` · +${Math.round(item.critBonus * 100)}% crit` : item.chargeEvery ? " · 3rd surge" : ""}`;
          return `<div class="axe-card${equipped ? " equipped" : ""}${unlocked ? "" : " locked"}">
            <div class="axe-card-top">${axeIcons[item.id] ?? ""}<strong>${item.shortName}</strong></div>
            <div class="axe-card-sub">${sub}</div>
            ${
              unlocked
                ? `<button type="button" class="axe-card-btn" data-axe-action="equip" data-axe-id="${item.id}" ${equipped ? "disabled" : ""}>${equipped ? "Equipped" : "Equip"}</button>`
                : isDev
                  ? `<button type="button" class="axe-card-btn unlock" data-axe-action="ad-bait" data-axe-id="${item.id}">▶ Watch ad to unlock</button>`
                  : `<button type="button" class="axe-card-btn unlock" data-axe-action="unlock" data-axe-id="${item.id}" ${afford ? "" : "disabled"}>🔒 🪵 ${cost.toLocaleString("en-US")}</button>`
            }
          </div>`;
        })
        .join("");
    }
    if (blockShop) {
      const total = totalAsmrBillets();
      const pctBonus = Math.round((blockTimberMultiplier(total) - 1) * 100);
      if (blockBonusEl) blockBonusEl.textContent = `+${pctBonus}% 🪵`;
      blockShop.innerHTML = asmrConfiguration.cosmetics.choppingBlock
        .map((b) => {
          const unlocked = isBlockUnlocked(total, b.id);
          const equipped = asmrBlock === b.id;
          return `<div class="axe-card${equipped ? " equipped" : ""}${unlocked ? "" : " locked"}">
            <div class="axe-card-top"><span class="block-swatch" style="background:${b.swatch}"></span><strong>${b.shortName}</strong></div>
            <div class="axe-card-sub">${unlocked ? b.desc : `${Math.min(total, b.unlockAt).toLocaleString("en-US")} / ${b.unlockAt.toLocaleString("en-US")} billets`}</div>
            ${
              unlocked
                ? `<button type="button" class="axe-card-btn" data-block-id="${b.id}" ${equipped ? "disabled" : ""}>${equipped ? "Equipped" : "Equip"}</button>`
                : `<button type="button" class="axe-card-btn" disabled>🔒 ${b.unlockAt.toLocaleString("en-US")} billets</button>`
            }
          </div>`;
        })
        .join("");
    }
    const buildStatsEl = $("#asmr-build-stats");
    const lifeStatsEl = $("#asmr-lifetime-stats");
    const speciesStatsEl = $("#asmr-species-stats");
    if (buildStatsEl || lifeStatsEl || speciesStatsEl) {
      const fx = masteryEffects(asmrMastery);
      const isDev = asmrAxe.id === "dev-axe";
      const effPower = axes[0].power * asmrAxe.powerScale * (isDev ? 1 : fx.powerMult);
      const cycleSec =
        asmrAxe.cycle.reduce((s, x) => s + x, 0) / (isDev ? 1 : fx.rhythmMult);
      const totalCrit = Math.min(0.95, fx.critChance + (asmrAxe.critBonus ?? 0));
      const totalDbl = Math.min(
        0.95,
        fx.doubleStrikeChance + (asmrAxe.doubleStrikeBonus ?? 0),
      );
      const blockPct = Math.round((blockTimberMultiplier(totalAsmrBillets()) - 1) * 100);
      const fmtPct = (v) => `${(v * 100).toFixed(1).replace(/\.0$/, "")}%`;
      if (buildStatsEl) {
        const buildRows = [
          ["Equipped axe", asmrAxe.shortName],
          ["Axe power", `${effPower.toFixed(1).replace(/\.0$/, "")} dmg`],
          ["Axe speed", `${(isDev ? 1 : fx.rhythmMult).toFixed(2)}× (${cycleSec.toFixed(2)}s)`],
          ["Crit chance", fmtPct(totalCrit)],
          ["Crit damage", `${fx.critDamage.toFixed(1)}×`],
          ["Double strike", fmtPct(totalDbl)],
          ["Stacking speed", `${(1 / (isDev ? 0.22 : fx.stackDurationScale)).toFixed(2)}×`],
          ["Stack batch", `${isDev ? 4 : fx.stackBatch} billets/tap`],
          ["Block timber bonus", `+${blockPct}%`],
        ];
        buildStatsEl.innerHTML = buildRows
          .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
          .join("");
      }
      const st = player.stats ?? {};
      const logsArr = st.logs ?? [];
      const collArr = st.collected ?? [];
      const dmgArr = st.speciesDamage ?? [];
      if (lifeStatsEl) {
        const lifeRows = [
          ["Total damage dealt", Math.round(st.totalDamage ?? 0).toLocaleString("en-US")],
          ["Clean strikes", (st.validStrikes ?? 0).toLocaleString("en-US")],
          ["Critical hits", (st.criticalHits ?? 0).toLocaleString("en-US")],
          ["Double strikes", (asmrAch?.doubles ?? 0).toLocaleString("en-US")],
          ["Total logs split", logsArr.reduce((s, v) => s + (v || 0), 0).toLocaleString("en-US")],
          ["Total billets stacked", totalAsmrBillets().toLocaleString("en-US")],
          ["Woodpiles finished", (st.woodpiles ?? 0).toLocaleString("en-US")],
          ["Orders completed", (asmrQuest?.completed ?? 0).toLocaleString("en-US")],
          ["Active play time", formatPlayTime(st.activeSeconds ?? st.seconds)],
        ];
        lifeStatsEl.innerHTML = lifeRows
          .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
          .join("");
      }
      if (speciesStatsEl) {
        speciesStatsEl.innerHTML = asmrSpecies
          .map((sp) => {
            const spLogs = logsArr[sp.id] ?? 0;
            const spBillets = collArr[sp.id] ?? 0;
            const spDmg = Math.round(dmgArr[sp.id] ?? 0);
            return `<div class="species-stat-row">
              <strong>${sp.name}</strong>
              <div class="species-stat-meta">
                <span>Logs: ${spLogs.toLocaleString("en-US")}</span>
                <span>Billets: ${spBillets.toLocaleString("en-US")}</span>
                <span>Dmg: ${spDmg.toLocaleString("en-US")}</span>
              </div>
            </div>`;
          })
          .join("");
      }
    }
  };
  const closeUpgrades = () => {
    if (upgradesDialog?.open) upgradesDialog.close();
    paused = false;
    audio.pause(false);
  };
  const upgradeTabs = $("#asmr-upgrade-tabs");
  const setUpgradeTab = (tab = "upgrades") => {
    const activeTab =
      tab === true
        ? "axes"
        : tab === "axes" || tab === "blocks" || tab === "stats"
          ? tab
          : "upgrades";
    upgradeTabs?.querySelectorAll("button[data-tab]").forEach((btn) => {
      const on = btn.dataset.tab === activeTab;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    upgradesDialog?.querySelectorAll(".tab-panel[data-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== activeTab;
    });
  };
  upgradeTabs?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-tab]");
    if (!btn) return;
    setUpgradeTab(btn.dataset.tab);
  });
  openUpgrades = (tab = "upgrades") => {
    if (!upgradesDialog) return;
    audio.unlock();
    gesture = null;
    sweeping = null;
    buffered = null;
    paused = true;
    audio.pause(true);
    setUpgradeTab(tab);
    renderUpgradesDialog();
    if (!upgradesDialog.open) upgradesDialog.showModal();
    upgradesDialog.scrollTop = 0;
  };
  if (timberBtn && upgradesDialog) {
    timberBtn.addEventListener("click", () => openUpgrades("upgrades"));
    $("#close-upgrades")?.addEventListener("click", closeUpgrades);
    upgradesDialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeUpgrades();
    });
    woodGrid?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-species]");
      if (!btn || !asmrMastery) return;
      const nextSpecies = Number(btn.dataset.species);
      if (!Number.isInteger(nextSpecies) || nextSpecies < 0 || nextSpecies >= 6)
        return;
      if (!isSpeciesUnlocked(asmrMastery, nextSpecies)) {
        const sp = asmrSpeciesSpec(nextSpecies);
        if (asmrMastery.timber < sp.unlockCost) return;
        asmrMastery.timber -= sp.unlockCost;
        if (!asmrMastery.unlockedSpecies.includes(nextSpecies))
          asmrMastery.unlockedSpecies.push(nextSpecies);
        saveMastery(localStorage, asmrMastery);
        syncSpeciesDropdown();
        audio.woodpileComplete();
      } else {
        audio.land(0.28, 0);
      }
      if (player.wood !== nextSpecies) {
        player.wood = nextSpecies;
        speciesSelect.value = String(nextSpecies);
        yard.batch();
        if (
          active &&
          phase === "idle" &&
          depth === 0 &&
          damage === 0 &&
          !queue.length &&
          !loadingLog
        ) {
          scene.remove(active);
          dispose(active);
          active = null;
          player.work = null;
          place();
        }
      }
      renderUpgradesDialog();
    });
    upgradeList?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-upgrade]");
      if (!btn || !asmrMastery) return;
      const key = btn.dataset.upgrade;
      const lv = asmrMastery[key] ?? 0;
      if (lv >= masteryMax(key)) return;
      const cost = masteryCost(key, lv);
      if (asmrMastery.timber < cost) return;
      asmrMastery.timber -= cost;
      asmrMastery[key] = lv + 1;
      saveMastery(localStorage, asmrMastery);
      audio.sunImpact(false, 0);
      equip();
      renderDock();
      renderUpgradesDialog();
    });
    const tipBase = (asmrConfiguration.tipJarUrl || "").replace(/\/+$/, "");
    document.querySelectorAll("#asmr-tip-jar a[data-tip]").forEach((a) => {
      const amount = a.dataset.tip;
      a.href = amount ? `${tipBase}/${amount}` : tipBase;
    });
    axeShop?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-axe-action]");
      if (!btn || !asmrMastery) return;
      const id = btn.dataset.axeId;
      const action = btn.dataset.axeAction;
      if (action === "ad-bait") {
        audio.withdraw(0, kind);
        const card = btn.closest(".axe-card");
        const subEl = card?.querySelector(".axe-card-sub");
        const clicks = (Number(btn.dataset.tries) || 0) + 1;
        btn.dataset.tries = String(clicks);
        btn.textContent = clicks % 2 === 1 ? "Nice try 😏" : "Still no ads here";
        if (subEl) {
          subEl.textContent =
            clicks >= 2
              ? "Zero ads forever · Tip Jar in Settings ☕"
              : "No ads in this woodshed · Max Lv 20";
        }
        return;
      }
      const item = asmrAxeProfile(id);
      if (action === "unlock") {
        const cost = item.cost ?? 0;
        if (isAxeUnlocked(asmrMastery, id) || asmrMastery.timber < cost) return;
        asmrMastery.timber -= cost;
        if (!asmrMastery.unlockedAxes.includes(id))
          asmrMastery.unlockedAxes.push(id);
        saveMastery(localStorage, asmrMastery);
        if (!hotbar.includes(id)) {
          const lockedSlot = hotbar.findIndex((s) => !isAxeUnlocked(asmrMastery, s));
          const targetSlot = lockedSlot >= 0 ? lockedSlot : Math.max(0, hotbar.indexOf(asmrAxe.id));
          hotbar[targetSlot] = id;
          saveHotbar(localStorage, hotbar);
        }
        audio.woodpileComplete();
        selectASMRAxe(id);
        renderUpgradesDialog();
      } else if (action === "equip" && isAxeUnlocked(asmrMastery, id)) {
        if (!hotbar.includes(id)) {
          const activeSlot = hotbar.indexOf(asmrAxe.id);
          hotbar[activeSlot >= 0 ? activeSlot : 0] = id;
          saveHotbar(localStorage, hotbar);
        }
        audio.land(0.3, 0);
        selectASMRAxe(id);
        renderUpgradesDialog();
      }
    });
    blockShop?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-block-id]");
      if (!btn) return;
      const id = btn.dataset.blockId;
      if (!isBlockUnlocked(totalAsmrBillets(), id)) return;
      audio.land(0.34, 0);
      selectASMRBlock(id);
      renderUpgradesDialog();
    });
  }
  const questBtn = $("#asmr-quest");
  if (questBtn) {
    questBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      claimAsmrQuest();
    });
    refreshQuestUI();
  }
  const achBtn = $("#asmr-ach-btn");
  const achDialog = $("#asmr-achievements");
  const achList = $("#asmr-ach-list");
  if (achBtn && achDialog) {
    achBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      renderAchievementsDialog();
      if (!achDialog.open) achDialog.showModal();
    });
    $("#close-achievements")?.addEventListener("click", () => achDialog.close());
    achDialog.addEventListener("click", (e) => {
      if (e.target === achDialog) achDialog.close();
    });
    achList?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-ach-claim]");
      if (!btn) return;
      claimAsmrAchievement(btn.dataset.achClaim);
    });
    refreshAchievementBadge();
  }
  yard.setOnStack((stackedKind) => {
    addAsmrTimber(asmrSpeciesSpec(stackedKind).timber);
    progressAsmrQuest("stack", 1);
    refreshAchievementBadge();
    const total = totalAsmrBillets();
    const nowUnlocked = unlockedBlockCount(total);
    if (nowUnlocked > lastUnlockedBlocks) {
      lastUnlockedBlocks = nowUnlocked;
      const newest = asmrConfiguration.cosmetics.choppingBlock[nowUnlocked - 1];
      syncBlockDropdown();
      if (newest && devIntroStage === "none") {
        const pct = Math.round((blockTimberMultiplier(total) - 1) * 100);
        audio.woodpileComplete();
        showAsmrBanner(
          {
            kicker: "NEW CHOPPING BLOCK UNLOCKED",
            title: newest.shortName,
            note: `Permanent +5% 🪵 Timber (total +${pct}%) · Equip in Upgrades`,
          },
          5200,
        );
      }
    }
  });
  refreshTimberUI();

  const showStuckIntroPrompt = () => {
    dock?.classList.add("intro-hidden");
    timberBtn?.classList.add("intro-hidden");
    showAsmrBanner(
      {
        kicker: "WOODSHED DISCOVERY",
        title: "Oops, the dev left his axe here!",
        note: "Tap the axe to pull it out",
      },
      0,
    );
  };
  const startDevIntro = () => {
    devIntroStage = "stuck";
    devPullAge = 0;
    devStackTipShown = false;
    wallAlmostNoticed = false;
    try {
      localStorage.removeItem("asmr:intro-done");
    } catch {}
    selectASMRAxe("dev-axe", true);
    showStuckIntroPrompt();
  };
  const replayBtn = $("#asmr-replay-intro");
  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      menu.close();
      paused = false;
      audio.pause(false);
      startDevIntro();
    });
  }
  const resetBtn = $("#asmr-reset-progress");
  if (resetBtn) {
    let resetArmTimer = 0;
    const disarmReset = () => {
      clearTimeout(resetArmTimer);
      resetArmTimer = 0;
      resetBtn.classList.remove("armed");
      resetBtn.textContent = "Reset progress";
    };
    resetBtn.addEventListener("click", async () => {
      if (!resetBtn.classList.contains("armed")) {
        resetBtn.classList.add("armed");
        resetBtn.textContent = "Tap again to confirm reset";
        resetArmTimer = setTimeout(disarmReset, 4000);
        return;
      }
      disarmReset();
      resetBtn.disabled = true;
      resetBtn.textContent = "Resetting…";
      try {
        for (const k of [
          saveKey,
          "asmr:mastery",
          "asmr:quest",
          "asmr:achievements",
          "asmr:intro-done",
          "asmr:hotbar",
          "asmr:cosmetic:axe",
          "asmr:cosmetic:choppingBlock",
          "asmr:cosmetic:woodshed",
          "asmr:cosmetic:lantern",
        ]) {
          localStorage.removeItem(k);
        }
      } catch {}
      await yard.wipe();
      location.reload();
    });
  }
  const finishIntroNow = () => {
    devIntroStage = "none";
    try {
      localStorage.setItem("asmr:intro-done", "1");
    } catch {}
    clearTimeout(asmrBannerTimer);
    const banner = $("#asmr-discovery");
    if (banner) banner.hidden = true;
    dock?.classList.remove("intro-hidden");
    timberBtn?.classList.remove("intro-hidden");
    if (!isAxeUnlocked(asmrMastery, asmrAxe.id)) {
      selectASMRAxe("heritage-splitter");
    } else {
      renderDock();
    }
    refreshTimberUI();
  };
  $("#asmr-dev-skip-intro")?.addEventListener("click", () => {
    finishIntroNow();
    menu.close();
    paused = false;
    audio.pause(false);
  });
  $("#asmr-dev-unlock-all")?.addEventListener("click", () => {
    if (!asmrMastery) return;
    asmrMastery.unlockedAxes = asmrConfiguration.cosmetics.axe.map((a) => a.id);
    asmrMastery.unlockedSpecies = [0, 1, 2, 3, 4, 5];
    asmrMastery.timber = Math.max(asmrMastery.timber, 100000);
    saveMastery(localStorage, asmrMastery);
    const need = Math.max(0, 10000 - totalAsmrBillets());
    if (need > 0) {
      player.stats.collected[0] = (player.stats.collected[0] ?? 0) + need;
      yard.batch();
    }
    lastUnlockedBlocks = unlockedBlockCount(totalAsmrBillets());
    finishIntroNow();
    syncSpeciesDropdown();
    syncBlockDropdown();
    refreshASMRStatistics();
    menu.close();
    paused = false;
    audio.pause(false);
    audio.woodpileComplete();
    showAsmrBanner(
      {
        kicker: "DEVELOPER",
        title: "All wood, axes & blocks unlocked!",
        note: "100,000 🪵 ready · Try Twinfang in Axes",
      },
      3200,
    );
  });
  $("#asmr-dev-max-mastery")?.addEventListener("click", () => {
    if (!asmrMastery) return;
    asmrMastery.power = asmrMasteryMax;
    asmrMastery.rhythm = asmrMasteryMax;
    asmrMastery.stacking = asmrMasteryMax;
    asmrMastery.stackBatch = masteryMax("stackBatch");
    asmrMastery.doubleStrike = asmrMasteryMax;
    asmrMastery.critChance = asmrMasteryMax;
    asmrMastery.critDamage = asmrMasteryMax;
    saveMastery(localStorage, asmrMastery);
    finishIntroNow();
    equip();
    renderDock();
    refreshTimberUI();
    menu.close();
    paused = false;
    audio.pause(false);
    audio.sunImpact(false, 0);
    showAsmrBanner(
      {
        kicker: "DEVELOPER",
        title: "Mastery maxed to Lv 20!",
        note: "Power, Rhythm, Stacking & Double Strike at max",
      },
      3000,
    );
  });
  let introDone = false;
  try {
    introDone = localStorage.getItem("asmr:intro-done") === "1";
  } catch {}
  if (!introDone) {
    devIntroStage = "stuck";
    devPullAge = 0;
    asmrAxe = asmrAxeProfile("dev-axe");
    const axeSelect = $("#cosmetic-axe");
    if (axeSelect) axeSelect.value = "dev-axe";
    document.body.dataset.cosmeticAxe = "dev-axe";
    renderDock();
    dock?.classList.add("intro-hidden");
    timberBtn?.classList.add("intro-hidden");
    setTimeout(() => {
      if (devIntroStage === "stuck") showStuckIntroPrompt();
    }, 350);
  } else if (!isAxeUnlocked(asmrMastery, asmrAxe.id)) {
    asmrAxe = asmrAxeProfile("heritage-splitter");
    saveCosmetic(localStorage, "axe", "heritage-splitter");
    document.body.dataset.cosmeticAxe = "heritage-splitter";
    renderDock();
  }
  window.__asmrSelectAxe = selectASMRAxe;

  interfaceHidden = savedPreference("hide-interface", "off") === "on";
  $("#hide-interface").checked = interfaceHidden;
  $("#hide-interface").addEventListener("change", (event) =>
    setASMRInterfaceHidden(event.target.checked),
  );
  setASMRInterfaceHidden(interfaceHidden, false);
  document.addEventListener("ledger", refreshASMRStatistics);
  refreshASMRStatistics();
}
// Strikes, placements and transfers already persist in the player ledger.
const needsSaleTip = () =>
  player.lastWall > 0 && !player.sold && !player.visitedSales;
function showChoppingTip() {
  if (isASMR) {
    help.hidden = true;
    return;
  }
  let tip = "";
  if (needsSaleTip() && yard.archives.size) tip = saleTip;
  else if (!player.lastWall && yard.transferable())
    tip = "Tap the woodpile to move firewood into storage.";
  else if (
    !player.placed &&
    yard.groundCount() &&
    [...yard.visible.values()].some(
      ({ p }) => !p.order && p.kind !== 6 && !yard.moving.has(p.id),
    )
  )
    tip = "Tap a split piece to stack it.";
  else if (active && !player.stats.strikes) tip = "Tap the log to split it.";
  else if (active && !player.rotatedLog) tip = "Drag the log to rotate it.";
  if (help.textContent !== tip) help.textContent = tip;
  help.hidden = !tip;
}
const extra = isASMR
  ? { reveal() {} }
  : extras(yard, camera, (show) => {
      paused = show;
      gesture = null;
      buffered = null;
      audio.pause(show);
    });
const gallery = new T.Scene(),
  panel = $("#storage"),
  transfer = $("#transfer");
const galleryLights = scene.children.filter((o) => o.isLight);
for (const light of galleryLights) gallery.add(light.clone());
let selected = 0,
  transferReach = -1;
function clearGallery() {
  for (const mesh of [...gallery.children])
    if (mesh.isMesh) {
      gallery.remove(mesh);
      mesh.geometry.dispose();
    }
}
let groups;
const measure = (rows) =>
  rows.length + (rows.length === 1 ? " piece" : " pieces");
function browse(id) {
  groups = yard.inventory();
  const keys = [...groups.keys()].sort((a, b) => a - b);
  selected = groups.has(id) ? id : keys[0];
  const idx = keys.indexOf(selected),
    rows = groups.get(selected);
  clearGallery();
  $("#which").textContent = rows
    ? species[selected].name + " · " + (idx + 1) + " / " + keys.length
    : "No stored stacks yet";
  $("#count").textContent = rows
    ? measure(rows) + " stored"
    : "Tap the rear stack to move firewood into storage at any time.";
  $("#prev").hidden = $("#next").hidden = keys.length < 2;
  $("#prev").disabled = idx <= 0;
  $("#next").disabled = idx + 1 >= keys.length;
  if (rows) yard.display(rows, gallery);
  // Use the same camera and light for the saved three-dimensional arrangement.
  galleryLights.forEach((light, i) => {
    const copy = gallery.children[i];
    copy.position.copy(light.position);
    copy.color.copy(light.color);
    copy.intensity = light.intensity;
  });
  renderer.render(gallery, camera);
}
function openStorage() {
  gesture = null;
  paused = true;
  flushTime();
  $("main").classList.add("viewing");
  panel.hidden = false;
  $("#storage-tip").hidden = !needsSaleTip();
  browse(selected);
}
$("#store").onclick = openStorage;
function neighbour(offset) {
  const keys = [...groups.keys()].sort((a, b) => a - b);
  browse(keys[keys.indexOf(selected) + offset]);
}
$("#prev").onclick = () => neighbour(-1);
$("#next").onclick = () => neighbour(1);
function closeStorage() {
  clearGallery();
  panel.hidden = true;
  $("main").classList.remove("viewing");
}
$("#back").onclick = () => {
  closeStorage();
  paused = false;
  audio.unlock();
  step(0);
};
window.addEventListener("resize", () => {
  if (!panel.hidden) browse(selected);
});
const confirmation = $("#confirm-transfer");
transfer.onclick = () => {
  if (!yard.transferable() || transfer.disabled || confirmation.open) return;
  gesture = null;
  buffered = null;
  paused = true;
  $("#rack-summary").textContent = measure(yard.stacked) + " ready to store";
  confirmation.showModal();
};
confirmation.onclose = async () => {
  const accepted = confirmation.returnValue === "store";
  confirmation.returnValue = "";
  paused = false;
  if (!accepted) return;
  if (!yard.transferable() || transfer.disabled) return;
  audio.unlock();
  paused = true;
  transfer.disabled = true;
  const ok = await yard.transfer();
  paused = false;
  transfer.disabled = false;
  if (ok) {
    transfer.hidden = true;
    openStorage();
  } else rackNotice.textContent = "Save failed · Tap to retry";
};
let oldHeight, grain, category, hp, maxHP, returning;
const warning = $("#ground-full"),
  rackNotice = $("#rack-full");
let requiredSlots = 1;
function blocked(outputs = 1) {
  if (isASMR) return false;
  const full = yard.groundCount() + outputs > yard.groundLimit();
  if (full) requiredSlots = outputs;
  return full;
}
const strikeScars = new Map();
const maxScars = 24;
let lastStrike = null;
let onStrike;
function setStrikeListener(listener) {
  onStrike = listener;
}
function drawStrike(crack) {
  const prior = strikeScars.get(crack);
  if (prior) {
    active.remove(prior);
    dispose(prior);
  }
  const scar = new T.Group();
  active.add(scar);
  strikeScars.set(crack, scar);
  const palette = [0x92633d, 0x563019, 0x2d170e, 0x683e24, 0xa4774a].map(
    (c) => new T.Color(c),
  );
  const pos = [],
    colors = [];
  const height = h / 2 + 0.0025 + crack.width * 0.018;
  for (const { vertices } of crackSurface(crack, poly))
    for (const p of vertices) {
      const index = Math.min(3, Math.max(0, Math.floor(p.shade)));
      const c = palette[index]
        .clone()
        .lerp(palette[index + 1], clamp(p.shade - index, 0, 1));
      pos.push(p.x, height, p.z);
      colors.push(c.r, c.g, c.b);
    }
  const face = barkFacet(poly, crack.barkEnd);
  const depth =
    crack.barkEnd && Math.max(crack.barkEnd.depth ?? 0, crack.progress * 0.62);
  if (face && depth > 0.04) {
    // Conform the tapered bark check to the existing exterior facet.
    const { a, t, len, dx, dz } = face;
    const onFace = (u, y) => [
      a.x + dx * u + dz * 0.002,
      y,
      a.z + dz * u - dx * 0.002,
    ];
    const lip = crack.width * 0.7;
    const left = onFace(Math.max(0, t - lip), h / 2);
    const right = onFace(Math.min(len, t + lip), h / 2);
    const mid = onFace(t, h / 2);
    const tip = onFace(
      clamp(t + Math.sin(shift * 11) * lip * 0.6, 0, len),
      h / 2 - h * depth,
    );
    for (const [point, c] of [
      [left, 0],
      [mid, 2],
      [tip, 2],
      [mid, 2],
      [right, 4],
      [tip, 2],
    ]) {
      pos.push(...point);
      colors.push(palette[c].r, palette[c].g, palette[c].b);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  scar.add(
    new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
  );
}
function developCrack(outcome, cut, contact, bladeSection) {
  const target = outcome.target;
  const increment = (outcome.multiplier * swingPower) / maxHP;
  const progress = Math.min(1, (target?.progress ?? 0) + increment);
  const growth = 0.1 * outcome.multiplier + increment * 0.35;
  const start = Math.max(cut.back, -0.08 - growth);
  const end = Math.min(cut.front, 0.08 + growth);
  const at = (t) => {
    const index = Math.max(
      1,
      cut.seam.findIndex((p) => bladeSection.along(p) >= t - 1e-8),
    );
    const a = cut.seam[index - 1],
      b = cut.seam[index];
    const u = bladeSection.along(a),
      v = bladeSection.along(b);
    const f = clamp((t - u) / (v - u), 0, 1);
    return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) };
  };
  const crack = target ?? { ...contact };
  const path = target
    ? extendCrack(poly, target.seam, bladeSection, cut, growth)
    : {
        seam: [
          at(start),
          ...cut.seam.filter(
            (p) => bladeSection.along(p) > start && bladeSection.along(p) < end,
          ),
          at(end),
        ],
        barkEnd:
          end >= cut.front - 1e-8
            ? { ...cut.seam.at(-1), angle: cut.angle }
            : null,
      };
  Object.assign(crack, {
    angle: target?.angle ?? cut.angle,
    progress,
    barkEnd: path.barkEnd ?? target?.barkEnd,
    width: Math.min(
      0.055,
      (target?.width ?? 0.01) + 0.008 * outcome.multiplier + 0.02 * increment,
    ),
    strength: Math.min(1.6, 0.54 + progress),
    seam: path.seam,
  });
  if (!target) cracks.push(crack);
  if (cracks.length > maxScars) {
    const old = cracks.shift();
    const mesh = strikeScars.get(old);
    if (mesh) {
      active.remove(mesh);
      dispose(mesh);
      strikeScars.delete(old);
    }
  }
  drawStrike(crack);
}

function place() {
  oldHeight = h;
  buffered = null;
  if (!queue.length) {
    const restored = rounds === 0 && resumeWork?.poly ? resumeWork : null;
    const loaded = restored
      ? null
      : loadLog(player, effective(player).luck, rand);
    const work = restored ?? loaded?.work;
    if (!work) {
      contact.visible = false;
      feedback.health(null);
      setPhase("idle");
      return;
    }
    const migratedSource = !work.sourceLogId;
    if (migratedSource) {
      player.originalLogSerial = (player.originalLogSerial ?? 0) + 1;
      work.sourceLogId = player.originalLogSerial;
      work.lootRoll ??= null;
      if (restored) player.work = work;
    }
    sourceLogId = work.sourceLogId;
    rounds++;
    ({ kind, h, shift, category, poly } = work);
    canvas.dataset.wood = species[kind].name;
    const notice = $("#discovery");
    notice.textContent = loaded?.rare
      ? isASMR
        ? "A rare gift from the forest"
        : "Golden Oak added to your raw logs"
      : "";
    if (kind === 6) {
      notice.innerHTML =
        "<small>RARE DISCOVERY</small><strong>Golden Oak</strong><em>A rare gift from the forest.</em>";
      audio.discovery(5);
    if (isASMR) {
      const surprise = $("#asmr-discovery");
      surprise.innerHTML =
        "<small>RARE DISCOVERY</small><strong>Golden Oak</strong><em>A rare gift from the forest.</em>";
      surprise.hidden = false;
      surprise.animate(
        [
          { opacity: 0, transform: "translate(-50%, -8px)" },
          { opacity: 1, transform: "translate(-50%, 0)", offset: 0.1 },
          { opacity: 1, transform: "translate(-50%, 0)", offset: 0.8 },
          { opacity: 0, transform: "translate(-50%, -4px)" },
        ],
        3600,
      ).onfinish = () => (surprise.hidden = true);
    }
    }
    if (notice.textContent)
      notice.animate(
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { opacity: 1, offset: 0.72 },
          { opacity: 0 },
        ],
        3200,
      );
    splitNumber = finishedNumber = 0;
    depth = 0;
    grain = shift * PI;
    cracks = [];
    knots = [];
    if (!restored) {
      if (kind === 6) player.stats.golden++;
      if (category === 3) player.stats.extraFat++;
    }
    if (!restored || migratedSource) {
      loadingLog = true;
      workSaved = yard.batch().then((ok) => {
        loadingLog = !ok;
        return ok;
      });
    }
  } else {
    sourceLogId = player.work?.sourceLogId ?? sourceLogId;
    let next = queue.shift();
    const parent = next.poly;
    const [cx, cz] = center(parent),
      [l, r] = limits(parent),
      [a, b] = limits(parent, "z");
    const turned = r - l < b - a;
    function inherit(p) {
      return {
        ...p,
        x: turned ? p.z - cz : p.x - cx,
        z: turned ? cx - p.x : p.z - cz,
        angle: (p.angle || 0) + (turned ? PI / 2 : 0),
        ...(p.seam && {
          seam: p.seam.map(inherit),
          barkEnd: p.barkEnd && inherit(p.barkEnd),
        }),
      };
    }
    cracks = next.cracks.map(inherit);
    knots = next.knots.map(inherit);
    grain = next.grain + (turned ? PI / 2 : 0);
    poly = orient(parent);
    depth = next.depth;
  }
  strikeScars.clear();
  active = new T.Group();
  scene.add(active);
  active.add(timber(poly, h, false, shift, false, kind));
  active.position.y = h / 2;
  damage = 0;
  aim = 0;
  glancing = false;
  logRockX = logRockZ = logRockVelX = logRockVelZ = 0;

  let [left, right] = limits(poly);
  contact.rotation.z = 0;
  contact.scale.set(
    (right - left) / 2.3,
    (limits(poly, "z")[1] - limits(poly, "z")[0]) / 2.3,
    1,
  );
  if (depth === 0) {
    // Stable positions across reloads. Keep each knot clear of the pith and other knots.
    for (let i = 0; i < 36 && knots.length < species[kind].knots; i++) {
      const a = shift * 12 + i * 2.4,
        r = (right - left) * (0.15 + 0.034 * ((i + 3) % 6));
      const x = r * Math.cos(a),
        z = r * Math.sin(a);
      if (knots.every((k) => Math.hypot(x - k.x, z - k.z) > 0.26))
        knots.push({ x, z });
    }
  }
  knots = knots.filter((k) =>
    [0, 1, 2, 3, 4, 5, 6, 7].every((i) =>
      inside(poly, {
        x: k.x + 0.115 * Math.cos((i * PI) / 4),
        z: k.z + 0.115 * Math.sin((i * PI) / 4),
      }),
    ),
  );
  category ??= logCategory(poly);
  maxHP = isASMR
    ? Math.max(
        1,
        Math.round(
          asmrSpeciesSpec(kind).hp * (depth ? fragmentFraction(poly) : 1),
        ),
      )
    : pieceHP(kind, category, depth ? fragmentFraction(poly) : 1);
  const state = player.work?.strike;
  const legacyProgress = state?.marks?.at(-1)?.progress ?? 0;
  hp =
    state?.maxHP === maxHP
      ? state.hp
      : state?.maxHP > 0
        ? maxHP * (state.hp / state.maxHP)
        : maxHP * (1 - legacyProgress);
  damage = 1 - hp / maxHP;
  active.rotation.y = contact.rotation.z = player.work?.rotation ?? 0;
  if (!state && depth === 0) cracks = naturalChecks(poly, kind, shift, knots);
  if (state) {
    cracks = structuredClone(state.cracks);
    if (state.marks) {
      cracks = cracks.filter((p) => p.strength < 1);
      for (const mark of state.marks) {
        cracks.push({
          ...mark,
          ...mark.seam[Math.floor(mark.seam.length / 2)],
          width: 0.012 + 0.019 * mark.progress,
          strength: 1,
        });
      }
    }
  }
  cracks = cracks
    .map((p) => (p.seam ? p : naturalCheck(poly, p, kind, shift, knots)))
    .filter(Boolean)
    .slice(-maxScars);
  cracks.forEach(drawStrike);
  for (const { x, z } of knots) {
    for (let i = 0; i < 4; i++) {
      let k = new T.Mesh(
        new T.CircleGeometry(0.114 - i * 0.023, 19),
        new T.MeshStandardMaterial({
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1 - i,
          color: [0xb57a42, 0x854d24, 0x623319, 0x482818][i],
        }),
      );
      k.position.set(x, h / 2 + 0.003 + i * 0.001, z);
      k.rotation.x = -PI / 2;
      k.scale.y = 0.74;
      active.add(k);
    }
  }
  feedback.health(species[kind].name, hp, maxHP, true);
  setPhase(rounds === 1 && !depth ? "idle" : "place");
}
function hit(isFollowUp = false) {
  if (!isFollowUp) player.stats.strikes++;
  lastStrike = null;
  const turn = active.rotation.y,
    worldAngle = blade();
  const point = rotateXZ(tool.position, -turn),
    angleAtContact = worldAngle - turn;
  const bladeSection = section(poly, point, angleAtContact);
  const result = bladeSection && classifyStrike(bladeSection, cracks, knots);
  cut =
    result &&
    plan(poly, point, angleAtContact, {
      grain,
      knots,
      cracks,
      seed: shift,
      target: result.target,
      kind,
    });
  if (!cut) {
    glancing = true;
    const dist = Math.hypot(aim, targetZ);
    const outX = dist > 0.04 ? aim / dist : Math.sign(aim || 1);
    const outZ = dist > 0.04 ? targetZ / dist : 0.25;
    const count = 7 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i++) {
      barkChip(
        aim + (rand() - 0.5) * 0.12,
        h - 0.02 - rand() * 0.05,
        targetZ + (rand() - 0.5) * 0.14,
        outX,
        outZ,
      );
    }
    // Subtle weighted rock on the chopping block without disturbing log rotation.y
    logRockVelZ = clamp(logRockVelZ - outX * 0.62, -1.1, 1.1);
    logRockVelX = clamp(logRockVelX + outZ * 0.48, -0.9, 0.9);
    yard.batch();
    audio.impact(false, 0.56, aim * 0.5, kind, "glance");
    setPhase("bite");
    return;
  }
  glancing = false;
  const thunderSurge = Boolean(
    !isFollowUp &&
      isASMR &&
      asmrAxe.chargeEvery &&
      (thunderHits + 1) % asmrAxe.chargeEvery === 0,
  );
  const fx = isASMR ? masteryEffects(asmrMastery) : null;
  if (isASMR && result.outcome !== "knot") {
    const critChance = Math.min(
      0.95,
      fx.critChance + (asmrAxe.critBonus ?? 0),
    );
    result.outcome = rand() < critChance ? "critical" : "normal";
  }
  const doubleChance =
    !isFollowUp && isASMR
      ? Math.min(
          0.95,
          fx.doubleStrikeChance + (asmrAxe.doubleStrikeBonus ?? 0),
        )
      : 0;
  const strikePower = thunderSurge
    ? axes[0].power *
      asmrAxe.chargePowerScale *
      (asmrAxe.id === "dev-axe" ? 1 : fx.powerMult)
    : swingPower;
  const strikeMult = isASMR
    ? result.outcome === "critical"
      ? fx.critDamage
      : result.outcome === "knot"
        ? strikeMultiplier("knot", 0)
        : 1
    : strikeMultiplier(result.outcome, swingStats.bonus.criticalDamage);
  const impactDamage = isASMR
    ? strikePower * strikeMult
    : strikeDamage(
        strikePower,
        result.outcome,
        hp,
        swingStats.bonus.criticalDamage,
      );
  if (
    impactDamage >= hp &&
    blocked(cut.parts.filter((p) => !needsCut(p)).length)
  ) {
    buffered = null;
    yard.batch();
    setPhase("bite");
    return;
  }
  if (!isFollowUp && isASMR && asmrAxe.chargeEvery) thunderHits++;
  player.stats.validStrikes = (player.stats.validStrikes ?? 0) + 1;
  if (isFollowUp) {
    progressAsmrQuest("double", 1);
    if (asmrAch) {
      asmrAch.doubles = (asmrAch.doubles ?? 0) + 1;
      saveAchievements(localStorage, asmrAch);
    }
  }
  if (result.outcome === "critical") {
    player.stats.criticalHits = (player.stats.criticalHits ?? 0) + 1;
    progressAsmrQuest("crits", 1);
  }
  const hpBefore = hp;
  const dealt = Math.min(hpBefore, impactDamage);
  player.stats.totalDamage = (player.stats.totalDamage ?? 0) + dealt;
  if (!Array.isArray(player.stats.speciesDamage)) player.stats.speciesDamage = [];
  player.stats.speciesDamage[kind] = (player.stats.speciesDamage[kind] ?? 0) + dealt;
  progressAsmrQuest("damage", Math.max(1, Math.round(dealt)));
  recordRapidHit();
  if (asmrQuest?.type === "bigHit" && impactDamage >= (asmrQuest.minDmg || 0)) {
    progressAsmrQuest("bigHit", 1);
  }
  refreshAchievementBadge();
  hp = Math.max(0, hp - impactDamage);
  damage = 1 - hp / maxHP;
  lastStrike = {
    outcome: result.outcome,
    multiplier: strikeMult,
    degrees: result.degrees,
    crackIntersection: result.crackIntersection,
    knotIntersection: result.knotIntersection,
    base: strikePower,
    axePower: swingStats.axe.power,
    achievementPower: strikePower - swingStats.axe.power,
    damage: impactDamage,
    hpBefore,
    dealt,
    remaining: hp,
    maxHP,
  };
  const impactScreen = tool.position.clone().project(camera);
  feedback.health(species[kind].name, hp, maxHP);
  feedback.strike(lastStrike, impactScreen);
  onStrike?.(lastStrike, impactScreen);
  const { parts, front, back } = cut;
  const at = (t) => [
    aim + Math.sin(worldAngle) * t,
    targetZ + Math.cos(worldAngle) * t,
  ];
  let broken = hp === 0;
  if (broken) {
    progressAsmrQuest("splits", 1);
    if (hpBefore >= maxHP - 1e-6) progressAsmrQuest("oneshot", 1);
  }
  const triggerDouble = !isFollowUp && !broken && doubleChance > 0 && rand() < doubleChance;
  if (triggerDouble) whoosh = false;
  setPhase(triggerDouble ? "double" : "bite");
  // Subtle 2-frame impact hitstop scaled by axe weight (camera stays perfectly stable)
  if (broken) {
    hitstop =
      (result.outcome === "critical" ? 0.036 : 0.026) *
      (isASMR ? asmrAxe.biteScale : 1);
  }
  audio.impact(
    broken,
    power *
      (isASMR ? clamp(0.7 + asmrAxe.powerScale * 0.095, 0.85, 1.3) : 1) *
      (isFollowUp ? 1.08 : 1),
    aim * 0.5,
    kind,
    result.outcome,
  );
  if (isASMR && asmrAxe.element) {
    triggerElementImpact(asmrAxe.element, aim, h, targetZ, broken, thunderSurge);
  }
  if (kind === 6 && broken) audio.goldenCrack(aim * 0.5);
  for (
    let i = 0;
    i <
    (broken ? 27 : 10) +
      (result.outcome === "critical" ? 9 : result.outcome === "knot" ? -5 : 0);
    i++
  ) {
    let [x, z] = at(clamp((rand() - 0.5) * 0.8, back, front));
    chip(x, h, z, true, kind === 6 && i % 4 === 0);
  }
  if (!broken) {
    developCrack(result, cut, point, bladeSection);
    player.work.strike = { hp, maxHP, cracks: structuredClone(cracks) };
    yard.batch();
  } else {
    buffered = null;
    const lootOrigin = active.position.clone();
    dispose(active);
    active = null;
    contact.visible = false;
    let lootRoll = player.work?.lootRoll ?? null;
    if (depth === 0) {
      extra.reveal(kind, lootOrigin, sourceLogId);
      lootRoll = player.materialRoll;
    }
    const outgoing = parts.map((part) => part.map((q) => rotateXZ(q, turn)));
    const gap = clearance(outgoing, worldAngle);
    parts.forEach((p, i) => {
      const finished = !needsCut(p);
      if (!finished)
        queue.push({
          poly: p,
          depth: depth + 1,
          grain,
          cracks: fragmentCracks(cracks, p),
          knots: knots.filter((v) => inside(p, v)),
        });
      // Re-enter world space only for the departing fragments and their impulses.
      const source = p;
      p = outgoing[i];
      let [x, z] = center(p);
      let local = p.map((q) => ({ ...q, x: q.x - x, z: q.z - z }));
      let mesh = timber(local, h, false, shift, false, kind);
      scene.add(mesh);
      let last = -1;
      let body = fragment(
        world,
        p,
        h,
        i ? 1 : -1,
        power,
        (v, x, surface = "floor") => {
          if (v > 1.15 && (last < 0 || time - last > 0.085)) {
            audio.land(Math.min(0.97, v / 8), x * 0.25, surface, kind);
            last = time;
          }
        },
        worldAngle,
        gap,
        kind,
      );
      mesh.position.copy(body.position);
      const landing = finished
        ? yard.finish(
            local,
            h,
            shift,
            i ? 1 : -1,
            mesh,
            kind,
            ++finishedNumber <= rules.pieceCap,
          )
        : null;
      pieces.push({ body, mesh, born: time, landing, source, turn });
    });
    if (!queue.length) player.stats.logs[kind]++;
    requiredSlots = 1;
    splitNumber++;
    player.work = queue.length
      ? structuredClone({
          queue,
          kind,
          h,
          shift,
          category,
          splitNumber,
          finishedNumber,
          sourceLogId,
          lootRoll,
        })
      : null;
    yard.commitSplit(splitNumber <= rules.splitCap);
  }
}
const ray = new T.Raycaster();
const yaw = 0.42 - PI / 2;
let gesture = null;
const hiddenPointers = new Set();
function setASMRInterfaceHidden(value, persist = true) {
  if (!isASMR) return;
  interfaceHidden = !!value;
  $("#game").classList.toggle("interface-hidden", interfaceHidden);
  if (persist) storePreference("hide-interface", interfaceHidden ? "on" : "off");
  if (gesture) gesture = null;
  if (interfaceHidden) buffered = null;
}
setupASMRControls();
const axeStowDuration = 0.25;
const axeReturnDelay = 1;
let axeStow = 0,
  axeReturnAt = null;
// Keep the fracture outline and every surface detail in the wood's local frame.
function rotateXZ(p, a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  return { ...p, x: c * p.x + s * p.z, z: c * p.z - s * p.x };
}
function blade() {
  const edge = new V(1, 0, 0).applyQuaternion(tool.quaternion);
  return Math.atan2(edge.x, edge.z);
}
function swing({ point }) {
  if (!active || loadingLog || blocked()) return;
  axeReturnAt = null;
  axeStow = 0;
  tuneSwing();
  aim = point.x;
  targetZ = point.z;
  power = 0.84 + rand() * 0.12;
  glancing = false;
  whoosh = false;
  setPhase("swing");
  pose();
}
canvas.onpointerdown = (e) => {
  if (isASMR && interfaceHidden) {
    if (e.pointerType === "touch") {
      hiddenPointers.add(e.pointerId);
      if (hiddenPointers.size >= 2) setASMRInterfaceHidden(false);
    }
    return;
  }
  if (paused || e.button !== 0 || !e.isPrimary || gesture) return;
  const rect = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - rect.left)) / rect.width - 1,
      y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
    },
    camera,
  );
  if (isASMR && devIntroStage === "stuck") {
    const tappedAxe =
      ray.intersectObject(tool, false).length > 0 ||
      (active && ray.intersectObject(active.children[0], false).length > 0);
    if (tappedAxe) {
      audio.unlock();
      devIntroStage = "pull";
      devPullAge = 0;
      audio.withdraw(0, kind);
      audio.sunImpact(false, 0);
      elementFlash = 3.0;
      logRockVelZ = 0.55;
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * PI * 2;
        const spd = 1.0 + Math.random() * 1.8;
        spawnSpark(
          0.06 + (Math.random() - 0.5) * 0.2,
          h + 0.04,
          0.08 + (Math.random() - 0.5) * 0.2,
          Math.cos(a) * spd,
          1.2 + Math.random() * 2.0,
          Math.sin(a) * spd * 0.65,
          "sylvan",
          0.45 + Math.random() * 0.35,
          0.75 + Math.random() * 0.75,
        );
      }
      $("#asmr-dock")?.classList.remove("intro-hidden");
      $("#asmr-timber")?.classList.remove("intro-hidden");
      showAsmrBanner(
        {
          kicker: "DEV AXE EQUIPPED",
          title: "Let's try it!",
          note: "Fill one woodpile before the dev notices… · Tap to continue",
        },
        0,
      );
    }
    return;
  }
  if (isASMR && devIntroStage === "pull") return;
  if (
    isASMR &&
    (devIntroStage === "intro_ready" ||
      devIntroStage === "intro_stack_tip" ||
      devIntroStage === "intro_half")
  ) {
    audio.unlock();
    devIntroStage = "active";
    clearTimeout(asmrBannerTimer);
    const banner = $("#asmr-discovery");
    if (banner) banner.hidden = true;
    return;
  }
  if (isASMR && devIntroStage === "caught") {
    audio.unlock();
    devIntroStage = "handoff";
    devPullAge = 0;
    window.__asmrSelectAxe?.("heritage-splitter");
    audio.land(0.34, 0);
    showAsmrBanner(
      {
        kicker: "THE DEV",
        title: "Here, take this…",
        note: "Tap to continue",
      },
      0,
    );
    return;
  }
  if (isASMR && devIntroStage === "handoff") {
    audio.unlock();
    devIntroStage = "none";
    try {
      localStorage.setItem("asmr:intro-done", "1");
    } catch {}
    clearTimeout(asmrBannerTimer);
    const banner = $("#asmr-discovery");
    if (banner) banner.hidden = true;
    $("#asmr-dock")?.classList.remove("intro-hidden");
    $("#asmr-timber")?.classList.remove("intro-hidden");
    refreshTimberUI();
    return;
  }
  const wasCollecting = yard.collecting();
  if (!isASMR || stackMode !== "automatic")
    if (yard.collect(ray, stump)) {
      if (!wasCollecting && yard.collecting())
        axeReturnAt = time + axeReturnDelay;
      if (isASMR) {
        sweeping = { id: e.pointerId, lastAt: time };
        canvas.setPointerCapture(e.pointerId);
      }
      return;
    }
  if (!active || loadingLog || phase === "place") {
    if (isASMR && stackMode !== "automatic") {
      sweeping = { id: e.pointerId, lastAt: -1 };
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  const hit = ray.intersectObject(active.children[0], false)[0];
  if (!hit) {
    if (isASMR && stackMode !== "automatic") {
      sweeping = { id: e.pointerId, lastAt: -1 };
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  audio.unlock();
  const point = hit.point.clone();
  // Side taps aim on the upper surface at the same lateral coordinate.
  if (point.y < h - 0.001) {
    const slice = section(
      poly.map((v) => rotateXZ(v, active.rotation.y)),
      point,
      0,
      true,
    );
    if (slice) point.z += (slice.lo.t + slice.hi.t) * 0.5;
    point.y = h;
  }
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    angle: active.rotation.y,
    point,
    active,
    canTurn: phase === "idle",
  };
  canvas.setPointerCapture(e.pointerId);
};
function moveWood(e) {
  if (sweeping?.id === e.pointerId) {
    if (paused || stackMode === "automatic" || time - sweeping.lastAt < 0.115)
      return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    );
    if (yard.collectSweep(ray, stump)) {
      sweeping.lastAt = time;
      axeReturnAt = time + axeReturnDelay;
    }
    return;
  }
  const g = gesture;
  if (!g || g.id !== e.pointerId || g.active !== active || !active) return;
  const dx = e.clientX - g.x,
    dy = e.clientY - g.y;
  // Once movement crosses the dead zone, returning to the start cannot fire a tap.
  if (!g.moved && Math.hypot(dx, dy) < 7) return;
  g.moved = true;
  if (!g.canTurn || phase !== "idle" || (!g.turning && Math.abs(dx) < 7))
    return;
  g.turning = true;
  g.lastTurn = time;
  const angle = g.angle + (dx * PI) / (canvas.clientWidth * 0.55);
  active.rotation.y = angle;
  contact.rotation.z = angle;
  active.updateMatrixWorld(true);
  renderer.shadowMap.needsUpdate = true;
}
canvas.onpointermove = moveWood;
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  hiddenPointers.delete(e.pointerId);
  if (sweeping?.id === e.pointerId) sweeping = null;
  if (gesture?.id === e.pointerId) gesture = null;
};
canvas.onpointerup = (e) => {
  hiddenPointers.delete(e.pointerId);
  if (sweeping?.id === e.pointerId) {
    sweeping = null;
    return;
  }
  if (!gesture || gesture.id !== e.pointerId) return;
  moveWood(e);
  const g = gesture;
  gesture = null;
  if (g.turning && active === g.active && player.work) {
    player.work.rotation = active.rotation.y;
    player.rotatedLog = true;
    yard.batch();
    showChoppingTip();
  }
  if (paused || g.active !== active || !active || g.moved) return;
  audio.unlock();
  const strike = { point: g.point };
  if (phase === "idle") swing(strike);
  else if (!buffered) buffered = strike;
};

let lift, hold, drop, bite, recovery, swingPower, swingStats;
function equip() {
  axeId = isASMR
    ? asmrAxe.style
    : player.equipped.tool == null
      ? player.axe
      : axes.length + player.equipped.tool;
  const special = !isASMR ? premiumAxes[axeId - axes.length] : null;
  tool.userData.equip(special?.style ?? axeId);
  tool.material.color.setHex(
    !special ? 0xffffff : axeId === 5 ? 0xffd77e : 0x9fe5ff,
  );
  if (isASMR) {
    const fx = masteryEffects(asmrMastery);
    const isDev = asmrAxe.id === "dev-axe";
    yard.setStackProfile({
      durationScale: isDev
        ? Math.min(asmrAxe.stackDurationScale ?? 1, fx.stackDurationScale)
        : fx.stackDurationScale,
      batch: isDev
        ? Math.max(asmrAxe.stackBatch ?? 1, fx.stackBatch)
        : fx.stackBatch,
    });
  }
  tuneSwing();
}
function tuneSwing() {
  const stats = effective(player);
  const fx = isASMR ? masteryEffects(asmrMastery) : null;
  const isDev = isASMR && asmrAxe.id === "dev-axe";
  swingStats = isASMR
    ? {
        ...stats,
        speed: 0,
        bonus: { ...stats.bonus, criticalDamage: asmrAxe.critBonus },
      }
    : stats;
  swingPower = isASMR
    ? axes[0].power * asmrAxe.powerScale * (isDev ? 1 : fx.powerMult)
    : stats.power + speciesPower(stats, kind);
  [lift, hold, drop, bite, recovery] =
    isASMR && asmrAxe.cycle
      ? isDev
        ? asmrAxe.cycle
        : asmrAxe.cycle.map((t) => t / fx.rhythmMult)
      : rules.cycle.map((t) =>
          isASMR
            ? t / (asmrAxe.speedScale * fx.rhythmMult)
            : swingDuration(t, stats.speed),
        );
}
equip();
let workSaved,
  loadingLog = false;
const resumeWork = player.work;
if (resumeWork?.queue) {
  ({ kind, h, shift, category, splitNumber, finishedNumber } = resumeWork);
  queue = structuredClone(resumeWork.queue);
  rounds = 1;
  canvas.dataset.wood = species[kind].name;
}
place();
await workSaved;
const book = isASMR
  ? { openMerchant() {} }
  : journal(
      yard,
      (show) => {
        gesture = null;
        buffered = null;
        paused = show;
        audio.pause(show);
        if (show) flushTime();
        if (!show && phase === "idle") equip();
      },
      openStorage,
      () => {
        if (!needsSaleTip()) return;
        player.visitedSales = true;
        yard.batch();
      },
    );
if (!isASMR)
  $("#go-to-merchant").onclick = () => {
    closeStorage();
    book.openMerchant("sell");
  };
const smooth = (u) => u * u * (3 - 2 * u);
function pose() {
  const rest =
    (phase === "place"
      ? mix(oldHeight, h, smooth(clamp(age / rules.placement, 0, 1)))
      : h) +
    1.23 +
    0.022 * Math.sin(time * 1.7);
  const high = 1.65 + (height * 0.5 - 0.31) / Math.cos(tilt);
  let x = 0.62,
    y = rest,
    z = 0.28,
    roll = -0.495,
    blur = 0;
  if (isASMR && devIntroStage === "stuck") {
    x = 0.06;
    y = h - 0.14;
    z = 0.08;
    roll = 0.09 + 0.008 * Math.sin(time * 2.8);
  } else if (isASMR && devIntroStage === "pull") {
    const f = smooth(clamp(devPullAge / 0.42, 0, 1));
    x = mix(0.06, x, f) - 0.14 * Math.sin(PI * f);
    y = mix(h - 0.14, rest, f) + 0.34 * Math.sin(PI * f);
    z = mix(0.08, z, f);
    roll = mix(0.09, roll, f);
  } else if (isASMR && devIntroStage === "caught") {
    const belowScreen = 1.65 - (height * 0.5 + 3) / Math.cos(tilt);
    y = mix(rest, belowScreen, smooth(clamp(devPullAge / 0.28, 0, 1)));
  } else if (isASMR && devIntroStage === "handoff") {
    const belowScreen = 1.65 - (height * 0.5 + 3) / Math.cos(tilt);
    y = mix(belowScreen, rest, smooth(clamp(devPullAge / 0.36, 0, 1)));
  } else if (phase === "swing") {
    if (age < lift + hold) {
      const u = clamp(age / lift, 0, 1),
        f = smooth(u),
        settle = Math.max(0, (age - lift) / hold);
      // Swing around the grip, then allow the raised head to settle.
      x = mix(x, 0.045, f) - 0.24 * Math.sin(PI * f) + 0.035 * settle;
      y = mix(rest, high, f) - 0.054 * settle * settle;
      roll = mix(roll, -1.34, f) - 0.035 * settle;
      z = mix(z, 0.06, f);
    } else {
      const u = clamp((age - lift - hold) / drop, 0, 1),
        f = u * u;
      const arc = Math.sin(PI * 0.5 * f);
      x = mix(0.08, aim, arc) - 0.82 * Math.sin(PI * arc);
      y = mix(high - 0.054, h, f * (0.66 + 0.34 * u));
      roll = -1.375 * (1 - f);
      z = mix(0.06, targetZ, smooth(u));
      blur = 0.168 * smooth(clamp((u - 0.39) / 0.61, 0, 1));
    }
  } else if (phase === "double") {
    const dLift = 0.095,
      dHold = 0.01,
      dDrop = 0.075;
    if (age < dLift + dHold) {
      const u = clamp(age / dLift, 0, 1),
        f = smooth(u),
        settle = Math.max(0, (age - dLift) / dHold);
      x = mix(aim, 0.045, f) - 0.24 * Math.sin(PI * f) + 0.035 * settle;
      y = mix(h - 0.04, high, f) - 0.054 * settle * settle;
      roll = mix(0, -1.34, f) - 0.035 * settle;
      z = mix(targetZ, 0.06, f);
      blur = 0.08 * Math.sin(PI * u);
    } else {
      const u = clamp((age - dLift - dHold) / dDrop, 0, 1),
        f = u * u;
      const arc = Math.sin(PI * 0.5 * f);
      x = mix(0.08, aim, arc) - 0.82 * Math.sin(PI * arc);
      y = mix(high - 0.054, h, f * (0.66 + 0.34 * u));
      roll = -1.375 * (1 - f);
      z = mix(0.06, targetZ, smooth(u));
      blur = 0.19 * smooth(clamp((u - 0.3) / 0.7, 0, 1));
    }
  } else if (phase === "bite" || phase === "return") {
    const t = phase === "bite" ? 0 : clamp(age / recovery, 0, 1),
      f = smooth(t);
    const plunge =
      phase === "bite"
        ? 1 - (1 - clamp(age / (active ? 0.052 : bite), 0, 1)) ** 3
        : 1;
    const response = woodResponse[kind].blade;
    const outcome = lastStrike?.outcome;
    const glanceDir = Math.sign(aim || 1);
    const sink = glancing
      ? 0.032
      : outcome === "knot"
        ? bladeImpact.knotDepth
        : !active
          ? bladeImpact.splitDepth * (outcome === "critical" ? 1.12 : 1)
          : response.depth *
            (outcome === "critical" ? bladeImpact.criticalDepth : 1);
    const rebound = glancing
      ? 0.068
      : outcome === "knot"
        ? bladeImpact.knotRebound
        : response.rebound *
          (outcome === "critical" ? bladeImpact.criticalRebound : 1) *
          (active ? 1 : 0.45);
    // Recoil is a short pulse within the same contact phase. Withdrawal starts
    // from the seated depth, so there is no position jump at recovery.
    const recoilPhase = clamp((age / bite - 0.24) / 0.76, 0, 1);
    const recoil =
      phase === "bite" ? rebound * Math.sin(Math.PI * recoilPhase) ** 2 : 0;
    const glanceSlip = glancing ? glanceDir * 0.095 * plunge * (1 - f) : 0;
    x =
      mix(aim, x, f) +
      glanceSlip +
      (active ? 0 : 0.14) * plunge * (1 - f) -
      0.16 * Math.sin(PI * f);
    y = mix(
      h - sink * plunge + recoil,
      rest,
      1 - (1 - t * t) ** response.withdrawal,
    );
    z = mix(targetZ, z, f) - Math.max(0, targetZ) * 0.16 * plunge * (1 - f);
    const shudder =
      phase === "bite" && outcome === "knot"
        ? Math.sin(age * 195) * 0.036 * Math.max(0, 1 - age / bite)
        : 0;
    const glanceRoll = glancing ? -glanceDir * 0.09 * plunge : 0;
    roll = mix(
      (active ? 0.035 : 0.21) * plunge - recoil * 0.72 + shudder + glanceRoll,
      roll,
      f,
    );
  }
  if (axeStow > 0) {
    const belowScreen = 1.65 - (height * 0.5 + 3) / Math.cos(tilt);
    y = mix(y, belowScreen, smooth(axeStow));
  }
  tool.visible = axeStow < 1;
  tool.position.set(x, y, z);
  const engageSpan = Math.max(0.18, lift * 0.45 + hold + drop * 0.35);
  const engage =
    phase === "swing"
      ? smooth(clamp((age - lift * 0.55) / engageSpan, 0, 1))
      : phase === "bite"
        ? 1
        : phase === "return"
          ? 1 - smooth(clamp(age / recovery, 0, 1))
          : 0;
  tool.rotation.set(0.3 * engage * Math.sin(yaw), yaw * engage, roll, "YXZ");
  tool.userData.motion(blur, roll);
}
let unsavedTime = 0;
function flushTime() {
  if (unsavedTime > 0 && player.stats) {
    unsavedTime = 0;
    yard.batch();
  }
}
window.addEventListener("pagehide", flushTime);
const movingShadowCasters = () =>
  phase !== "idle" ||
  pieces.length > 0 ||
  yard.moving.size > 0 ||
  Math.abs(logRockX) > 1e-4 ||
  Math.abs(logRockZ) > 1e-4;
function step(dt, elapsed = dt) {
  const wasMoving = movingShadowCasters();
  const cutting =
    phase === "swing" ||
    phase === "double" ||
    phase === "bite" ||
    phase === "return";
  const collecting = yard.collecting();
  const turning =
    gesture?.turning &&
    time - gesture.lastTurn < progression.rotationActivityWindow;
  if (!paused && !document.hidden && (cutting || turning || collecting)) {
    player.stats.activeSeconds = (player.stats.activeSeconds ?? 0) + elapsed;
    unsavedTime += elapsed;
    if (unsavedTime >= 15) flushTime();
  }
  if (
    phase === "idle" &&
    axeId !==
      (isASMR
        ? asmrAxe.style
        : player.equipped.tool == null
          ? player.axe
          : axes.length + player.equipped.tool)
  )
    equip();
  if (
    phase === "idle" &&
    !active &&
    (isASMR || player.raw[player.wood] > 0)
  ) {
    contact.visible = true;
    place();
  }
  emptyLogs.hidden = !!active || phase !== "idle";
  weatherTick(dt);
  // Subtle damped-spring log rock on the stump after glancing edge strikes
  if (
    active &&
    phase !== "place" &&
    (Math.abs(logRockX) > 1e-4 ||
      Math.abs(logRockZ) > 1e-4 ||
      Math.abs(logRockVelX) > 1e-4 ||
      Math.abs(logRockVelZ) > 1e-4)
  ) {
    logRockX = clamp(logRockX + logRockVelX * dt, -0.075, 0.075);
    logRockZ = clamp(logRockZ + logRockVelZ * dt, -0.075, 0.075);
    logRockVelX += (-logRockX * 145 - logRockVelX * 15) * dt;
    logRockVelZ += (-logRockZ * 145 - logRockVelZ * 15) * dt;
    active.rotation.order = "YXZ";
    active.rotation.x = logRockX;
    active.rotation.z = logRockZ;
  } else if (active && phase !== "place" && (active.rotation.x !== 0 || active.rotation.z !== 0)) {
    logRockX = logRockZ = logRockVelX = logRockVelZ = 0;
    active.rotation.x = 0;
    active.rotation.z = 0;
  }
  if (hitstop > 0) {
    hitstop = Math.max(0, hitstop - dt);
    return;
  }
  time += dt;
  age += dt;
  if (phase === "swing" && !whoosh && age >= lift + hold) {
    whoosh = true;
    audio.swing(
      Math.max(0.04, lift + hold + drop - age),
      power,
      isASMR ? asmrAxe.tone : (axes[axeId] ?? premiumAxes[axeId - axes.length]).tone,
    );
  }
  if (phase === "double" && !whoosh && age >= 0.105) {
    whoosh = true;
    audio.swing(
      0.075,
      power * 1.1,
      isASMR ? asmrAxe.tone * 1.08 : 1.08,
    );
  }
  if (phase === "swing" && age >= lift + hold + drop) {
    // Snap to edge contact before sampling the cutting plane, even after a slow frame.
    tool.position.set(aim, h, targetZ);
    tool.rotation.set(0.3 * Math.sin(yaw), yaw, 0, "YXZ");
    hit();
  } else if (phase === "double" && age >= 0.18) {
    tool.position.set(aim, h, targetZ);
    tool.rotation.set(0.3 * Math.sin(yaw), yaw, 0, "YXZ");
    hit(true);
  } else if (phase === "bite" && age >= bite) {
    if (active && !glancing)
      audio.withdraw(aim * 0.5, kind, lastStrike?.outcome === "critical");
    setPhase("return");
  } else if (phase === "return" && age >= recovery) {
    if (!active) feedback.health(null);
    setPhase(active ? "idle" : "fall");
    if (active && buffered) {
      let p = buffered;
      buffered = null;
      swing(p);
    }
  } else if (
    phase === "fall" &&
    age > logResetDuration(swingStats.speed) - rules.placement
  ) {
    // Retire outgoing rigid bodies before reusing a queued contour.
    pieces = pieces.filter(({ body, mesh, landing, source, turn }) => {
      if (source === queue[0]?.poly) {
        const [x0, x1] = limits(source),
          [z0, z1] = limits(source, "z");
        const correction = turn - (x1 - x0 < z1 - z0 ? PI / 2 : 0);
        returning = {
          pos: mesh.position.clone(),
          q: mesh.quaternion
            .clone()
            .multiply(
              new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), correction),
            ),
        };
      }
      if (landing) return true;
      world.removeBody(body);
      dispose(mesh);
      return false;
    });
    contact.visible = true;
    place();
  }
  if (phase === "place") {
    let f = Math.min(1, age / rules.placement);
    if (returning) {
      const t = f * f * (3 - 2 * f);
      active.position.lerpVectors(returning.pos, new V(0, h / 2, 0), t);
      active.position.y += Math.sin(PI * f) * 1.5;
      active.quaternion.copy(returning.q).slerp(new T.Quaternion(), t);
      if (f === 1) returning = null;
    } else active.position.y = h / 2 + 0.68 * (1 - f) ** 2;
    if (f === 1) {
      audio.land(0.29, 0);
      setPhase("idle");
    }
  }

  const previousStow = axeStow;
  if (axeReturnAt !== null) {
    if (collecting) axeReturnAt = time + axeReturnDelay;
    if (phase !== "swing" && phase !== "bite" && phase !== "return") {
      const direction = time < axeReturnAt ? 1 : -1;
      axeStow = clamp(axeStow + (direction * dt) / axeStowDuration, 0, 1);
      if (direction < 0 && axeStow === 0) axeReturnAt = null;
    }
  }
  pose();
  if (pieces.length) {
    if (phase !== "bite" || age > 0) world.step(1 / 120, dt, 10);
    pieces = pieces.filter(({ body, mesh, born, landing }) => {
      if (landing && time - born >= 0.53) {
        mesh.position.copy(body.position);
        mesh.quaternion.copy(body.quaternion);
        world.removeBody(body);
        yard.release(landing);
        return false;
      }
      if (time - born < 2.32) return true;
      world.removeBody(body);
      dispose(mesh);
      return false;
    });
    for (let { mesh, body } of pieces) {
      mesh.position.copy(body.position);
      mesh.quaternion.copy(body.quaternion);
    }
  }
  yard.update(dt);
  if (isASMR && stackMode === "automatic") {
    const wasCollecting = yard.collecting();
    yard.collectAutomatic();
    if (!wasCollecting && yard.collecting())
      axeReturnAt = time + axeReturnDelay;
  }
  transfer.hidden = !yard.transferable();
  if (isASMR) {
    if (devIntroStage === "pull") {
      devPullAge += dt;
      if (devPullAge >= 0.42) devIntroStage = "intro_ready";
    } else if (devIntroStage === "caught" || devIntroStage === "handoff") {
      devPullAge += dt;
    }
    const tuckBtn = $("#asmr-tuck");
    if (tuckBtn) tuckBtn.hidden = !yard.transferable();
    const wallFill = yard.wallFill();
    const pileBadge = $("#asmr-pile-badge");
    const introHidden = $("#asmr-timber")?.classList.contains("intro-hidden") ?? false;
    $("#asmr-quest")?.classList.toggle("intro-hidden", introHidden);
    $("#asmr-ach-btn")?.classList.toggle("intro-hidden", introHidden);
    pruneRapidHits();
    if (pileBadge) {
      pileBadge.classList.toggle("intro-hidden", introHidden);
      const pileCount = yard.stackedCount();
      const pilePct = Math.round(wallFill * 100);
      const label = `Pile ${pileCount} · ${pilePct}%`;
      if (pileBadge.dataset.label !== label) {
        pileBadge.dataset.label = label;
        const textEl = $("#asmr-pile-text");
        if (textEl) textEl.textContent = label;
        const barEl = $("#asmr-pile-bar");
        if (barEl) barEl.style.width = `${pilePct}%`;
      }
    }
    if (
      devIntroStage === "active" &&
      !devStackTipShown &&
      !wallCompleting &&
      phase === "idle" &&
      (wallFill >= 0.1 || yard.groundCount() >= 6)
    ) {
      devStackTipShown = true;
      devIntroStage = "intro_stack_tip";
      buffered = null;
      showAsmrBanner(
        {
          kicker: "QUICK TIP",
          title: "Tap the firewood to stack it!",
          note: "Tap or swipe across the split logs · Tap to continue",
        },
        0,
      );
    }
    const remindAt = devIntroStage === "active" ? 0.5 : 0.82;
    if (
      !wallAlmostNoticed &&
      !wallCompleting &&
      wallFill >= remindAt &&
      !yard.wallFull() &&
      (devIntroStage !== "active" || phase === "idle")
    ) {
      wallAlmostNoticed = true;
      if (devIntroStage === "active") {
        devIntroStage = "intro_half";
        buffered = null;
        showAsmrBanner(
          {
            kicker: "HALFWAY THERE",
            title: "Woodpile 50% full!",
            note: "Hurry — the dev is coming back… · Tap to continue",
          },
          0,
        );
      } else {
        showAsmrBanner(
          {
            kicker: "WOODPILE",
            title: "Almost full!",
            note: "A few more billets to finish the stack",
          },
          3600,
        );
      }
    }
    if (!wallCompleting && yard.wallFull() && !yard.collecting() && yard.transferable()) {
      wallCompleting = true;
      wallFinishTimer = 1.25;
      const nextNum = (player.stats.woodpiles ?? 0) + 1;
      const count = yard.stackedCount();
      const bonus = Math.max(
        20,
        Math.round(count * asmrSpeciesSpec(player.wood).timber * 0.2),
      );
      addAsmrTimber(bonus);
      progressAsmrQuest("pile", 1);
      audio.woodpileComplete();
      showAsmrBanner(
        {
          kicker: `WOODPILE #${nextNum}`,
          title: "Woodpile complete!",
          note: `${count} billets stored · +${bonus.toLocaleString("en-US")} 🪵 bonus`,
        },
        4800,
      );
      for (let i = 0; i < 26; i++) {
        spawnSpark(
          (Math.random() - 0.5) * 4.6,
          1.35 + Math.random() * 2.15,
          -7.4 + (Math.random() - 0.5) * 0.6,
          (Math.random() - 0.5) * 0.45,
          0.55 + Math.random() * 0.95,
          (Math.random() - 0.5) * 0.25,
          "sun",
          1.1 + Math.random() * 0.9,
          0.95 + Math.random() * 0.95,
        );
      }
    }
    if (wallCompleting && wallFinishTimer > 0) {
      wallFinishTimer -= dt;
      if (wallFinishTimer <= 0) {
        wallFinishTimer = 0;
        yard.transfer(true).then(() => {
          wallCompleting = false;
          wallAlmostNoticed = false;
          if (devIntroStage === "active") {
            devIntroStage = "caught";
            devPullAge = 0;
            audio.withdraw(0, kind);
            $("#asmr-dock")?.classList.add("intro-hidden");
            $("#asmr-timber")?.classList.add("intro-hidden");
            showAsmrBanner(
              {
                kicker: "THE DEV IS BACK",
                title: "Hey, that's my axe!",
                note: "Do that again and I'll put ads in the game. · Tap to continue",
              },
              0,
            );
          }
          refreshASMRStatistics();
        });
      }
    }
  }
  showChoppingTip();
  rackNotice.hidden = !yard.ready();
  const rackDepth = yard.rackDepth();
  const reach = (100 * rackDepth * Math.sin(tilt)) / height;
  if (reach !== transferReach) {
    transferReach = reach;
    transfer.style.setProperty("--rack-depth", reach + "dvh");
  }
  const free = yard.groundLimit() - yard.groundCount();
  if (free >= requiredSlots) requiredSlots = 1;
  warning.hidden = free >= requiredSlots;
  chips = chips.filter(({ mesh, v }, i) => {
    let item = chips[i];
    item.t += dt;
    v.y -= 20 * dt;
    mesh.position.addScaledVector(v, dt);
    mesh.rotation.x += dt * 12;
    let floor = Math.hypot(mesh.position.x, mesh.position.z) < R ? 0 : -H;
    if (mesh.position.y < floor) {
      mesh.position.y = floor + 0.02;
      v.y *= -0.3;
      v.x *= 0.8;
      v.z *= 0.8;
    }
    if (item.t > 1.7) {
      scene.remove(mesh);
      return false;
    }
    return true;
  });
  updateElementals(dt);
  // A placement or landing can reach its final pose and become idle in this
  // step. Render that pose into the shadow map before resuming idle throttling.
  renderer.shadowMap.autoUpdate =
    wasMoving ||
    movingShadowCasters() ||
    previousStow !== axeStow ||
    time % 0.5 < dt ||
    time < 0.2;
  stackLayer.sync();
  renderer.render(scene, camera);
}
let before = performance.now();
function frame(now) {
  if (!paused) {
    const elapsed = clamp((now - before) / 1000, 0, 1);
    step(Math.min(elapsed, 0.065), elapsed);
  }
  before = now;
  requestAnimationFrame(frame);
}
function pause(value) {
  gesture = null;
  sweeping = null;
  buffered = null;
  paused = value;
  audio.pause(value);
  if (value) {
    flushTime();
    refreshASMRStatistics();
    if (isASMR) {
      const tuckBtn = $("#asmr-tuck");
      if (tuckBtn) tuckBtn.hidden = !yard.transferable();
    }
    menu.showModal();
  } else menu.close();
}
$("#pure-asmr").addEventListener("change", () => {
  stackLayer.invalidate();
  if (paused) {
    stackLayer.sync();
    renderer.render(scene, camera);
  }
});
$("#stop").onclick = () => pause(true);
$("#resume").onclick = () => {
  audio.unlock();
  if (isASMR) setASMRInterfaceHidden($("#hide-interface").checked);
  pause(false);
};
menu.oncancel = (e) => {
  e.preventDefault();
  pause(false);
};
$("#audio").checked = audio.enabled;
$("#vibrate").checked = audio.haptic;
menu.onchange = () =>
  audio.settings($("#audio").checked, $("#vibrate").checked);
if (isASMR) {
  const tuckBtn = $("#asmr-tuck");
  if (tuckBtn)
    tuckBtn.onclick = () => {
      audio.unlock();
      pause(false);
      yard.transfer();
    };
  window.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() === "h" && !menu.open)
      setASMRInterfaceHidden(!interfaceHidden);
  });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !paused) pause(true);
});
showChoppingTip();
requestAnimationFrame(frame);
