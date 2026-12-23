import { asmrConfiguration } from "./asmr-config.js";

// The ASMR edition has its own persistent profile and settings namespace.
// The RPG identifiers deliberately remain unchanged for compatibility.
export const edition = globalThis.document?.documentElement?.dataset?.edition || "rpg";
export const isASMR = edition === "asmr";
export const saveKey = isASMR
  ? asmrConfiguration.saveProfile
  : "spruce-firewood-1";
export const preference = (name) => (isASMR ? `asmr:${name}` : name);
