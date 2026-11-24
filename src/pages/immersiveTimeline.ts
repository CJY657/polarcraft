import { TIMELINE_EVENTS, type TimelineEvent } from "@/data/timeline-events";

// World-space layout. The camera stops READING_DISTANCE short of each event.
export const EVENT_SPACING = 80;
export const FIRST_EVENT_Z = -120;
export const READING_DISTANCE = 60;
export const CAMERA_START_Z = 20;
export const JOURNEY_START = 0.08;
const INTRO_SCROLL_DISTANCE = 600;
// A longer scroll interval gives the event time to be read during flight.
const EVENT_SCROLL_DISTANCE = 700;

// Marker visibility window, measured as distance ahead of the camera.
const MARKER_FADE_IN_START = 140;
const MARKER_FADE_IN_END = 110;
const MARKER_FADE_OUT_START = 12;
const MARKER_FADE_OUT_END = 4;
// Once the camera is this close, the event has been read and is drawn as "past".
const MARKER_PAST_DISTANCE = 24;

export const CHUNK_DEPTH = 100;
export const CHUNK_WIDTH = 200;

export function scrollTopForProgress(progress: number, eventCount: number): number {
  const value = clamp01(progress);
  if (value <= JOURNEY_START) return (value / JOURNEY_START) * INTRO_SCROLL_DISTANCE;
  return INTRO_SCROLL_DISTANCE + ((value - JOURNEY_START) / (1 - JOURNEY_START)) *
    Math.max(0, eventCount - 1) * EVENT_SCROLL_DISTANCE;
}

export function journeyProgress(scrollTop: number, eventCount: number): number {
  if (scrollTop <= INTRO_SCROLL_DISTANCE) {
    return clamp01(scrollTop / INTRO_SCROLL_DISTANCE) * JOURNEY_START;
  }
  return JOURNEY_START + (1 - JOURNEY_START) *
    clamp01((scrollTop - INTRO_SCROLL_DISTANCE) / (Math.max(1, eventCount - 1) * EVENT_SCROLL_DISTANCE));
}

export interface ImmersiveTimelineMarker {
  event: TimelineEvent;
  x: number;
  z: number;
}

export type SkyColor = readonly [number, number, number];

export interface HeroTransition {
  opacity: number;
  lift: number;
}

export interface CameraPose {
  x: number;
  y: number;
  z: number;
}

// Paper daylight → dusk → night → dusk → paper, sRGB 0–1.
const SKY_STOPS: ReadonlyArray<{ progress: number; color: SkyColor }> = [
  { progress: 0, color: hexToRgb("#eeeee6") },
  { progress: 0.22, color: hexToRgb("#8a929a") },
  { progress: 0.44, color: hexToRgb("#5a626a") },
  { progress: 0.64, color: hexToRgb("#2a323a") },
  { progress: 0.8, color: hexToRgb("#5a626a") },
  { progress: 1, color: hexToRgb("#eeeee6") },
];

