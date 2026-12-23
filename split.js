import { rules, woodFracture, woodResponse } from "./balance.js";
import { area, limits } from "./wood.js";
const eps = 1e-8,
  mix = (x, y, k) => x + (y - x) * k;
export function needsCut(p) {
  const [x0, x1] = limits(p),
    [z0, z1] = limits(p, "z");
  return area(p) > rules.maxArea && Math.min(x1 - x0, z1 - z0) > rules.minWidth;
}
export function inside(poly, p) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a.z > p.z !== b.z > p.z &&
      p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x
    )
      yes = !yes;
  }
  return yes;
}
function uvAt(poly) {
  // The original circular texture coordinates undergo only rigid motions and uniform scale.
  let a = poly[0],
    b = poly.reduce((best, p) =>
      Math.hypot(p.x - a.x, p.z - a.z) > Math.hypot(best.x - a.x, best.z - a.z)
        ? p
        : best,
    );
  let dx = b.x - a.x,
    dz = b.z - a.z,
    len = dx * dx + dz * dz;
  let c = ((b.u - a.u) * dx + (b.v - a.v) * dz) / len,
    s = ((b.v - a.v) * dx - (b.u - a.u) * dz) / len;
  return (x, z) => ({
    x,
    z,
    u: a.u + c * (x - a.x) - s * (z - a.z),
    v: a.v + s * (x - a.x) + c * (z - a.z),
  });
}
export function section(poly, point, angle, fromFront = false) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const normal = (p) => c * (p.x - point.x) - s * (p.z - point.z);
  const along = (p) => s * (p.x - point.x) + c * (p.z - point.z);
  const at = (t, d = 0) => ({
    x: point.x + s * t + c * d,
    z: point.z + c * t - s * d,
  });
  const crossings = [];
  poly.forEach((v, i) => {
    const w = poly[(i + 1) % poly.length];
    let a = normal(v),
      b = normal(w);
    if (Math.abs(a) < eps) a = 0;
    if (Math.abs(b) < eps) b = 0;
    if (a > 0 === b > 0) return;
    const f = a / (a - b);
    crossings.push({
      t: mix(along(v), along(w), f),
      edge: (i + f) % poly.length,
    });
  });
  crossings.sort((a, b) => a.t - b.t);
  // A previous fracture can make a concave outline. Use only the interval hit.
  for (let i = 0; i + 1 < crossings.length; i += 2) {
    let lo = crossings[i],
      hi = crossings[i + 1];
    if (
      (fromFront
        ? i + 2 === crossings.length
        : lo.t < 0.0001 && hi.t > -0.0001) &&
      hi.t - lo.t > 0.001
    )
      return { lo, hi, normal, along, at, poly };
  }
}
function segment(p, a, b) {
  if (!p.edge) return {};
  const [u, v] = p.edge;
  return { edge: [mix(u, v, a), mix(u, v, b)] };
}
function branch(poly, start, end, seam) {
  // Walk the inherited boundary, then return along the shared fracture in reverse.
  const n = poly.length,
    a = start.edge,
    b = end.edge + (end.edge <= a ? n : 0),
    out = [];
  for (let k = a; k < b - eps;) {
    let i = Math.floor(k),
      next = Math.min(i + 1, b),
      p = poly[i % n];
    out.push({
      ...(k === a ? seam.at(-1) : p),
      ...segment(p, k - i, next - i),
    });
    k = next;
  }
  for (let i = 0; i < seam.length - 1; i++) {
    let p = seam[i];
    out.push({ ...p, edge: [p.tex, seam[i + 1].tex] });
  }
  return out.filter((p, i) => {
    const q = out[(i + 1) % out.length];
    return Math.hypot(p.x - q.x, p.z - q.z) > eps;
  });
}
export function plan(poly, point, angle, wood = {}, minimum = rules.minPiece) {
  const line = section(poly, point, angle);
  if (!line) return null;
  const { lo, hi, normal, along, at } = line;
  const back = lo.t,
    front = hi.t,
    len = front - back,
    uv = uvAt(poly);
  const { grain = 0, seed = 0, knots = [], cracks = [], target = null } = wood;
  const texture = woodFracture[wood.kind ?? 0];
  const influence = (items) =>
    items.map((p) => ({
      t: along(p),
      d: normal(p),
      strength: p.strength ?? 1,
      slope: 0.26 * Math.sin(2 * ((p.angle ?? angle) - angle)),
    }));
  const rings = influence(knots),
    checks = influence(cracks);
  let samples = [back, front];
  for (let i = 1; i < Math.ceil(len / 0.098); i++)
    samples.push(back + (len * i) / Math.ceil(len / 0.098));
  if (back < -0.001 && front > 0.001) samples.push(0);
  samples.sort((a, b) => a - b);
  const path = samples
    .filter((t, i) => !i || t - samples[i - 1] > eps)
    .map((t) => {
      let u = (t - back) / len,
        phase = seed * 31 + t * 17;
      let drift =
        0.052 * texture.grain * Math.sin(2 * (grain - angle)) * t +
        texture.irregularity *
          (0.016 * Math.sin(phase) + 0.012 * Math.sin(phase * 2.83));
      for (const p of rings)
        drift -=
          Math.sign(p.d || 1) *
          0.142 *
          texture.knots *
          Math.exp(-((t - p.t) ** 2 / 0.083 + (p.d * p.d) / 0.058));
      for (const p of checks)
        drift +=
          p.strength *
          (p.d + p.slope * (t - p.t)) *
          0.59 *
          Math.exp(-((t - p.t) ** 2 / 0.12 + (p.d * p.d) / 0.055));
      if (target) {
        for (let i = 1; i < target.seam.length; i++) {
          const a = target.seam[i - 1],
            b = target.seam[i];
          const ta = along(a),
            tb = along(b);
          if (
            t < Math.min(ta, tb) ||
            t > Math.max(ta, tb) ||
            Math.abs(tb - ta) < eps
          )
            continue;
          const offset = mix(normal(a), normal(b), (t - ta) / (tb - ta));
          drift = mix(drift, offset, 0.82);
          break;
        }
      }
      const d =
        drift * Math.sin(Math.PI * u) * Math.min(1, Math.abs(t) * 7, len);
      return { t, d, tex: 0.04 + 0.92 * u };
    });
  // Reject excursions outside the parent near an old check or narrow tip.
  for (let pass = 0; pass <= 10; pass++) {
    const seam = path.map(({ t, d, tex }) => {
      const { x, z } = at(t, pass === 10 ? 0 : d * 2 ** -pass);
      return { ...uv(x, z), tex };
    });
    if (
      pass < 10 &&
      seam.some((v, i) => i > 0 && i < seam.length - 1 && !inside(poly, v))
    )
      continue;
    if (
      pass < 10 &&
      poly.some((v) => {
        const t = along(v);
        if (t <= back + eps || t >= front - eps) return false;
        const j = path.findIndex((p) => p.t >= t),
          a = path[j - 1],
          b = path[j];
        let offset = mix(a.d, b.d, (t - a.t) / (b.t - a.t)) * 2 ** -pass;
        return normal(v) * (normal(v) - offset) < 0;
      })
    )
      continue;
    // Positive perimeter winding. The low-to-high seam bounds the negative half-space.
    const parts = [
      branch(poly, hi, lo, seam),
      branch(poly, lo, hi, [...seam].reverse()),
    ];
    const fraction = Math.min(...parts.map(area)) / area(poly);
    if (fraction * area(poly) < minimum) return null;
    return { parts, angle, fraction, front, back, seam };
  }
  return null;
}

