import * as T from "./lib/three.module.js";
export const rand = Math.random,
  PI = Math.PI;
let surface, hardwood, golden, rackMaterials, frameMaterial;
export const rackTimberMaterial = () => frameMaterial;
// The atlas loses fine rings at wall scale. Use original radial UVs for a
// filtered, lower-frequency grain pass, without additional meshes or textures.
function rackMaterial(source) {
  const material = source.clone();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec3 growth; varying vec3 vGrowth;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGrowth=growth;",
      );
    shader.fragmentShader =
      "varying vec3 vGrowth;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 float radiusWood=length(vGrowth.xy);
 float ringPhase=radiusWood*35.0+0.65*sin(radiusWood*14.0+vGrowth.z)+0.3*sin(9.0*vGrowth.y);
 float fadeRing=1.0-smoothstep(1.7,3.8,fwidth(ringPhase));
 float bandWood=smoothstep(.22,.96,cos(ringPhase));
 if(vGrowth.z>0.0)diffuseColor.rgb*=1.03+fadeRing*(.08-.42*bandWood);
 `,
      );
  };
  return material;
}
export async function textures() {
  const [tex, atlas] = await Promise.all(
    ["wood.png", "species.png"].map((src) =>
      new T.TextureLoader().loadAsync(new URL("./" + src, import.meta.url).href),
    ),
  );
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  surface = new T.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.12,
    vertexColors: true,
    roughness: 0.89,
    side: T.DoubleSide,
  });
  hardwood = surface.clone();
  hardwood.map = hardwood.bumpMap = atlas;
  golden = hardwood.clone();
  golden.roughness = 0.53;
  golden.metalness = 0.17;
  golden.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      if(vMapUv.x < 0.33333) {
        float grain = vMapUv.x * 1260.0 + 1.8 * sin(vMapUv.y * 220.0) + 0.8 * sin(vMapUv.y * 560.0);
        float vein = smoothstep(0.94, 1.0, sin(grain))
          * smoothstep(0.1, 0.85, sin(vMapUv.y * 140.0 + vMapUv.x * 50.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.235, 0.061), vein * 0.45);
      }
    `,
    );
  };
  rackMaterials = [surface, hardwood].map(rackMaterial);
  frameMaterial = new T.MeshStandardMaterial({ map: tex, roughness: 0.95 });
}
const shapeProfile = [
  { oval: 0.014, lobe: 0.015, furrow: 0.004 }, // Spruce
  { oval: 0.018, lobe: 0.018, furrow: 0.006 }, // Pine
  { oval: 0.015, lobe: 0.014, furrow: 0.004 }, // Birch
  { oval: 0.022, lobe: 0.024, furrow: 0.004 }, // Beech (fluted)
  { oval: 0.024, lobe: 0.026, furrow: 0.008 }, // Oak (deeply furrowed)
  { oval: 0.030, lobe: 0.032, furrow: 0.010 }, // Knotty Oak (gnarled)
  { oval: 0.018, lobe: 0.018, furrow: 0.006 }, // Golden Oak
];
export function round(radius, n = 56, random = rand, kind = 0) {
  const sp = shapeProfile[kind] ?? shapeProfile[0];
  const p0 = random() * 2 * PI;
  const p1 = random() * 2 * PI;
  const p2 = random() * 2 * PI;
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * PI) / n;
    const r =
      radius *
      (1 +
        sp.oval * Math.cos(2 * a + p0) +
        sp.lobe * Math.cos(3 * a + p1) +
        sp.lobe * 0.55 * Math.sin(5 * a + p2) +
        sp.furrow * Math.cos(9 * a - p1));
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    return { x, z, u: x / radius, v: z / radius, s: i / n };
  });
}
export function area(poly) {
  return poly.reduce((sum, p, i) => {
    let q = poly[(i + 1) % poly.length];
    return sum + (p.x * q.z - p.z * q.x) / 2;
  }, 0);
}
export function limits(poly, k = "x") {
  let a = poly.map((p) => p[k]);
  return [Math.min(...a), Math.max(...a)];
}
export function center(poly) {
  let x = 0,
    z = 0;
  poly.forEach((p, i) => {
    let q = poly[(i + 1) % poly.length],
      w = p.x * q.z - q.x * p.z;
    x += (p.x + q.x) * w;
    z += (p.z + q.z) * w;
  });
  return [x / (6 * area(poly)), z / (6 * area(poly))];
}
export function orient(poly) {
  let [x, z] = center(poly),
    [a, b] = limits(poly),
    [c, d] = limits(poly, "z");
  return poly.map((p) => ({
    ...p,
    x: b - a < d - c ? p.z - z : p.x - x,
    z: b - a < d - c ? x - p.x : p.z - z,
  }));
}
export function timber(
  poly,
  h,
  stump = false,
  shift = 0,
  distant = false,
  kind = 0,
) {
  let pos = [],
    uv = [],
    colors = [],
    growth = distant === "rack" ? [] : null,
    geo = new T.BufferGeometry();
  function vert(p, y, mat, u, v) {
    pos.push(p.x, y, p.z);
    if (growth) {
      if (mat === 1) growth.push(p.u, p.v, 1 + shift * 6);
      else growth.push(0, 0, 0);
    }
    let val = stump ? (mat === 0 ? 0.53 : 1.04) : mat === 1 ? 0.83 : 1;
    if (mat === 0) val *= 0.95 + 0.075 * Math.sin(91 * p.u + 34 * p.v);
    if (distant === "rack" && mat === 1) {
      const radius = Math.hypot(p.u, p.v);
      val *= 1.06 - 0.18 * radius + 0.09 * Math.sin(47 * radius + shift);
    }
    if (kind === 6) {
      if (mat === 0) colors.push(val * 0.35, val * 0.28, val * 0.19);
      else colors.push(val * 1.52, val * 1.46, val * 0.29);
    } else colors.push(val, val, val);
    if (kind)
      uv.push(
        (mat + 0.025 + 0.95 * u) / 3,
        1 - (Math.min(5, kind) - 0.02 - 0.96 * v) / 5,
      );
    else
      uv.push(
        (mat % 2) * 0.5 + 0.006 + u * 0.488,
        (mat < 2 ? 0.5 : 0) + 0.006 + v * 0.488,
      );
  }
  function cap(p, y, m) {
    vert(p, y, m, 0.5 + p.u * 0.453, 0.5 - p.v * 0.453);
  }
  let m = stump ? 3 : 1;
  // Ear clipping follows inward notches in split end grain.
  const triangles = T.ShapeUtils.triangulateShape(
    poly.map((p) => new T.Vector2(p.x, p.z)),
    [],
  );
  for (const [a, b, c] of triangles) {
    for (let i of [a, c, b]) cap(poly[i], h / 2, m);
    for (let i of [a, b, c]) cap(poly[i], -h / 2, m);
  }

  poly.forEach((p, i) => {
    let q = poly[(i + 1) % poly.length],
      a = Math.atan2(p.v, p.u) / PI / 2,
      b = Math.atan2(q.v, q.u) / PI / 2;
    if (b < a) b++;
    if (distant === "rack") {
      // A sliver of dark bark and contact shade frames the sunlit cut end.
      const bark =
        !p.edge && Math.hypot(p.u, p.v) > 0.96 && Math.hypot(q.u, q.v) > 0.96;
      const inset = bark ? 0.916 + 0.018 * Math.sin(32 * p.u + shift) : 0.977;
      for (const [v, k] of [
        [p, 1],
        [q, 1],
        [p, inset],
        [q, 1],
        [q, inset],
        [p, inset],
      ]) {
        const point = { ...v, x: v.x * k, z: v.z * k };
        vert(
          point,
          h / 2 + (k === 1 ? 0.003 : 0.012),
          bark ? 0 : 2,
          0.36 + v.u * 0.28,
          0.5 + v.v * 0.32,
        );
        const shade = k === 1 ? 0.23 : bark ? 0.95 : 0.82;
        for (let i = colors.length - 3; i < colors.length; i++)
          colors[i] *= shade;
      }
    }
    if (p.edge && !stump) {
      // Each seam segment carries the source face UV range even after another cut.
      const dx = q.x - p.x,
        dz = q.z - p.z,
        len = Math.hypot(dx, dz);
      const [u0, u1] = p.edge,
        dir = Math.sign(u1 - u0) || 1,
        cols = distant === "rack" ? 1 : 4,
        rows = distant ? 2 : 7;
      const hashU = (x) => {
        const s = Math.sin(x * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
      };
      const tearing = [0.08, 0.16, 0.64, 0.16, 0.30, 0.72, 0.15][kind] ?? 0.2;
      function ridge(t, f) {
        const u = u0 + t * (u1 - u0);
        // Deterministic grain-flute relief keyed strictly by u (opposite dir interlocks mating faces)
        const flute =
          (hashU(Math.floor(u * 44)) - 0.5) * 0.018 +
          0.008 * Math.sin(u * 132 + f * 2.2);
        const d =
          dir *
          Math.min(0.024, len * 0.19) *
          (0.65 + tearing * 0.85) *
          Math.sin(Math.PI * f) *
          Math.sin(Math.PI * t) *
          (1 + flute * 30);
        return {
          x: p.x + t * dx + (d * dz) / Math.max(1e-5, len),
          z: p.z + t * dz - (d * dx) / Math.max(1e-5, len),
          u,
          f,
          d,
        };
      }
      function fiber(v, shade = 1) {
        vert(v, h * (v.f - 0.5), 2, v.u, v.f);
        // Subtle crevice shading + fresh heartwood luminance contrast
        const s = shade * (1.03 - Math.min(0.14, Math.abs(v.d ?? 0) * 4.5));
        for (let ci = colors.length - 3; ci < colors.length; ci++)
          colors[ci] *= s;
      }
      for (let j = 0; j < cols; j++)
        for (let k = 0; k < rows; k++) {
          let A = ridge(j / cols, k / rows),
            B = ridge((j + 1) / cols, k / rows),
            C = ridge((j + 1) / cols, (k + 1) / rows),
            D = ridge(j / cols, (k + 1) / rows);
          for (let v of [A, D, C, A, C, B]) fiber(v, 1);
        }
      if (!distant && len > 0.036) {
        const tufts = tearing > 0.45 ? 2 : 1;
        for (let tf = 0; tf < tufts; tf++) {
          const f = 0.24 + 0.48 * hashU(u0 * 145 + tf * 19.3);
          const reach = 0.028 + tearing * 0.042;
          let tip = ridge(0.58, Math.min(0.95, f + 0.15));
          tip.x += (reach * dz) / len;
          tip.z -= (reach * dx) / len;
          fiber(ridge(0.36, f), 0.94);
          fiber(ridge(0.60, f), 0.94);
          fiber(tip, 1.06);
        }
      }
      return;
    }
    let bark =
      Math.hypot(p.u, p.v) > 0.91 &&
      Math.hypot(q.u, q.v) > 0.91 &&
      b - a < 0.025;
    if (!bark && !stump) {
      // Index the same ridge from either side of the split so the two faces fit together.
      const [a, b] = p.u < q.u || (p.u === q.u && p.v < q.v) ? [p, q] : [q, p];
      const dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz);
      const cols =
          distant === "rack"
            ? 5
            : distant === "ground"
              ? Math.max(8, Math.ceil(len * 13))
              : Math.max(9, Math.ceil(len * 23)),
        rows = distant === "rack" ? 2 : distant === "ground" ? 5 : 9;
      const seed = 17 * (a.u + b.u) + 23 * (a.v + b.v);
      const outward = a === p ? 1 : -1;
      function ridge(t, f) {
        const env = Math.sin(PI * t),
          r = seed + t * len * 14 + f * 0.42;
        const wobble =
          env *
          (0.038 * Math.sin(r * 0.45 + f * 2) +
            0.022 * Math.cos(r) +
            0.014 * Math.sin(r * 2.7) +
            0.008 * Math.sin(7 * r - f));
        return {
          x: a.x + dx * t + (dz / len) * wobble,
          z: a.z + dz * t - (dx / len) * wobble,
          f,
          t,
        };
      }
      function fiber(pt) {
        vert(
          pt,
          (pt.f - 0.5) * h,
          2,
          0.05 + 0.9 * pt.t + 0.007 * Math.sin(pt.f * 5 + seed),
          pt.f,
        );
      }
      for (let j = 0; j < cols; j++) {
        let t = j / cols,
          end = (j + 1) / cols;
        for (let k = 0; k < rows; k++) {
          let l = ridge(t, k / rows),
            r = ridge(end, k / rows),
            L = ridge(t, (k + 1) / rows),
            R = ridge(end, (k + 1) / rows);
          for (let v of [l, L, R, l, R, r]) fiber(v);
        }
        // Thin broken fibres curl away from the seam, tapering to a point.
        if (j % 3 === 1) {
          let f = 0.12 + 0.65 * (0.5 + 0.5 * Math.sin(seed + 34 * j)),
            tip = ridge(t + 0.4 / cols, f + 0.11 + 0.067 * Math.sin(j));
          tip.x += ((outward * dz) / len) * 0.048;
          tip.z -= ((outward * dx) / len) * 0.048;
          fiber(ridge(t, f));
          fiber(ridge(t + 0.48 / cols, f));
          fiber(tip);
        }
      }
      for (let k of [0, 1]) {
        for (let j = 1; j < cols - 1; j++) {
          for (let pt of [
            ridge(0, k),
            ridge(j / cols, k),
            ridge((j + 1) / cols, k),
          ]) {
            let t = pt.t;
            cap(
              { ...pt, u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t },
              (k - 0.5) * h,
              m,
            );
          }
        }
      }
      return;
    }
    let mat = bark ? 0 : 2;
    let wrap = (t) => Math.abs(1 - (((t + 1) * 4 + 0.41 + shift * 0.2) % 2));
    let u = bark ? wrap(a) : 0.04,
      v = bark ? wrap(b) : 0.94;
    for (let [pt, k] of [
      [p, 0],
      [p, 1],
      [q, 1],
      [p, 0],
      [q, 1],
      [q, 0],
    ])
      vert(pt, (k - 0.5) * h, mat, pt === p ? u : v, k);
  });
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  // Batch the outer faces, retaining separate normals at the cut.
  if (growth)
    geo.setAttribute("growth", new T.Float32BufferAttribute(growth, 3));
  let mesh = new T.Mesh(
    geo,
    kind === 6
      ? golden
      : growth
        ? rackMaterials[kind ? 1 : 0]
        : kind
          ? hardwood
          : surface,
  );

  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export function check(group, x, y, z, length, angle, width, seed) {
  let pts = [];
  for (let i = 0; i < 15; i++) {
    let k = i / 14,
      a = Math.sin(seed + i * 2.7) * 0.026 * Math.sqrt(k),
      w = (1 - k) * width;
    for (let b of [-1, 1]) pts.push(a + w * b, 0.007, k * length);
  }
  let g = new T.BufferGeometry(),
    indices = [];
  for (let i = 0; i < 28; i++) indices.push(i, i + 1, i + 2);
  g.setIndex(indices);
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  let strip = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ color: 0x32180d, side: T.DoubleSide }),
  );
  strip.position.set(x, y, z);
  strip.rotation.y = angle;
  group.add(strip);
  return strip;
}
