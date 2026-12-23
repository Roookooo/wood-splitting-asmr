import { woodResponse } from "./balance.js";
import * as C from "./lib/cannon-es.js";
import { center, area } from "./wood.js";
const V = C.Vec3;
export function clearing(radius, height) {
  let world = new C.World({
    gravity: new V(0, -18.5, 0),
    allowSleep: true,
  });
  world.broadphase = new C.SAPBroadphase(world);
  const woodMat = new C.Material("wood");
  const stumpMat = new C.Material("stump");
  const floorMat = new C.Material("floor");
  // Differentiated physical contacts: soft forest floor deadens rubbery bounces,
  // wood-on-wood clacks crisply, stump gives a solid heavy thump.
  world.addContactMaterial(
    new C.ContactMaterial(woodMat, stumpMat, {
      restitution: 0.16,
      friction: 0.65,
    }),
  );
  world.addContactMaterial(
    new C.ContactMaterial(woodMat, floorMat, {
      restitution: 0.07,
      friction: 0.84,
    }),
  );
  world.addContactMaterial(
    new C.ContactMaterial(woodMat, woodMat, {
      restitution: 0.23,
      friction: 0.52,
    }),
  );
  world.userData = { woodMat };
  let floor = new C.Body({
    material: floorMat,
    shape: new C.Plane(),
    position: new V(0, -height, 0),
  });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  floor.userData = { surface: "floor" };
  world.addBody(floor);
  let stump = new C.Body({
    material: stumpMat,
    shape: new C.Cylinder(radius, radius, height, 28),
    position: new V(0, -height / 2, 0),
  });
  stump.userData = { surface: "stump" };
  world.addBody(stump);
  return world;
}
// Only the rigid-body proxy is convex. Mass and centre use the unmodified contour.
function hull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.z - b.z);
  function chain(list) {
    let out = [];
    for (const p of list) {
      while (out.length >= 2) {
        let a = out.at(-2),
          b = out.at(-1);
        if ((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x) > 1e-8) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  }
  return [...chain(sorted), ...chain(sorted.reverse())];
}
export function fragment(
  world,
  poly,
  h,
  sign,
  power,
  onHit,
  angle = 0,
  gap = 0.036,
  kind = 0,
) {
  const motion = woodResponse[kind].motion;
  const mass = area(poly) * h * motion.density,
    [cx, cz] = center(poly);
  poly = hull(poly);
  let n = poly.length,
    vertices = [],
    faces = [];
  for (let y of [-h / 2, h / 2])
    for (let { x, z } of poly) vertices.push(new V(x - cx, y, z - cz));
  let order = poly.map((_, i) => i);
  faces.push(order, order.map((i) => i + n).reverse());
  for (let i = 0; i < n; i++) {
    let j = (i + 1) % n;
    faces.push([i, i + n, j + n, j]);
  }
  const nx = Math.cos(angle) * sign,
    nz = -Math.sin(angle) * sign;
  const body = new C.Body({
    mass,
    material: world.userData?.woodMat,
    linearDamping: motion.damping,
    angularDamping: motion.damping * 1.2,
    sleepSpeedLimit: 0.16,
    sleepTimeLimit: 0.55,
    shape: new C.ConvexPolyhedron({ vertices, faces }),
    position: new V(cx + nx * gap, h / 2 + 0.012, cz + nz * gap),
  });
  body.userData = { surface: "wood", kind };
  // Lighter splinters pop briskly; heavy Oak halves topple with real mass inertia.
  const massFactor = Math.max(0.68, Math.min(1.38, 1.48 / Math.sqrt(mass + 0.35)));
  const speed = (2.15 + power * 0.72 + Math.random() * 0.28) * motion.speed * massFactor;
  const spin = (2.05 + Math.random() * 0.5) * motion.spin * massFactor;
  const sway = motion.sway * (2 * Math.random() - 1);
  body.velocity.set(
    nx * speed - nz * sway,
    (0.74 + power * 0.42) * motion.lift * massFactor,
    nz * speed + nx * sway,
  );
  body.angularVelocity.set(nz * spin, (0.32 + sway) * sign, -nx * spin);
  body.addEventListener("collide", (e) =>
    onHit(
      Math.abs(e.contact.getImpactVelocityAlongNormal()),
      body.position.x,
      e.body?.userData?.surface ?? "floor",
    ),
  );
  world.addBody(body);
  return body;
}

// Separate the projected collision hulls before the first physics tick.
export function clearance(parts, angle) {
  const d = (p) => p.x * Math.cos(angle) - p.z * Math.sin(angle);
  return Math.max(
    0.035,
    (Math.max(...parts[0].map(d)) - Math.min(...parts[1].map(d))) / 2 + 0.022,
  );
}