// Extend the existing visible ribbon from its tips. Only new wood follows
// the planned path, so a player can keep striking an aligned point.
export function extendCrack(poly, seam, bladeSection, cut, distance) {
  function tipDirection(tip, neighbor) {
    const dx = tip.x - neighbor.x,
      dz = tip.z - neighbor.z;
    const angle = Math.atan2(dx, dz);
    const t = bladeSection.along(tip);
    const side = Math.sign(t - bladeSection.along(neighbor)) || 1;
    const bound = side > 0 ? cut.front : cut.back;
    const sample = Math.max(cut.back, Math.min(cut.front, t + side * distance));
    if (Math.abs(sample - t) < eps || Math.abs(bound - t) < eps) return angle;
    const first = cut.seam.reduce((best, p) =>
      Math.abs(bladeSection.along(p) - t) <
      Math.abs(bladeSection.along(best) - t)
        ? p
        : best,
    );
    const last = cut.seam.reduce((best, p) =>
      Math.abs(bladeSection.along(p) - sample) <
      Math.abs(bladeSection.along(best) - sample)
        ? p
        : best,
    );
    if (first === last) return angle;
    const planned = Math.atan2(last.x - first.x, last.z - first.z);
    const delta = Math.atan2(
      Math.sin(planned - angle),
      Math.cos(planned - angle),
    );
    return angle + Math.max(-0.32, Math.min(0.32, delta * 0.45));
  }
  function extend(tip, neighbor) {
    const angle = tipDirection(tip, neighbor);
    const path = section(poly, tip, angle);
    if (!path || path.hi.t < 0.005) return null;
    const reach = path.hi.t;
    const point = path.at(Math.min(distance, reach));
    return { point, barkEnd: reach <= distance ? { ...point, angle } : null };
  }
  const start = extend(seam[0], seam[1]);
  const end = extend(seam.at(-1), seam.at(-2));
  return {
    seam: [
      ...(start ? [start.point] : []),
      ...seam,
      ...(end ? [end.point] : []),
    ],
    barkEnd: end?.barkEnd ?? start?.barkEnd ?? null,
  };
}

