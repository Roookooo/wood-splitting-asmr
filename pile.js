import { effective, shedValue, stackingDuration } from "./progression.js";
import { split, stack } from "./economy.js";
import { quoteSale, refreshMarket } from "./market.js";
import { balance } from "./balance.js";
import { estates, rules } from "./balance.js";
import * as T from "./lib/three.module.js";
import { timber } from "./wood.js";
import { clunk, land, tuckPile, unlock } from "./sound.js";
import { storage } from "./stock.js";
import { isASMR } from "./profile.js";
import {
  rackPlan,
  rackOrigin,
  rackElevation,
  rackScale,
  rackDisplay,
  rackDepthStep,
} from "./rack.js";
const V = T.Vector3,
  Q = T.Quaternion,
  PI = Math.PI,
  clamp = T.MathUtils.clamp;
const up = new V(0, 1, 0),
  right = new V(1, 0, 0),
  forward = new V(0, 0, 1);
function turn(axis, rad) {
  return new Q().setFromAxisAngle(axis, rad);
}
function noise(id, k = 0) {
  let a = Math.sin(id * 75.17 + k * 13.47) * 3452;
  return a - Math.floor(a);
}
function smooth(t) {
  return t * t * (3 - 2 * t);
}
function bounds(p, q) {
  const box = new T.Box3();
  for (const { x, z } of p.poly)
    for (const y of [-p.h / 2, p.h / 2])
      box.expandByPoint(new V(x, y, z).applyQuaternion(q));
  return box;
}
// Lay a broad split face on the support below. In stack space the long axis
// runs into the screen, and the original end grain faces the player.
function face(p) {
  let widest = 0,
    roll = 0;
  p.poly.forEach((v, i) => {
    // Measure the whole inherited fracture, including its little ridges.
    const next = (j) => p.poly[(j + p.poly.length) % p.poly.length];
    const joined = (j) =>
      next(j).edge &&
      next(j + 1).edge &&
      Math.abs(next(j).edge[1] - next(j + 1).edge[0]) < 1e-7;
    if (joined(i - 1)) return;
    let j = i;
    while (j - i < p.poly.length && joined(j)) j++;
    let w = next(j + 1),
      dx = w.x - v.x,
      dz = w.z - v.z;
    if (dx * dx + dz * dz > widest) {
      widest = dx * dx + dz * dz;
      roll = Math.atan2(dz, dx) + PI;
    }
  });
  return roll;
}
function stackShape(p) {
  let rot = turn(up, face(p));
  const points = p.poly.map((v) => new V(v.x, 0, v.z).applyQuaternion(rot));
  const min = Math.min(...points.map((a) => a.x)),
    max = Math.max(...points.map((a) => a.x));
  const low = Math.min(...points.map((a) => -a.z)),
    high = Math.max(...points.map((a) => -a.z));
  return { min, max, low, high, rot };
}
const resolution = 14;
// Sample both edges of an end-grain silhouette. Concave ends can nest on
// high spots in the course below without reducing pieces to bounding boxes.
function profile(p, angle) {
  const rot = turn(up, angle);
  const pts = p.poly.map((v) => new V(v.x, 0, v.z).applyQuaternion(rot));
  const min = Math.min(...pts.map((v) => v.x)),
    max = Math.max(...pts.map((v) => v.x));
  const w = Math.max(1, Math.ceil((max - min) * resolution));
  const bottom = [],
    top = [];
  for (let i = 0; i < w; i++) {
    const x = min + ((max - min) * (i + 0.5)) / w;
    let lo = Infinity,
      hi = -Infinity;
    for (let j = 0; j < pts.length; j++) {
      const a = pts[j],
        b = pts[(j + 1) % pts.length];
      if (a.x > x === b.x > x) continue;
      const y = -a.z - ((b.z - a.z) * (x - a.x)) / (b.x - a.x);
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    bottom.push(lo);
    top.push(hi);
  }
  return { rot, bottom, top, w, min, max };
}
export function shelf(
  property = 0,
  capacity = shedValue({}, "stack"),
  baySpan,
) {
  const span =
      baySpan ??
      Math.ceil(
        estates[property].span * Math.sqrt(capacity / shedValue({}, "stack")),
      ),
    ceiling = isASMR
      ? 6.25
      : baySpan
        ? rules.wallHeight
        : (rules.wallHeight * span) / estates[0].span;
  const heights = new Float32Array(Math.ceil(span * resolution));
  let count = 0,
    capped = false;
  function place(p) {
    if (count >= capacity || capped) return null;
    const angle = face(p) + (noise(p.id, 5) - 0.5) * 0.11;
    let best = Infinity,
      spot;
    for (const offset of [
      0,
      PI,
      PI / 2,
      -PI / 2,
      0.32,
      -0.32,
      PI + 0.32,
      PI - 0.32,
    ]) {
      const shape = profile(p, angle + offset);
      const { w, bottom, top } = shape;
      for (let i = 0; i <= heights.length - w; i++) {
        let y = -Infinity,
          peak = 0,
          gap = 0;
        for (let j = 0; j < w; j++) y = Math.max(y, heights[i + j] - bottom[j]);
        for (let j = 0; j < w; j++) {
          peak = Math.max(peak, top[j] + y);
          gap += bottom[j] + y - heights[i + j];
        }
        const score =
          peak + (0.95 * gap) / w + 0.001 * i + 4 * Math.max(0, peak - ceiling);
        if (score < best) {
          best = score;
          spot = { shape, i, y, peak };
        }
      }
    }
    if (isASMR && spot.peak > ceiling) {
      capped = true;
      return null;
    }
    const { shape, i, y } = spot;
    for (let j = 0; j < shape.w; j++)
      heights[i + j] = shape.top[j] + y + rules.wallGap;
    count++;
    return {
      x: (i + shape.w / 2) / resolution - (shape.min + shape.max) / 2,
      y,
      span,
      rot: shape.rot,
    };
  }
  return {
    place,
    get full() {
      return count >= capacity || capped;
    },
    get fill() {
      if (capped) return 1;
      let sum = 0;
      for (let i = 0; i < heights.length; i++)
        sum += Math.min(ceiling, heights[i]);
      return Math.min(1, sum / (heights.length * ceiling));
    },
  };
}
export async function piles(scene, dispose, shade, view, onRackChange) {
  const { records, player, legacy, batch, wipe } = await storage();
  const asmrProgressionBase = isASMR
    ? {
        ...player,
        xp: 0,
        earnedAchievements: [],
        legacyAchievementIds: [],
        cabinet: {},
        drops: [],
        serial: 0,
        estates: [],
        supply: [],
        upgrades: { power: 0, speed: 0 },
        skills: { stamina: 0, luck: 0, fortune: 0 },
        shed: { stack: 0, ground: 0, efficiency: 0, speed: 0 },
        stats: {
          logs: Array(7).fill(0),
          collected: Array(7).fill(0),
          strikes: 0,
          validStrikes: 0,
          criticalHits: 0,
          activeSeconds: 0,
          golden: 0,
          extraFat: 0,
        },
      }
    : null;
  const asmrStackDuration = isASMR
    ? stackingDuration(asmrProgressionBase)
    : null;
  let asmrStackDurationScale = 1,
    asmrStackBatch = 1,
    onStackPiece = null;
  const lanes = [[], [], [], [], [], []],
    visible = new Map(),
    moving = new Map();
  const oldStack = records.filter((p) => p.order && !p.archive);
  let asmrStackCapacity = Math.max(160, oldStack.length);
  const stackLimit = () =>
    isASMR ? asmrStackCapacity : shedValue(player, "stack");
  const groundLimit = () => shedValue(player, "ground");
  let bay = oldStack.length ? (oldStack[0].bay ?? 0) : player.home;
  const planRack = (capacity) =>
    rackPlan(capacity, bay, (quota, span) => shelf(bay, quota, span));
  let wall = planRack(Math.max(stackLimit(), oldStack.length));
  const rackView = rackDisplay(scene);
  let displayedCount = oldStack.length;
  const reportRack = () =>
    onRackChange(displayedCount, stackLimit(), rackView.top(view()));
  const stacked = [],
    slot = new Map(),
    archives = new Map();
  let sequence = Math.max(player.last, records.at(-1)?.id || 0),
    order = 0;
  const loose = (p) => lanes[p.lane];
  const ordered = records
    .filter((p) => p.order)
    .sort((a, b) => a.order - b.order);
  function remember(id, p) {
    if (!archives.has(id)) archives.set(id, []);
    archives.get(id).push(p);
  }
  for (const p of records) if (!p.order) loose(p).push(p);
  for (const p of ordered) {
    order = p.order;
    if (p.archive) {
      remember(p.archive, p);
      continue;
    }
    slot.set(p.id, wall.place(p));
    stacked.push(p);
  }
  if (legacy && records.length) {
    player.last = sequence;
    player.lastWall = Math.max(player.lastWall, ...archives.keys());
    player.walls = archives.size + Number(stacked.length >= stackLimit());
    player.xp = player.placed * balance.xp[1] + player.walls * balance.xp[2];
    await batch();
  }
  // Keep the save lanes as side preferences and legacy visibility limits.
  // Resting positions are packed once and retained until a piece is lifted.
  const beds = new Map(),
    floorY = -2.32,
    clearX = 2.14;
  const overlap = (a, b, pad = 0) =>
    Math.max(0, Math.min(a.x1 + pad, b.x1 + pad) - Math.max(a.x0 - pad, b.x0 - pad)) *
    Math.max(0, Math.min(a.z1 + pad, b.z1 + pad) - Math.max(a.z0 - pad, b.z0 - pad));
  const footprint = (b) => Math.max(1e-5, (b.x1 - b.x0) * (b.z1 - b.z0));
  function supportHeight(box, placed) {
    let top = floorY;
    const area = footprint(box);
    for (const bed of placed) {
      // Ignore hairline AABB corner grazes that cause pieces to levitate in mid-air
      if (overlap(box, bed.box) > 0.03 * area)
        top = Math.max(top, bed.top - 0.01);
    }
    return top;
  }
  function bed(p, placed) {
    const scale = isASMR
      ? 0.78
      : Math.min(1, Math.sqrt(30 / groundLimit()));
    const side = p.lane < 3 ? -1 : 1;
    const preferredZ = isASMR
      ? [0.25, 1.15, -0.75][p.lane % 3]
      : [0.4, 2.15, -1.15][p.lane % 3];
    const seed = noise(p.id),
      base = face(p);
    let best;
    const yaws = isASMR
      ? [-1.15, -0.78, -0.44, 0.38, 0.74, 1.12]
      : [0, -0.24, 0.24, -0.46, 0.46, -0.66, 0.66];
    const zCount = isASMR ? 15 : 24;
    const zStart = isASMR ? -1.45 : -2.75;
    const zStep = isASMR ? 0.25 : 0.3;
    for (const yaw of yaws) {
      // Roll some billets onto a fractured side and keep resting angles grounded.
      const lean = (noise(p.id, 2) - 0.5) * 0.08;
      const roll = (noise(p.id, 7) - 0.5) * 0.34 + (seed > 0.74 ? 0.5 : 0);
      const q = turn(up, yaw * side + (seed - 0.5) * 0.18)
        .multiply(turn(right, PI / 2 + lean))
        .multiply(turn(up, base + roll));
      const b = bounds(p, q);
      b.min.multiplyScalar(scale);
      b.max.multiplyScalar(scale);
      const pieceH = b.max.y - b.min.y;
      for (let j = 0; j < zCount; j++)
        for (const insideX of [0.92, 1.32, 1.72, 2.12, 2.48]) {
          const x = side * insideX - (side < 0 ? b.max.x : b.min.x);
          // Keep every billet reachable and visible on portrait mobile screens.
          if (Math.abs(x) > 3.12) continue;
          const z = zStart + j * zStep + (noise(p.id, 3) - 0.5) * 0.24;
          const box = {
            x0: x + b.min.x,
            x1: x + b.max.x,
            z0: z + b.min.z,
            z1: z + b.max.z,
          };
          const nearZ = Math.max(box.z0, -box.z1, 0);
          if (insideX * insideX + nearZ * nearZ < clearX * clearX) continue;
          const overhang = Math.max(
            0,
            Math.max(Math.abs(box.x0), Math.abs(box.x1)) - 3.34,
          );
          const bottom = supportHeight(box, placed);
          const top = bottom + pieceH;
          const area = footprint(box);
          // Evaluate actual supporting contact and check for lateral interpenetration
          let supportArea = 0,
            supX = 0,
            supZ = 0,
            sideClip = 0;
          for (const other of placed) {
            const ov = overlap(box, other.box);
            if (ov <= 0) continue;
            if (Math.abs(other.top - 0.01 - bottom) < 0.06) {
              supportArea += ov;
              supX += ((other.box.x0 + other.box.x1) * 0.5) * ov;
              supZ += ((other.box.z0 + other.box.z1) * 0.5) * ov;
            } else if (other.top > bottom + 0.05 && other.bottom < top - 0.05) {
              sideClip += ov / area;
            }
          }
          const contact = Math.min(1, supportArea / area);
          const centerOffset =
            supportArea > 1e-5
              ? Math.hypot(x - supX / supportArea, z - supZ / supportArea)
              : 0;
          const rise = bottom - floorY;
          const maxHeap = isASMR ? 0.52 : 1.05;
          const score =
            rise * (isASMR ? 6.5 : 4.2) +
            rise * rise * (isASMR ? 5.0 : 3.0) +
            Math.max(0, rise - maxHeap) * (isASMR ? 26 : 18) +
            (rise > 0.01
              ? Math.max(0, 0.48 - contact) * 34 + centerOffset * 4.5
              : 0) +
            sideClip * 28 +
            0.14 * Math.abs(z - preferredZ) +
            0.12 * Math.abs(yaw - (seed - 0.5) * 0.7) +
            0.75 * overhang +
            0.12 * Math.abs(insideX - 1.78) +
            noise(p.id, j + insideX) * 0.07;
          if (!best || score < best.score)
            best = {
              pos: new V(x, bottom - b.min.y, z),
              q,
              scale,
              box,
              score,
              top,
              bottom,
            };
        }
    }
    // A very wide fragment can have its origin outside the viewport bound.
    // The inside face still occupies the playable strip.
    if (!best) {
      const q = turn(right, PI / 2).multiply(turn(up, base));
      const b = bounds(p, q),
        x = side * clearX - (side < 0 ? b.max.x : b.min.x),
        z = preferredZ;
      const box = {
        x0: x + b.min.x,
        x1: x + b.max.x,
        z0: z + b.min.z,
        z1: z + b.max.z,
      };
      const bottom = supportHeight(box, placed);
      best = {
        pos: new V(x, bottom - b.min.y, z),
        q,
        scale: 1,
        box,
        bottom,
        top: bottom + b.max.y - b.min.y,
      };
    }
    return best;
  }
  function restLayout(exposed) {
    for (const id of beds.keys()) if (!exposed.has(id)) beds.delete(id);
    const placed = [...beds.values()].sort((a, b) => a.bottom - b.bottom);
    const settled = [];
    for (const target of placed) {
      const bottom = supportHeight(target.box, settled);
      const dy = bottom - target.bottom;
      target.pos.y += dy;
      target.top += dy;
      target.bottom = bottom;
      settled.push(target);
    }
    for (const p of [...exposed.values()].sort((a, b) => a.id - b.id)) {
      if (beds.has(p.id)) continue;
      const target = bed(p, settled);
      beds.set(p.id, target);
      settled.push(target);
    }
  }
  function rack(p, local = false) {
    const s = slot.get(p.id);
    const layout = view();
    const pos = rackOrigin(s.section, layout);
    pos.x += s.x * rackScale;
    if (!local) pos.y += rackElevation(layout);
    pos.y += ((s.y + 0.1) * rackScale) / Math.cos(layout.tilt);
    pos.z += (noise(p.id, 4) - 0.5) * 0.075;
    const q = turn(right, PI / 2 - layout.tilt + 0.085).multiply(s.rot);
    return { pos, q, scale: rackScale };
  }
  function galleryRack(p, s) {
    const { width, height, tilt } = view();
    const span = s.span,
      scale = (width * 0.66) / span;
    const x = scale * (s.x - span / 2),
      z = -6 + noise(p.id, 4) * scale * 0.25;
    const py = height * 0.138 + scale * (s.y + 0.11);
    const y = 1.65 + (py + z * Math.sin(tilt)) / Math.cos(tilt);
    const q = turn(right, PI / 2 - tilt + 0.085).multiply(s.rot);
    return { pos: new V(x, y, z), q, scale };
  }
  function transferable() {
    return (
      !saving && stacked.length > 0 && !stacked.some((p) => moving.has(p.id))
    );
  }
  function ready() {
    return (
      stacked.length >= stackLimit() && !stacked.some((p) => moving.has(p.id))
    );
  }
  async function transfer(completed = false) {
    if (!transferable()) return false;
    saving = true;
    const id = ++player.lastWall;
    if (isASMR && completed) {
      player.stats.woodpiles = (player.stats.woodpiles ?? 0) + 1;
    }
    const saved = stacked.map((p) => ({ ...p, archive: id }));
    if (!(await batch(saved))) {
      player.lastWall--;
      if (isASMR && completed) player.stats.woodpiles--;
      saving = false;
      return false;
    }
    for (const p of stacked) {
      p.archive = id;
      remember(id, p);
      remove(p.id);
    }
    stacked.length = 0;
    displayedCount = 0;
    slot.clear();
    bay = player.home;
    wall = planRack(stackLimit());
    refresh();
    saving = false;
    if (isASMR) {
      if (!completed) tuckPile();
    } else clunk(1.2);
    return true;
  }
  let saving = false;
  function display(rows, stage) {
    const layout = shelf();
    for (const p of rows) {
      if (layout.full) break;
      const mesh = makeMesh(p);
      apply(mesh, galleryRack(p, layout.place(p)));
      stage.add(mesh);
    }
  }
  function apply(mesh, target) {
    mesh.position.copy(target.pos);
    mesh.quaternion.copy(target.q);
    mesh.scale.setScalar(target.scale);
    mesh.updateMatrixWorld();
  }
  function makeMesh(p) {
    const mesh = timber(
      p.poly,
      p.h,
      false,
      p.shift,
      p.order ? "rack" : "ground",
      p.kind,
    );
    if (p.order) {
      const attr = mesh.geometry.attributes.color;
      const brightness = 0.78 + 0.39 * noise(p.id, 4);
      for (let i = 0; i < attr.count; i++) {
        let k =
          brightness *
          (0.92 +
            0.08 *
              Math.abs((mesh.geometry.attributes.position.getY(i) * 2) / p.h));
        const tint = noise(p.id, 8);
        if (mesh.geometry.attributes.position.getY(i) < 0) k *= 0.6;
        attr.setXYZ(
          i,
          attr.getX(i) * k,
          attr.getY(i) * k * (0.95 + 0.12 * tint),
          attr.getZ(i) * k * (0.91 + 0.21 * tint),
        );
      }
    }
    mesh.castShadow = !p.order;
    mesh.receiveShadow = !p.order;
    return mesh;
  }
  function materialize(p) {
    const mesh = makeMesh(p);
    scene.add(mesh);
    visible.set(p.id, { p, mesh });
    return mesh;
  }
  function remove(id) {
    const o = visible.get(id);
    if (o) dispose(o.mesh);
    visible.delete(id);
  }
  function rebalance(instant = false) {
    const exposed = new Map();
    // Older saves can exceed ground capacity. Buried records resurface as
    // neighbours are collected, without spawning active rigid bodies.
    const visiblePerLane = isASMR
      ? 2
      : Math.ceil(groundLimit() / lanes.length);
    for (const lane of lanes)
      for (const p of lane.slice(-visiblePerLane)) exposed.set(p.id, p);
    restLayout(exposed);
    for (const p of exposed.values()) {
      const job = moving.get(p.id);
      const target = beds.get(p.id);
      if (job?.kind === "fall") {
        job.target = target;
        continue;
      }
      const mesh = visible.get(p.id)?.mesh || materialize(p);
      if (
        !instant &&
        mesh.position.lengthSq() &&
        mesh.position.distanceTo(target.pos) > 0.001
      ) {
        moving.set(p.id, {
          p,
          mesh,
          target,
          kind: "settle",
          from: mesh.position.clone(),
          t: 0,
        });
      } else {
        if (job?.kind === "settle") moving.delete(p.id);
        apply(mesh, target);
      }
    }
    for (let [id, o] of visible)
      if (
        !o.p.order &&
        !exposed.has(id) &&
        !["fall", "gold"].includes(moving.get(id)?.kind)
      ) {
        moving.delete(id);
        remove(id);
      }
  }
  function appendRack(pieces) {
    const sections = new Map();
    for (const p of pieces) {
      const index = slot.get(p.id).section.index;
      const mesh = makeMesh(p);
      apply(mesh, rack(p, true));
      if (!sections.has(index)) sections.set(index, []);
      sections.get(index).push(mesh);
    }
    for (const [index, meshes] of sections) rackView.append(index, meshes);
  }
  function refresh() {
    rackView.reset(wall.sections, view());
    appendRack(stacked.filter((p) => !moving.has(p.id)));
    reportRack();
  }
  function finish(poly, h, shift, side, mesh, kind, credit) {
    let offset = side < 0 ? 0 : 3;
    let lane = [
      offset,
      offset + 1,
      offset + 2,
      3 - offset,
      4 - offset,
      5 - offset,
    ].sort((a, b) => lanes[a].length - lanes[b].length)[0];
    const p = { id: ++sequence, poly, h, shift, lane, order: 0, kind, credit };
    let s = stackShape(p);
    p.thickness = s.high - s.low;
    records.push(p);
    pending.push(p);
    loose(p).push(p);
    visible.set(p.id, { p, mesh });
    const job = { p, mesh, kind: "fall", t: 0 };
    moving.set(p.id, job);
    rebalance();
    return job;
  }
  function release(job) {
    job.from = job.mesh.position.clone();
    job.rot = job.mesh.quaternion.clone();
    job.initialScale = job.mesh.scale.x;
  }
  function collecting() {
    for (const job of moving.values())
      if (job.kind === "carry" || job.kind === "gold") return true;
    return false;
  }
  function growAsmrRack(quantity = 1) {
    if (!isASMR) return;
    if (stackLimit() - stacked.length >= quantity) return;
    while (stackLimit() - stacked.length < quantity) asmrStackCapacity += 50;
    wall = planRack(asmrStackCapacity);
    slot.clear();
    for (const p of stacked) slot.set(p.id, wall.place(p));
    refresh();
  }
  function collectPiece(best, allowCascade = false) {
    if (!best) return false;
    unlock();
    const activeCarries = [...moving.values()].filter(
      (j) => j.kind === "carry" || j.kind === "gold",
    ).length;
    if (saving || (!allowCascade && activeCarries > 0) || activeCarries >= 6)
      return !allowCascade;
    if (best.p.order || moving.get(best.p.id)?.kind === "carry") return false;
    const quantity = isASMR ? asmrStackBatch : shedValue(player, "efficiency");
    growAsmrRack(quantity);
    let remaining = stackLimit() - stacked.length;
    if ((best.p.kind !== 6 || !isASMR) && remaining <= 0) return true;
    if (!stacked.length && bay !== player.home) {
      bay = player.home;
      wall = planRack(stackLimit());
      refresh();
    }
    const origin = best.mesh.position;
    const nearby = [...visible.values()]
      .filter(
        ({ p }) =>
          p !== best.p &&
          !p.order &&
          !["fall", "gold"].includes(moving.get(p.id)?.kind),
      )
      .sort(
        (a, b) =>
          a.mesh.position.distanceToSquared(origin) -
            b.mesh.position.distanceToSquared(origin) || a.p.id - b.p.id,
      );
    const changed = [],
      erased = [];
    const duration = isASMR
      ? asmrStackDuration * asmrStackDurationScale
      : stackingDuration(player);
    for (const { p, mesh } of [best, ...nearby]) {
      if (changed.length + erased.length >= quantity) break;
      if ((p.kind !== 6 || !isASMR) && remaining <= 0) continue;
      const delay =
        (changed.length + erased.length) *
        (isASMR ? 0.16 * asmrStackDurationScale : 0.16);
      const lane = loose(p);
      lane.splice(lane.indexOf(p), 1);
      const job = {
        kind: "carry",
        duration,
        p,
        mesh,
        t: -delay,
        from: mesh.position.clone(),
        rot: mesh.quaternion.clone(),
        initialScale: mesh.scale.x,
      };
      if (p.kind === 6 && !isASMR) {
        records.splice(records.indexOf(p), 1);
        player.oak++;
        player.stats.collected[6]++;
        erased.push(p.id);
        job.kind = "gold";
      } else {
        p.bay = bay;
        slot.set(p.id, wall.place(p));
        p.order = ++order;
        stacked.push(p);
        player.stats.collected[p.kind ?? 0]++;
        onStackPiece?.(p.kind ?? 0);
        remaining--;
        stack(player, p, remaining === 0);
        changed.push(p);
      }
      moving.set(p.id, job);
    }
    batch(changed, erased).then((ok) => {
      if (ok && changed.length) {
        displayedCount += changed.length;
        reportRack();
      }
    });
    rebalance();
    return true;
  }
  function findCollectable(ray, stump) {
    let best,
      near = Infinity;
    for (let { p, mesh } of visible.values()) {
      const job = moving.get(p.id);
      // Allow picking up pieces that have already been handed off from Cannon
      // physics (job.from set), preventing physics conflicts or duplication.
      if (
        p.order ||
        job?.kind === "gold" ||
        job?.kind === "carry" ||
        (job?.kind === "fall" && !job.from)
      )
        continue;
      const hit = ray.intersectObject(mesh, false)[0];
      if (hit && hit.distance < near) {
        best = { p, mesh };
        near = hit.distance;
      }
    }
    if (!best) return null;
    const block = ray.intersectObject(stump, false)[0];
    if (block && block.distance < near) return null;
    return best;
  }
  function collect(ray, stump) {
    const best = findCollectable(ray, stump);
    if (!best) return false;
    return collectPiece(best, false);
  }
  function collectSweep(ray, stump) {
    const best = findCollectable(ray, stump);
    if (!best) return false;
    return collectPiece(best, true);
  }
  function collectAutomatic() {
    if (!isASMR || saving || collecting()) return false;
    const best = [...visible.values()]
      .filter(
        ({ p }) =>
          !p.order &&
          !["fall", "gold", "settle"].includes(moving.get(p.id)?.kind),
      )
      .sort((a, b) => a.p.id - b.p.id)[0];
    return collectPiece(best);
  }
  function step(dt) {
    const settled = [];
    for (let [id, job] of moving) {
      const { kind, p, mesh, from, rot } = job;
      if (!from) continue;
      job.t += dt;
      if (job.t < 0) continue;
      if (kind === "gold") {
        moving.delete(id);
        const pos = mesh.position.clone();
        remove(id);
        land(0.48, pos.x * 0.25);
        document.dispatchEvent(new CustomEvent("oak-credit", { detail: pos }));
      } else if (kind === "carry") {
        const target = rack(p),
          { tilt, height } = view();
        const t = Math.min(1, job.t / job.duration),
          u = Math.min(1, t / 0.87),
          f = smooth(u);
        // Lift in front of the block, pass over its top, then recede into the clearing.
        let z = T.MathUtils.lerp(
          from.z,
          target.pos.z,
          smooth(clamp((u - 0.48) / 0.52, 0, 1)),
        );
        z += 2.6 * Math.sin(Math.PI * u);
        const pitch = Math.tan(tilt);
        const high = height * 0.205;
        const screenY =
          T.MathUtils.lerp(
            from.y - from.z * pitch,
            target.pos.y - target.pos.z * pitch,
            f,
          ) +
          high * Math.sin(PI * u);
        mesh.position.set(
          T.MathUtils.lerp(from.x, target.pos.x, f),
          screenY + z * pitch,
          z,
        );
        mesh.quaternion
          .copy(rot)
          .slerp(target.q, f)
          .multiply(turn(forward, Math.sin(PI * u) * 0.46));
        mesh.scale.setScalar(
          T.MathUtils.lerp(
            job.initialScale ?? 1,
            target.scale,
            smooth(clamp((u - 0.16) / 0.84, 0, 1)),
          ),
        );
        if (u === 1) {
          if (!job.sound) {
            clunk(p.thickness, p.kind ?? 0, target.pos.x * 0.24);
            job.sound = true;
          }
          mesh.position.y += 0.045 * Math.sin((PI * (t - 0.87)) / 0.13);
        }
        if (t === 1) {
          moving.delete(id);
          remove(id);
          if (slot.has(id)) settled.push(p);
        }
      } else if (kind === "fall") {
        const { target } = job;
        const u = Math.min(1, job.t / 0.54);
        const slide = smooth(u);
        mesh.position.lerpVectors(from, target.pos, slide);
        // Keep the original rigid-body pose at the handoff and arc into the
        // assigned resting angle. No new bounce after the piece has settled.
        mesh.position.y += 0.18 * Math.sin(Math.PI * u);
        mesh.quaternion.copy(rot).slerp(target.q, slide);
        mesh.scale.setScalar(
          T.MathUtils.lerp(job.initialScale, target.scale, slide),
        );
        if (u === 1) {
          land(0.72, target.pos.x * 0.25, "floor", p.kind ?? 0);
          moving.delete(id);
          apply(mesh, target);
        }
      } else {
        let t = Math.min(1, job.t / 0.31);
        mesh.position.lerpVectors(from, job.target.pos, t * t);
        if (t === 1) {
          apply(mesh, job.target);
          land(0.36, job.target.pos.x * 0.25, "wood", p.kind ?? 0);
          moving.delete(id);
        }
      }
    }
    if (settled.length) {
      appendRack(settled);
      reportRack();
    }
  }
  const shadows = [-1, 1].map((side) => {
    const s = shade(3.6, -2.302, 0.74);
    s.position.set(side * 2.32, -2.302, 1.68);
    s.scale.y = 1.85;
    return s;
  });
  function update(dt) {
    step(dt);

    shadows.forEach(
      (s, i) =>
        (s.visible = lanes.slice(i * 3, i * 3 + 3).some((l) => l.length)),
    );
  }
  const pending = [];
  function commitSplit(eligible) {
    split(player, pending, eligible);
    batch(pending.splice(0));
  }
  function inventory() {
    const groups = new Map();
    for (const archive of archives.values())
      for (const p of archive) {
        const k = p.kind ?? 0;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(p);
      }
    return groups;
  }
  function refreshDemand() {
    if (saving || !player.market || !refreshMarket(player)) return false;
    batch();
    return true;
  }
  async function sell(rows, expectedGold) {
    if (saving || !rows?.length || rows.some((p) => p.kind === 6)) return false;
    const stored = new Set([...archives.values()].flat());
    const ids = new Set(rows.map((p) => p.id));
    if (ids.size !== rows.length || rows.some((p) => !stored.has(p)))
      return false;
    const refreshed = refreshMarket(player);
    const sale = quoteSale(player, rows, effective(player).raw.fortune);
    if (expectedGold !== undefined && sale.gold !== expectedGold) {
      if (refreshed) await batch();
      return false;
    }
    saving = true;
    const previous = player.market;
    player.market = { ...previous, sold: sale.sold, remainder: sale.remainder };
    player.earned += sale.gold;
    player.sold++;
    const ok = await batch(
      [],
      rows.map((p) => p.id),
    );
    if (ok) {
      for (const [id, archive] of archives) {
        const remaining = archive.filter((p) => !ids.has(p.id));
        if (remaining.length) archives.set(id, remaining);
        else archives.delete(id);
      }
      const kept = records.filter((p) => !ids.has(p.id));
      records.length = 0;
      for (const p of kept) records.push(p);
    } else {
      player.earned -= sale.gold;
      player.market = previous;
      player.sold--;
    }
    saving = false;
    return ok;
  }
  rebalance(true);
  refresh();
  return {
    player,
    batch,
    groundLimit,
    stackLimit,
    applyShedUpgrade(key) {
      if (key === "ground") {
        beds.clear();
        rebalance(true);
      }
      if (key === "stack") {
        if (!stacked.length) bay = player.home;
        wall = planRack(Math.max(stackLimit(), stacked.length));
        for (const p of stacked) slot.set(p.id, wall.place(p));
        refresh();
      }
    },
    rackDepth: () => wall.sections.at(-1).depth * rackDepthStep,
    groundCount: () => lanes.reduce((sum, l) => sum + l.length, 0),
    stackedCount: () => stacked.length,
    wallFill: () => Math.min(1, wall.sections[0]?.layout?.fill ?? 0),
    wallFull: () => Boolean(isASMR && wall.sections[0]?.layout?.full),
    setStackProfile({ durationScale = 1, batch = 1 } = {}) {
      asmrStackDurationScale = Math.max(0.15, Math.min(2, durationScale));
      asmrStackBatch = Math.max(1, Math.min(8, Math.round(batch)));
    },
    setOnStack(fn) {
      onStackPiece = typeof fn === "function" ? fn : null;
    },
    wipe,
    commitSplit,
    sell,
    inventory,
    finish,
    release,
    collect,
    collectSweep,
    collectAutomatic,
    collecting,
    refreshDemand,
    update,
    refresh() {
      rackView.align(view());
      reportRack();
    },
    visible,
    records,
    moving,
    stacked,
    archives,
    display,
    transfer,
    ready,
    transferable,
  };
}
