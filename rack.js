import * as T from "./lib/three.module.js";
import { rackTimberMaterial } from "./wood.js";
import { isASMR } from "./profile.js";

const piecesPerBay = 50;
const baysAcross = 2;
const gap = 0.12;
const firstDepth = -8.45;
// Preserve the apparent billet size of the original 50-piece portrait rack.
export const rackScale = (6.7 * 0.66) / 14;
export const rackDepthStep = 0.98;

// Each depth row is centered on the rear wall. More capacity adds a wider
// open bay, then another row in front, using the same scale for every billet.
export function rackPlan(capacity, property, pack) {
  if (isASMR) {
    // Full-width freestanding woodpile rows framed inside both shed posts;
    // when a row reaches the roof beam ceiling, start the next depth row in front.
    const span = 13.8;
    const width = span * rackScale;
    const makeRow = (depth) => ({
      index: depth,
      depth,
      x: -width / 2,
      width,
      quota: capacity,
      layout: pack(capacity, span),
    });
    const sections = [makeRow(0)];
    let index = 0;
    return {
      sections,
      place(piece) {
        let spot = sections[index].layout.place(piece);
        if (!spot) {
          index++;
          if (!sections[index]) sections.push(makeRow(index));
          spot = sections[index].layout.place(piece);
        }
        return { ...spot, section: sections[index] };
      },
    };
  }
  const sections = [];
  for (let remaining = capacity; remaining > 0;) {
    const row = [];
    for (let col = 0; col < baysAcross && remaining > 0; col++) {
      const quota = Math.min(remaining, piecesPerBay);
      const span =
        (3.15 + (3.85 * quota) / piecesPerBay) * (1 + 0.014 * property);
      const section = {
        index: sections.length,
        depth: Math.floor(sections.length / baysAcross),
        width: span * rackScale,
        quota,
        layout: pack(quota, span),
      };
      remaining -= quota;
      row.push(section);
      sections.push(section);
    }
    const width =
      row.reduce((sum, s) => sum + s.width, 0) + gap * (row.length - 1);
    let x = -width / 2;
    for (const section of row) {
      section.x = x;
      x += section.width + gap;
    }
  }
  let index = 0;
  return {
    sections,
    place(piece) {
      if (sections[index].layout.full) index++;
      const section = sections[index];
      return { ...section.layout.place(piece), section };
    },
  };
}

const rackBaseline = 0.138;
export const rackElevation = ({ height, tilt }) =>
  (height * rackBaseline) / Math.cos(tilt);

export function rackOrigin(section, { tilt }) {
  return new T.Vector3(
    section.x,
    1.65 + firstDepth * Math.tan(tilt),
    firstDepth + section.depth * rackDepthStep,
  );
}

function frame(sections, view) {
  const geo = new T.BoxGeometry();
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.025 + uv.getX(i) * 0.44, 0.035 + uv.getY(i) * 0.43);
  const mesh = new T.InstancedMesh(
    geo,
    rackTimberMaterial(),
    sections.length * 6,
  );
  const part = new T.Object3D();
  const color = new T.Color();
  let i = 0;
  const beam = (x, y, z, width, length, depth, angle, tint) => {
    part.position.set(x, y, z);
    part.scale.set(width, length, depth);
    part.rotation.z = angle;
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix);
    mesh.setColorAt(i++, color.setHex(tint));
  };
  for (const section of sections) {
    const { x, y, z } = rackOrigin(section, view);
    const w = section.width;
    const h = Math.min(2.35, 0.36 + (0.3 * section.quota * rackScale) / w);
    const mid = x + w / 2;
    // Open front, low sill, rear supports and slightly darker cross rails.
    beam(mid, y - 0.054, z, 0.108, w + 0.122, 0.69, Math.PI / 2, 0xac835c);
    beam(x - 0.036, y + h / 2, z - 0.15, 0.076, h, 0.4, 0, 0x9c7658);
    beam(x + w + 0.036, y + h / 2, z - 0.15, 0.076, h, 0.4, 0, 0x927057);
    beam(mid, y + h * 0.28, z - 0.35, 0.097, w, 0.065, Math.PI / 2, 0x785940);
    beam(mid, y + h * 0.73, z - 0.35, 0.105, w, 0.065, Math.PI / 2, 0x805f47);
    beam(mid, y - 0.105, z + 0.345, 0.09, w, 0.036, Math.PI / 2, 0x674831);
  }
  return mesh;
}

// Rack billets already have non-indexed, textured geometry. Bake their world
// transforms into one mesh per material per bay. Carries keep individual meshes.
function merge(meshes) {
  const size = meshes.reduce(
    (sum, mesh) => sum + mesh.geometry.attributes.position.count,
    0,
  );
  const geometry = new T.BufferGeometry();
  const point = new T.Vector3();
  const normal = new T.Matrix3();
  for (const [name, attr] of Object.entries(meshes[0].geometry.attributes)) {
    const data = new Float32Array(size * attr.itemSize);
    let offset = 0;
    for (const mesh of meshes) {
      const a = mesh.geometry.attributes[name];
      if (name === "normal" || name === "position") {
        normal.getNormalMatrix(mesh.matrix);
        for (let i = 0; i < a.count; i++) {
          point.fromBufferAttribute(a, i);
          if (name === "normal") point.applyNormalMatrix(normal);
          else point.applyMatrix4(mesh.matrix);
          point.toArray(data, offset + i * 3);
        }
      } else data.set(a.array, offset);
      offset += a.array.length;
    }
    geometry.setAttribute(name, new T.BufferAttribute(data, attr.itemSize));
  }
  return new T.Mesh(geometry, meshes[0].material);
}

export function rackDisplay(scene) {
  const root = new T.Group();
  root.name = "Storage rack";
  const batches = new Map();
  const bounds = new T.Box3();
  scene.add(root);
  return {
    top({ tilt, height }) {
      bounds.setFromObject(root);
      if (bounds.isEmpty()) return 34;
      const aboveCenter =
        (bounds.max.y - 1.65) * Math.cos(tilt) - bounds.min.z * Math.sin(tilt);
      return 100 * (0.5 - aboveCenter / height);
    },
    align(view) {
      root.position.y = rackElevation(view);
    },
    reset(sections, view) {
      for (const mesh of [...root.children]) {
        mesh.geometry.dispose();
        mesh.dispose?.();
        root.remove(mesh);
      }
      batches.clear();
      if (!isASMR) root.add(frame(sections, view));
      root.position.y = rackElevation(view);
    },
    append(index, meshes) {
      const materials = new Map();
      for (const mesh of meshes) {
        if (!materials.has(mesh.material)) materials.set(mesh.material, []);
        materials.get(mesh.material).push(mesh);
      }
      const section = batches.get(index) ?? new Map();
      batches.set(index, section);
      for (const [material, added] of materials) {
        const old = section.get(material);
        const replacement = merge(old ? [old, ...added] : added);
        replacement.name = "Stacked billets";
        replacement.userData.section = index;
        section.set(material, replacement);
        root.add(replacement);
        if (old) root.remove(old);
        for (const mesh of old ? [old, ...added] : added)
          mesh.geometry.dispose();
      }
    },
  };
}
