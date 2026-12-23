import * as T from "./lib/three.module.js";

// Keep the head and haft on one rigid plane. The local origin is the lowest
// opaque pixel of the bevel, measured from the top left of the source PNG.
function spriteMetrics(map, scale, bevelX, bevelY) {
  const { width, height } = map.image;
  const worldW = width * scale;
  const worldH = height * scale;
  return {
    map,
    worldW,
    worldH,
    offsetX: (width / 2 - bevelX) * scale,
    offsetY: (bevelY - height / 2) * scale,
  };
}

export async function axe() {
  const loader = new T.TextureLoader();
  const loadTex = (file) =>
    loader.loadAsync(new URL(file, import.meta.url).href).then((tex) => {
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    });
  const [
    map,
    hatchetMap,
    maulMap,
    infernoMap,
    thunderMap,
    stormMap,
    frostMap,
    sunMap,
    obsidianMap,
    sylvanMap,
    devMap,
    twinfangMap,
    fellingMap,
    beardedMap,
    doublebitMap,
    wedgeMap,
  ] = await Promise.all([
    loadTex("./axe.png"),
    loadTex("./axe-hatchet.png").catch(() => null),
    loadTex("./axe-maul.png").catch(() => null),
    loadTex("./axe-inferno.png").catch(() => null),
    loadTex("./axe-thunder.png").catch(() => null),
    loadTex("./axe-storm.png").catch(() => null),
    loadTex("./axe-frost.png").catch(() => null),
    loadTex("./axe-sunforged.png").catch(() => null),
    loadTex("./axe-obsidian.png").catch(() => null),
    loadTex("./axe-sylvan.png").catch(() => null),
    loadTex("./axe-dev.png").catch(() => null),
    loadTex("./axe-twinfang.png").catch(() => null),
    loadTex("./axe-felling.png").catch(() => null),
    loadTex("./axe-bearded.png").catch(() => null),
    loadTex("./axe-doublebit.png").catch(() => null),
    loadTex("./axe-wedge.png").catch(() => null),
  ]);
  const base = spriteMetrics(map, 1.55 / 570, 210, 658);
  const dedicated = {
    1: hatchetMap ? spriteMetrics(hatchetMap, 4.25 / hatchetMap.image.width, 130, 437) : null,
    3: maulMap ? spriteMetrics(maulMap, 6.45 / maulMap.image.width, 119, 458) : null,
    5: infernoMap ? spriteMetrics(infernoMap, 6.15 / infernoMap.image.width, 162, 552) : null,
    6: thunderMap ? spriteMetrics(thunderMap, 6.1 / thunderMap.image.width, 184, 522) : null,
    7: stormMap ? spriteMetrics(stormMap, 7.25 / stormMap.image.width, 164, 503) : null,
    8: frostMap ? spriteMetrics(frostMap, 6.05 / frostMap.image.width, 112, 440) : null,
    9: sunMap ? spriteMetrics(sunMap, 6.15 / sunMap.image.width, 189, 396) : null,
    10: obsidianMap ? spriteMetrics(obsidianMap, 6.05 / obsidianMap.image.width, 200, 488) : null,
    11: sylvanMap ? spriteMetrics(sylvanMap, 6.0 / sylvanMap.image.width, 167, 475) : null,
    12: devMap ? spriteMetrics(devMap, 5.85 / devMap.image.width, 120, 420) : null,
    13: twinfangMap ? spriteMetrics(twinfangMap, 6.05 / twinfangMap.image.width, 52, 426) : null,
    14: fellingMap ? spriteMetrics(fellingMap, 5.95 / fellingMap.image.width, 77, 416) : null,
    15: beardedMap ? spriteMetrics(beardedMap, 5.4 / beardedMap.image.width, 88, 423) : null,
    16: doublebitMap ? spriteMetrics(doublebitMap, 6.05 / doublebitMap.image.width, 79, 437) : null,
    17: wedgeMap ? spriteMetrics(wedgeMap, 6.55 / wedgeMap.image.width, 77, 417) : null,
  };
  const geo = new T.PlaneGeometry(1, 1, 96, 24);
  const pos = geo.attributes.position;
  const unit = pos.array.slice();
  const blur = { value: new T.Vector2() };
  const style = { value: 0 };
  let activeW = base.worldW;
  let activeH = base.worldH;
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    alphaTest: 0.016,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  // Integrate a short shutter interval in texture space. Alpha-weighting
  // keeps the bright edge from picking up black outside the silhouette.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.styleId = style;
    shader.uniforms.shutter = blur;
    shader.fragmentShader =
      "uniform float styleId; uniform vec2 shutter;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 vec4 sampleColor=texture2D(map,vMapUv);
 if(dot(shutter,shutter)>0.00000001){
 vec4 accum=vec4(sampleColor.rgb*sampleColor.a,sampleColor.a)*4.;
 float sum=4.;
 for(int i=1;i<=8;i++){
 float t=float(i)/8.;
 vec2 coord=vMapUv-shutter*t;
 vec4 s=texture2D(map,coord);
 float weight=1.-.85*t;
 accum+=vec4(s.rgb*s.a,s.a)*weight;
 sum+=weight;
 }
 sampleColor=vec4(accum.rgb/max(.0001,accum.a),accum.a/sum);
 }
 if(styleId>.5){
   float x=vMapUv.x;
   float steel=1.-smoothstep(.136,.161,x);
   float lum=dot(sampleColor.rgb,vec3(.30,.59,.11));
   vec3 tint=vec3(1.);
   if(styleId<1.5){
     tint=mix(vec3(1.22,1.16,.98),vec3(.24,.38,.27),smoothstep(.64,.67,x));
     sampleColor.rgb=mix(sampleColor.rgb*tint,vec3(lum*1.48)*vec3(.92,.97,1.),steel);
   }else if(styleId<2.5){
     sampleColor.rgb*=mix(vec3(.84,.34,.19),vec3(.53,.59,.67),steel);
   }else if(styleId<3.5){
     float wrap=x>.48?.52+.32*sin(x*260.+vMapUv.y*6.):1.;
     float bevel=1.-smoothstep(.08,.2,vMapUv.y);
     sampleColor.rgb=mix(sampleColor.rgb*vec3(.32,.23,.19)*wrap,vec3(lum)*(.22+.78*bevel),steel);
   }else{
     float brass=step(.987,cos(x*107.))*step(.15,x)*step(x,.34);
     float etch=.5+.5*sin(155.*vMapUv.y+sin(x*135.)*3.);
     sampleColor.rgb=mix(sampleColor.rgb*vec3(.63,.39,.27),vec3(1.,.51,.10)*(.34+lum),brass);
     sampleColor.rgb=mix(sampleColor.rgb,lum*vec3(1.2,1.08,.88)+vec3(.17,.082,.016)*pow(etch,6.),steel);
   }
 }
 diffuseColor*=sampleColor;
 `,
      );
  };
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map,
    alphaTest: 0.5,
    side: T.DoubleSide,
  });
  mesh.userData.motion = (amount, roll) =>
    blur.value.set(
      (amount * Math.sin(roll)) / activeW,
      (amount * Math.cos(roll)) / activeH,
    );
  let equipped = -1;
  mesh.userData.equip = (i) => {
    if (equipped === i) return;
    equipped = i;
    const custom = dedicated[i];
    if (custom) {
      if (mat.map !== custom.map) {
        mat.map = custom.map;
        mat.needsUpdate = true;
        mesh.customDepthMaterial.map = custom.map;
        mesh.customDepthMaterial.needsUpdate = true;
      }
      style.value = 0;
      activeW = custom.worldW;
      activeH = custom.worldH;
      for (let n = 0; n < pos.count; n++) {
        pos.setXYZ(
          n,
          unit[n * 3] * custom.worldW + custom.offsetX,
          unit[n * 3 + 1] * custom.worldH + custom.offsetY,
          0,
        );
      }
    } else {
      if (mat.map !== base.map) {
        mat.map = base.map;
        mat.needsUpdate = true;
        mesh.customDepthMaterial.map = base.map;
        mesh.customDepthMaterial.needsUpdate = true;
      }
      style.value = i;
      const baseScale = [1.0, 0.68, 1.04, 1.16, 1.02][i] ?? 1.0;
      const headBoostX = [1.0, 0.92, 1.12, 1.32, 1.04][i] ?? 1.0;
      const headBoostY = [1.0, 0.94, 1.06, 1.24, 1.02][i] ?? 1.0;
      activeW = base.worldW * baseScale;
      activeH = base.worldH * baseScale;
      for (let n = 0; n < pos.count; n++) {
        const x = unit[n * 3] * base.worldW + base.offsetX;
        const y = unit[n * 3 + 1] * base.worldH + base.offsetY;
        const head = 1 - T.MathUtils.smoothstep(x, 0.12, 0.58);
        pos.setXYZ(
          n,
          x * baseScale * (1 + head * (headBoostX - 1)),
          y * baseScale * (1 + head * (headBoostY - 1)),
          0,
        );
      }
    }
    pos.needsUpdate = true;
    geo.computeBoundingSphere();
  };
  mesh.userData.equip(0);
  return mesh;
}
