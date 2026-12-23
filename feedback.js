import { isASMR, preference } from "./profile.js";

const number = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: isASMR ? 1 : 4,
});
export function woodFeedback() {
  const panel = document.querySelector("#wood-health");
  const capacity = document.querySelector("#stack-capacity");
  const floats = document.querySelector("#damage-feedback");
  const meter = panel.querySelector(".wood-health-meter");
  const name = panel.querySelector("strong");
  const value = panel.querySelector("span");
  const toggle = document.querySelector(isASMR ? "#asmr-show-hud" : "#pure-asmr");
  const key = preference(isASMR ? "asmr-show-hud" : "pure-asmr");
  const isHidden = () => (isASMR ? !toggle?.checked : !!toggle?.checked);
  if (toggle) {
    try {
      toggle.checked = localStorage.getItem(key) === "on";
    } catch {}
  }
  function sync() {
    const hidden = isHidden();
    panel.classList.toggle("pure-hidden", hidden);
    if (!isASMR && capacity) capacity.classList.toggle("pure-hidden", hidden);
    if (hidden) floats.replaceChildren();
  }
  toggle?.addEventListener("change", () => {
    try {
      localStorage.setItem(key, toggle.checked ? "on" : "off");
    } catch {}
    sync();
  });
  sync();
  return {
    health(species, hp, max, fresh = false) {
      panel.hidden = !species;
      if (!species) return;
      meter.classList.toggle("fresh", fresh);
      name.textContent = species;
      value.textContent =
        number.format(hp) + " / " + number.format(max) + " HP";
      meter.style.setProperty("--hp", hp / max);
    },
    strike(hit, position) {
      if (isHidden()) return;
      const label = { critical: "CRITICAL!", knot: "KNOT HIT" }[hit.outcome];
      const float = document.createElement("span");
      float.className = "wood-damage " + hit.outcome;
      float.style.left =
        Math.max(19, Math.min(81, 50 * (1 + position.x))) + "%";
      float.style.top = Math.max(17, Math.min(80, 50 * (1 - position.y))) + "%";
      if (label) {
        const small = document.createElement("small");
        small.textContent = label;
        float.append(small);
      }
      float.append(number.format(hit.damage));
      float.addEventListener("animationend", () => float.remove(), {
        once: true,
      });
      floats.append(float);
    },
  };
}