// Five ink sets: [river/low, lowland, ridge, forest canopy, midland]
export const TERRAIN_PALETTES: Readonly<Record<string, readonly string[]>> = {
  spring: ["#1a5e3a", "#3cb371", "#9acd32", "#f0e68c", "#8fbc8f"],
  autumn: ["#4a2511", "#a64b1e", "#d99029", "#f2dca2", "#cc6633"],
  winter: ["#0f2e47", "#2b5975", "#7db3c9", "#e3f4f7", "#538da3"],
  lavender: ["#2d1b4e", "#583671", "#9e6eb3", "#e6d4f0", "#7a528a"],
  charcoal: ["#1a1a1a", "#404040", "#808080", "#e0e0e0", "#606060"],
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function hexToRgb(hex: string): SkyColor {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** Small seeded PRNG so a chunk regenerates identically when the camera flies back. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Noise2D = (x: number, y: number) => number;

/**
 * Two-octave rolling hills. A shallow valley is carved along x = 0 so the
 * camera, which flies at y ≈ 5, never ends up inside a hill.
 */
export function terrainHeight(noise: Noise2D, x: number, z: number): number {
  const hills = noise(x * 0.01, z * 0.01) * 25 + noise(x * 0.03, z * 0.03) * 8 - 10;
  return Math.min(hills, -2 + Math.abs(x) * 0.6);
}

export function markerHeight(noise: Noise2D, x: number, z: number): number {
  return Math.min(4, Math.max(-6, terrainHeight(noise, x, z) + 2.5));
}

export function layoutTimelineEvents(
  events: readonly TimelineEvent[] = TIMELINE_EVENTS,
): ImmersiveTimelineMarker[] {
  return events
    .filter((event) => !event.hidden)
    .map((event, sourceIndex) => ({ event, sourceIndex }))
    .sort((a, b) => a.event.year - b.event.year || a.sourceIndex - b.sourceIndex)
    .map(({ event }, index) => {
      const side = event.track === "optics" ? -1 : 1;
      return {
        event,
        x: side * (7 + Math.sin(index * 0.9) * 2),
        z: FIRST_EVENT_Z - index * EVENT_SPACING,
      };
    });
}

export function scrollProgress(
  scrollTop: number,
  scrollHeight: number,
  viewportHeight: number,
): number {
  const scrollableDistance = scrollHeight - viewportHeight;
  return scrollableDistance > 0 ? clamp01(scrollTop / scrollableDistance) : 0;
}

export function cameraZForProgress(progress: number, eventCount: number): number {
  const firstStop = FIRST_EVENT_Z + READING_DISTANCE;
  if (progress < JOURNEY_START) {
    return CAMERA_START_Z + (firstStop - CAMERA_START_Z) * clamp01(progress / JOURNEY_START);
  }
  return firstStop - Math.max(0, eventCount - 1) * EVENT_SPACING *
    clamp01((progress - JOURNEY_START) / (1 - JOURNEY_START));
}

/** Forward flight with a gentle side-to-side and up-and-down sway. */
export function cameraPose(progress: number, eventCount: number): CameraPose {
  const z = cameraZForProgress(progress, eventCount);
  const travelled = CAMERA_START_Z - z;
  return {
    x: Math.sin(travelled * 0.05) * 2,
    y: 5 + Math.cos(travelled * 0.03),
    z,
  };
}

export function progressForEvent(index: number, eventCount: number): number {
  return JOURNEY_START + clamp01(index / Math.max(1, eventCount - 1)) * (1 - JOURNEY_START);
}

export function eventIndexForProgress(progress: number, eventCount: number): number {
  if (progress < JOURNEY_START - 0.01 || eventCount === 0) return -1;
  return Math.round(clamp01((progress - JOURNEY_START) / (1 - JOURNEY_START)) * (eventCount - 1));
}

export function smoothProgress(current: number, target: number, deltaMs: number): number {
  // 8% per-frame follow at 60Hz, independent of refresh rate.
  return current + (target - current) * (1 - Math.pow(0.92, Math.max(0, deltaMs) / (1000 / 60)));
}

export function heroTransition(scrollY: number): HeroTransition {
  const scrollTop = Math.max(0, scrollY);
  return {
    opacity: scrollTop <= 100 ? 1 : clamp01(1 - (scrollTop - 100) / 500),
    lift: Math.min(scrollTop * 0.2, 100),
  };
}

export function markerOpacity(cameraZ: number, markerZ: number, journeyProgress = 1): number {
  const ahead = cameraZ - markerZ;
  const sceneReveal = clamp01((journeyProgress - 0.04) / 0.03);

  if (ahead <= MARKER_FADE_OUT_END || ahead >= MARKER_FADE_IN_START) return 0;
  if (ahead < MARKER_FADE_OUT_START) {
    return ((ahead - MARKER_FADE_OUT_END) / (MARKER_FADE_OUT_START - MARKER_FADE_OUT_END)) * sceneReveal;
  }
  if (ahead <= MARKER_FADE_IN_END) return sceneReveal;
  return ((MARKER_FADE_IN_START - ahead) / (MARKER_FADE_IN_START - MARKER_FADE_IN_END)) * sceneReveal;
}

export function isPastMarker(cameraZ: number, markerZ: number): boolean {
  return cameraZ - markerZ < MARKER_PAST_DISTANCE;
}

const mixColor = (from: SkyColor, to: SkyColor, amount: number): SkyColor => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

/** Sky and fog share one color so the terrain dissolves into the horizon. */
export function interpolateSky(progress: number): SkyColor {
  const value = clamp01(progress);
  const nextIndex = SKY_STOPS.findIndex((stop) => stop.progress >= value);

  if (nextIndex <= 0) return SKY_STOPS[0].color;

  const from = SKY_STOPS[nextIndex - 1];
  const to = SKY_STOPS[nextIndex];
  return mixColor(from.color, to.color, (value - from.progress) / (to.progress - from.progress));
}
