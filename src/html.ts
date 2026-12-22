import type { Device } from "./types.ts";

export const esc = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// The kinds that have their own drawing in assets/icons.svg.
export const DRAWN = new Set(["printer", "router", "washer", "tv", "ac", "purifier", "laptop", "phone", "oven", "vacuum", "dishwasher", "cooker"]);
export const icon = (name: string, className = ""): string => `<svg class="i ${className}" aria-hidden="true"><use href="/sticky/assets/icons.svg#${name}"/></svg>`;
export const drawingName = (device: Device): string => (DRAWN.has(device.kind) ? device.kind : "device");
export const drawing = (device: Device): string => icon(drawingName(device));

export const RTL = /[\u0590-\u08ff]/;
