import * as T from "./lib/three.module.js";

// Keep the accessible DOM badge as the layout source. Paint its visible
// counterpart into the scene after the rack and before the transparent axe.
export function stackCapacityLayer(element, canvas, scene, camera) {
  const count = element.querySelector("span");
  const progress = element.querySelector("progress");
  const surface = document.createElement("canvas");
  const ctx = surface.getContext("2d");
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sprite.name = "Stack capacity badge";
  sprite.renderOrder = -1;
  sprite.visible = false;
  scene.add(sprite);

  const padding = 10;
  const ratio = 2;
  let dirty = true,
    lastPaint = "";
  const invalidate = () => (dirty = true);
  const observer = new ResizeObserver(invalidate);
  for (const target of [element, element.parentElement, canvas])
    observer.observe(target);
  element.classList.add("canvas-painted");

  function paint(rect) {
    const style = getComputedStyle(element);
    const labelStyle = getComputedStyle(count);
    const barStyle = getComputedStyle(progress);
    const label = count.getBoundingClientRect();
    const bar = progress.getBoundingClientRect();
    surface.width = Math.ceil((rect.width + 2 * padding) * ratio);
    surface.height = Math.ceil((rect.height + 2 * padding) * ratio);
    const w = surface.width / ratio,
      h = surface.height / ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.translate((w - rect.width) / 2, (h - rect.height) / 2);

    const gradient = ctx.createLinearGradient(0, 0, 0, rect.height);
    gradient.addColorStop(0, style.getPropertyValue("--stack-top").trim());
    gradient.addColorStop(1, style.getPropertyValue("--stack-bottom").trim());
    ctx.beginPath();
    ctx.roundRect(
      0.5,
      0.5,
      rect.width - 1,
      rect.height - 1,
      parseFloat(style.borderRadius) - 0.5,
    );
    ctx.save();
    ctx.shadowColor = "#16090355";
    ctx.shadowOffsetY = 2 * ratio;
    ctx.shadowBlur = 6 * ratio;
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = style.borderTopColor;
    ctx.stroke();

    ctx.font = labelStyle.fontSize + " " + labelStyle.fontFamily;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = labelStyle.color;
    ctx.fillText(
      count.textContent,
      label.left - rect.left + label.width / 2,
      label.top - rect.top + label.height / 2,
    );
    const x = bar.left - rect.left,
      y = bar.top - rect.top;
    ctx.beginPath();
    ctx.roundRect(x, y, bar.width, bar.height, bar.height / 2);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = barStyle.backgroundColor;
    ctx.fillRect(x, y, bar.width, bar.height);
    ctx.fillStyle = barStyle.color;
    ctx.fillRect(x, y, (bar.width * progress.value) / progress.max, bar.height);
    ctx.restore();
    map.needsUpdate = true;
  }

  return {
    invalidate,
    sync() {
      if (!dirty) return;
      dirty = false;
      const rect = element.getBoundingClientRect();
      sprite.visible = rect.width > 0;
      if (!sprite.visible) return;
      const key = [
        rect.width,
        rect.height,
        count.textContent,
        progress.value,
        progress.max,
        element.classList.contains("full"),
      ].join(":");
      if (key !== lastPaint) {
        paint(rect);
        lastPaint = key;
      }

      const viewport = canvas.getBoundingClientRect();
      const scaleX = (camera.right - camera.left) / viewport.width;
      const scaleY = (camera.top - camera.bottom) / viewport.height;
      camera.updateWorldMatrix(true, false);
      sprite.position
        .set(
          (rect.left + rect.width / 2 - viewport.left - viewport.width / 2) *
            scaleX,
          (viewport.top + viewport.height / 2 - rect.top - rect.height / 2) *
            scaleY,
          -30,
        )
        .applyMatrix4(camera.matrixWorld);
      sprite.scale.set(
        (surface.width / ratio) * scaleX,
        (surface.height / ratio) * scaleY,
        1,
      );
    },
  };
}
