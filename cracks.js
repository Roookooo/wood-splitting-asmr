import { ShapeUtils, Vector2 } from "./lib/three.module.js";
import { inside } from "./split.js";

const eps = 1e-8;
const cross = (a, b, p) =>
  (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
const blend = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  z: a.z + (b.z - a.z) * t,
  shade: (a.shade ?? 0) + ((b.shade ?? 0) - (a.shade ?? 0)) * t,
});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const caps = new WeakMap(),
  ribbons = new WeakMap();

function capTriangles(poly) {
  if (!caps.has(poly)) {
    const triangles = ShapeUtils.triangulateShape(
      poly.map((p) => new Vector2(p.x, p.z)),
      [],
    ).map((ids) => {
      const tri = ids.map((i) => poly[i]);
      if (cross(...tri) < 0) tri.reverse();
      return { tri, box: bounds(tri) };
    });
    caps.set(poly, triangles);
  }
  return caps.get(poly);
}
function bounds(points) {
  return [
    Math.min(...points.map((p) => p.x)),
    Math.max(...points.map((p) => p.x)),
    Math.min(...points.map((p) => p.z)),
    Math.max(...points.map((p) => p.z)),
  ];
}
function clips(a, b) {
  return (
    a[0] <= b[1] + eps &&
    a[1] >= b[0] - eps &&
    a[2] <= b[3] + eps &&
    a[3] >= b[2] - eps
  );
}
function clipEdge(points, a, b) {
  const out = [];
  for (const [i, p] of points.entries()) {
    const q = points[(i + 1) % points.length];
    const d = cross(a, b, p),
      e = cross(a, b, q);
    if (d >= -eps) out.push(p);
    if (d >= -eps !== e >= -eps)
      out.push(blend(p, q, Math.max(0, Math.min(1, d / (d - e)))));
  }
  return out;
}

// Clip the shaded ribbon against the same cap triangulation used by the log.
// The resulting triangles also serve as the strike target.
export function crackSurface(crack, poly) {
  const { seam, width } = crack;
  const cached = ribbons.get(crack);
  if (
    cached &&
    cached.poly === poly &&
    cached.seam === seam &&
    cached.width === width
  )
    return cached.faces;
  const lengths = [0];
  for (let i = 1; i < seam.length; i++)
    lengths.push(lengths.at(-1) + distance(seam[i - 1], seam[i]));
  const total = lengths.at(-1);
  const rows = seam.map((p, i) => {
    const a = seam[Math.max(0, i - 1)],
      b = seam[Math.min(seam.length - 1, i + 1)];
    const along = lengths[i],
      tip = Math.min(along, total - along);
    const taper =
      0.12 +
      0.88 * Math.min(1, tip / Math.min(0.18, total * 0.36 || 0.18)) ** 0.72;
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const normal = (width * taper) / Math.max(eps, Math.hypot(dx, dz));
    const wave =
      1 +
      0.22 * Math.sin(along * 37 + seam[0].x * 9) +
      0.12 * Math.sin(along * 79);
    return [-1, -0.52, 0, 0.54, 1].map((side, index) => {
      const offset = side * normal * wave * (side < 0 ? 0.85 : 1.04);
      return { x: p.x + dz * offset, z: p.z - dx * offset, shade: index };
    });
  });
  const faces = [];
  function append(tri, segment) {
    const box = bounds(tri);
    for (const cap of poly ? capTriangles(poly) : [{ tri: null, box }]) {
      if (!clips(box, cap.box)) continue;
      let part = tri;
      if (cap.tri)
        for (let i = 0; i < 3 && part.length; i++)
          part = clipEdge(part, cap.tri[i], cap.tri[(i + 1) % 3]);
      for (let i = 1; i + 1 < part.length; i++) {
        const vertices = [part[0], part[i], part[i + 1]];
        if (Math.abs(cross(...vertices)) > eps)
          faces.push({ vertices, segment });
      }
    }
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < rows[i].length; j++) {
      const a = rows[i - 1][j - 1],
        b = rows[i - 1][j],
        c = rows[i][j - 1],
        d = rows[i][j];
      append([a, b, c], i - 1);
      append([c, b, d], i - 1);
    }
  ribbons.set(crack, { poly, seam, width, faces });
  return faces;
}

export function barkFacet(poly, p) {
  if (!p) return null;
  let best = null,
    nearest = 0.0001;
  for (const [i, a] of poly.entries()) {
    const b = poly[(i + 1) % poly.length];
    if (
      a.edge ||
      Math.hypot(a.u, a.v) <= 0.965 ||
      Math.hypot(b.u, b.v) <= 0.965
    )
      continue;
    const sweep = Math.atan2(b.v, b.u) - Math.atan2(a.v, a.u);
    if ((sweep + 2 * Math.PI) % (2 * Math.PI) >= 2 * Math.PI * 0.025) continue;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      len = Math.hypot(dx, dz);
    if (len < eps) continue;
    const t = Math.max(
      0,
      Math.min(len, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len),
    );
    const q = { x: a.x + (dx * t) / len, z: a.z + (dz * t) / len };
    const gap = distance(q, p);
    if (gap < nearest) {
      nearest = gap;
      best = { a, t, len, dx: dx / len, dz: dz / len };
    }
  }
  return best;
}

// Clip each segment independently and retain disconnected runs as separate
// cracks. Filtering vertices alone can bridge a concave cut with a false line.
export function fragmentCracks(cracks, poly) {
  return cracks.flatMap((crack) => {
    const runs = [];
    let run = [];
    const flush = () => {
      if (run.length > 1) runs.push(run);
      run = [];
    };
    for (let i = 1; i < crack.seam.length; i++) {
      const a = crack.seam[i - 1],
        b = crack.seam[i],
        ts = [0, 1];
      for (const [j, c] of poly.entries()) {
        const d = poly[(j + 1) % poly.length];
        const e = cross(c, d, a),
          f = cross(c, d, b);
        if (Math.abs(e - f) < eps) continue;
        const t = e / (e - f);
        if (t <= eps || t >= 1 - eps) continue;
        const p = blend(a, b, t);
        if (
          p.x >= Math.min(c.x, d.x) - eps &&
          p.x <= Math.max(c.x, d.x) + eps &&
          p.z >= Math.min(c.z, d.z) - eps &&
          p.z <= Math.max(c.z, d.z) + eps
        )
          ts.push(t);
      }
      ts.sort((x, y) => x - y);
      for (let j = 1; j < ts.length; j++) {
        const lo = ts[j - 1],
          hi = ts[j];
        if (hi - lo < eps) continue;
        if (!inside(poly, blend(a, b, (lo + hi) / 2))) {
          flush();
          continue;
        }
        const start = blend(a, b, lo),
          end = blend(a, b, hi);
        if (!run.length || distance(run.at(-1), start) > eps) {
          flush();
          run = [start];
        }
        run.push(end);
      }
    }
    flush();
    return runs.map((seam) => ({
      ...crack,
      ...seam[Math.floor(seam.length / 2)],
      seam,
      barkEnd:
        barkFacet(poly, crack.barkEnd) &&
        seam.some((p) => distance(p, crack.barkEnd) < 1e-4)
          ? crack.barkEnd
          : null,
    }));
  });
}