// Seed visible checks deterministically so a reload restores the same surface.
export function naturalChecks(poly, kind, seed, knots) {
  const profile = woodResponse[kind].check;
  if (seed < profile.threshold) return [];
  const count =
    1 +
    Math.min(
      profile.count - 1,
      Math.floor(
        ((seed - profile.threshold) / (1 - profile.threshold)) * profile.count,
      ),
    );
  return Array.from({ length: count }, (_, i) => {
    const angle = (seed + i * 0.333 + i * i * 0.019) * Math.PI * 2;
    return naturalCheck(
      poly,
      {
        x: Math.sin(angle) * profile.origin,
        z: Math.cos(angle) * profile.origin,
        angle,
        strength: 0.54,
      },
      kind,
      seed,
      knots,
    );
  }).filter(Boolean);
}
export function naturalCheck(poly, crack, kind, seed, knots) {
  const profile = woodResponse[kind].check;
  const path = section(poly, crack, crack.angle);
  if (!path) return null;
  const start = Math.max(path.lo.t, -profile.inward),
    end = Math.min(path.hi.t, profile.outward);
  const localKnots = knots.map((p) => ({
    t: path.along(p),
    d: path.normal(p),
  }));
  const seam = Array.from({ length: 11 }, (_, i) => {
    const u = i / 10,
      t = mix(start, end, u);
    let offset = Math.sin(i * 2.7 + seed * 12) * profile.waviness;
    for (const k of localKnots) {
      offset -=
        Math.sign(k.d || 1) *
        profile.knotBend *
        Math.exp(-((t - k.t) ** 2 / 0.033 + (k.d * k.d) / 0.025));
    }
    const p = path.at(t, offset * Math.sin(Math.PI * u));
    return i > 0 && i < 10 && !inside(poly, p) ? path.at(t) : p;
  });
  const barkEnd =
    profile.barkDepth && end === path.hi.t
      ? { ...seam.at(-1), angle: crack.angle, depth: profile.barkDepth }
      : null;
  return { ...crack, width: profile.width, progress: 0, seam, barkEnd };
}
