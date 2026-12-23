import { strikes } from "./balance.js";

import { crackSurface } from "./cracks.js";

// Triangle versus the finite blade rectangle, in blade-local coordinates.
function crackAlignment(crack, { along, normal, poly }, lo, hi) {
  const halfWidth = strikes.edgeHalfWidth;
  const faces = crackSurface(crack, poly);
  // Measure the tangent of each visible ribbon segment in blade coordinates.
  // The blade basis already includes the log's rotation at impact.
  const degrees = crack.seam.slice(1).map((b, i) => {
    const a = crack.seam[i];
    const across = Math.abs(normal(b) - normal(a));
    const lengthwise = Math.abs(along(b) - along(a));
    return across + lengthwise < 1e-8
      ? Infinity
      : (Math.atan2(across, lengthwise) * 180) / Math.PI;
  });
  let contact = Infinity;
  for (const { vertices, segment } of faces) {
    const angle = degrees[segment];
    if (angle >= contact) continue;
    const tri = vertices.map((p) => ({ x: along(p), z: normal(p) }));
    if (
      tri.every((p) => p.x < lo) ||
      tri.every((p) => p.x > hi) ||
      tri.every((p) => p.z < -halfWidth) ||
      tri.every((p) => p.z > halfWidth)
    )
      continue;
    // The rectangle axes were checked above. Test the triangle edge normals.
    const separated = tri.some((a, j) => {
      const b = tri[(j + 1) % 3];
      const nx = b.z - a.z,
        nz = a.x - b.x;
      const projected = tri.map((p) => nx * p.x + nz * p.z);
      const center = (nx * (lo + hi)) / 2;
      const extent = (Math.abs(nx) * (hi - lo)) / 2 + Math.abs(nz) * halfWidth;
      return (
        Math.max(...projected) < center - extent - 1e-10 ||
        Math.min(...projected) > center + extent + 1e-10
      );
    });
    if (!separated) contact = angle;
  }
  return { contact, nearest: Math.min(...degrees) };
}

// Measure the finite cutting edge in the wood's local frame. Both ends are
// clipped to the connected section containing the impact point.
export function classifyStrike(section, cracks, knots) {
  const lo = Math.max(section.lo.t, -strikes.edgeHalfLength);
  const hi = Math.min(section.hi.t, strikes.edgeHalfLength);
  const ends = [section.at(lo), section.at(hi)];
  const knotIntersection = knots.some((knot) => {
    // Match the visible elliptical knot on the end grain.
    const [a, b] = ends.map((p) => ({
      x: (p.x - knot.x) / strikes.knotRadius,
      z: (p.z - knot.z) / (strikes.knotRadius * strikes.knotAspect),
    }));
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(1, -(a.x * dx + a.z * dz) / (dx * dx + dz * dz)),
    );
    return Math.hypot(a.x + t * dx, a.z + t * dz) <= 1;
  });
  let nearest = Infinity,
    intersected = null;
  for (const crack of cracks) {
    const alignment = crackAlignment(crack, section, lo, hi);
    nearest = Math.min(nearest, alignment.nearest);
    if (alignment.contact < (intersected?.degrees ?? Infinity)) {
      intersected = { crack, degrees: alignment.contact };
    }
  }
  const aligned =
    intersected && intersected.degrees <= strikes.alignmentDegrees + 1e-8;
  const outcome = knotIntersection ? "knot" : aligned ? "critical" : "normal";
  return {
    outcome,
    multiplier: strikes.multiplier[outcome],
    degrees:
      intersected?.degrees ?? (Number.isFinite(nearest) ? nearest : null),
    crackIntersection: !!intersected,
    knotIntersection,
    target: outcome === "critical" ? intersected.crack : null,
  };
}
