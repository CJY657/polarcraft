import { describe, expect, it } from "vitest";

import { TIMELINE_EVENTS } from "@/data/timeline-events";

import {
  CAMERA_START_Z,
  cameraPose,
  cameraZForProgress,
  eventIndexForProgress,
  FIRST_EVENT_Z,
  heroTransition,
  hexToRgb,
  interpolateSky,
  isPastMarker,
  journeyProgress,
  layoutTimelineEvents,
  markerHeight,
  markerOpacity,
  mulberry32,
  READING_DISTANCE,
  progressForEvent,
  scrollProgress,
  scrollTopForProgress,
  smoothProgress,
  terrainHeight,
} from "./immersiveTimeline";

describe("immersive timeline helpers", () => {
  it("keeps the introduction at 600px and gives every event a 700px reading interval", () => {
    const count = layoutTimelineEvents().length;
    expect(scrollTopForProgress(progressForEvent(0, count), count)).toBe(600);
    for (let index = 0; index < count; index++) {
      const progress = progressForEvent(index, count);
      const scrollTop = scrollTopForProgress(progress, count);
      expect(scrollTop).toBeCloseTo(600 + index * 700);
      expect(journeyProgress(scrollTop, count)).toBeCloseTo(progress);
      expect(eventIndexForProgress(journeyProgress(scrollTop, count), count)).toBe(index);
    }
    expect(journeyProgress(-100, count)).toBe(0);
    expect(journeyProgress(100000, count)).toBe(1);
    expect(scrollTopForProgress(-1, count)).toBe(0);
    expect(scrollTopForProgress(2, count)).toBe(26500);
  });

  it("lays out every visible event in stable year order on its side of the valley", () => {
    const markers = layoutTimelineEvents();

    expect(markers).toHaveLength(38);
    expect(markers.every(({ event }) => !event.hidden)).toBe(true);
    expect(markers.map(({ event }) => event.year)).toEqual(
      [...markers].map(({ event }) => event.year).sort((a, b) => a - b),
    );
    for (const { event, x } of markers) {
      expect(Math.abs(x)).toBeGreaterThanOrEqual(5);
      expect(Math.abs(x)).toBeLessThanOrEqual(9);
      expect(Math.sign(x)).toBe(event.track === "optics" ? -1 : 1);
    }
    expect(TIMELINE_EVENTS.filter((event) => event.hidden)).toHaveLength(12);
  });

  it("clamps scroll progress and stops at the final marker for reading", () => {
    expect(scrollProgress(-20, 2_000, 1_000)).toBe(0);
    expect(scrollProgress(500, 2_000, 1_000)).toBe(0.5);
    expect(scrollProgress(2_000, 2_000, 1_000)).toBe(1);

    const markers = layoutTimelineEvents();
    expect(cameraZForProgress(0, markers.length)).toBe(CAMERA_START_Z);
    expect(cameraZForProgress(1, markers.length)).toBe(
      FIRST_EVENT_Z + READING_DISTANCE - (markers.length - 1) * 80,
    );
  });

  it("sways the camera gently around the valley floor", () => {
    const count = layoutTimelineEvents().length;
    expect(cameraPose(0, count)).toEqual({ x: 0, y: 6, z: CAMERA_START_Z });
    for (let progress = 0; progress <= 1; progress += 0.01) {
      const pose = cameraPose(progress, count);
      expect(Math.abs(pose.x)).toBeLessThanOrEqual(2);
      expect(pose.y).toBeGreaterThanOrEqual(4);
      expect(pose.y).toBeLessThanOrEqual(6);
    }
  });

  it("keeps the terrain below the flight path and markers near eye level", () => {
    const highNoise = () => 1;
    const lowNoise = () => -1;
    expect(terrainHeight(highNoise, 0, 0)).toBe(-2);
    expect(terrainHeight(highNoise, 2, 0)).toBeLessThan(4);
    expect(terrainHeight(highNoise, 60, 0)).toBe(23);
    expect(terrainHeight(lowNoise, 0, 0)).toBe(-43);
    expect(markerHeight(highNoise, 7, 0)).toBe(4);
    expect(markerHeight(lowNoise, 7, 0)).toBe(-6);
  });

  it("seeds terrain chunks deterministically", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const values = Array.from({ length: 1000 }, () => a());
    expect(values).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    expect(mulberry32(43)()).not.toBe(values[0]);
  });

  it("matches the reference hero fade and lift transition", () => {
    expect(heroTransition(0)).toEqual({ opacity: 1, lift: 0 });
    expect(heroTransition(100)).toEqual({ opacity: 1, lift: 20 });
    expect(heroTransition(350)).toEqual({ opacity: 0.5, lift: 70 });
    expect(heroTransition(600)).toEqual({ opacity: 0, lift: 100 });
    expect(heroTransition(1_000)).toEqual({ opacity: 0, lift: 100 });
  });

  it("fades markers in from the fog and out just before they pass", () => {
    expect(markerOpacity(100, 0, 0)).toBe(0);
    expect(markerOpacity(140, 0)).toBe(0);
    expect(markerOpacity(125, 0)).toBe(0.5);
    expect(markerOpacity(110, 0)).toBe(1);
    expect(markerOpacity(12, 0)).toBe(1);
    expect(markerOpacity(8, 0)).toBe(0.5);
    expect(markerOpacity(4, 0)).toBe(0);
    expect(markerOpacity(-10, 0)).toBe(0);
  });

  it("greys a marker only after the camera has passed its reading point", () => {
    expect(isPastMarker(READING_DISTANCE, 0)).toBe(false);
    expect(isPastMarker(30, 0)).toBe(false);
    expect(isPastMarker(20, 0)).toBe(true);
  });

  it("positions all 38 events at full opacity, including both endpoints", () => {
    const markers = layoutTimelineEvents();
    markers.forEach((marker, index) => {
      const progress = progressForEvent(index, markers.length);
      const cameraZ = cameraZForProgress(progress, markers.length);
      expect(eventIndexForProgress(progress, markers.length)).toBe(index);
      expect(cameraZ - marker.z).toBeCloseTo(READING_DISTANCE);
      expect(markerOpacity(cameraZ, marker.z, progress)).toBe(1);
      expect(isPastMarker(cameraZ, marker.z)).toBe(false);
    });
    expect(eventIndexForProgress(0, markers.length)).toBe(-1);
    expect(progressForEvent(-1, markers.length)).toBe(progressForEvent(0, markers.length));
    expect(progressForEvent(100, markers.length)).toBe(1);
  });

  it("uses elapsed time instead of refresh rate for easing and never overshoots", () => {
    const advance = (fps: number) => {
      let progress = 0;
      for (let frame = 0; frame < fps; frame++) progress = smoothProgress(progress, 1, 1000 / fps);
      return progress;
    };
    expect(advance(30)).toBeCloseTo(advance(60), 10);
    expect(advance(144)).toBeCloseTo(advance(60), 10);
    expect(smoothProgress(0, 1, 16)).toBeGreaterThan(0);
    expect(smoothProgress(0, 1, 16)).toBeLessThan(1);
    expect(smoothProgress(1, 0, 16)).toBeGreaterThan(0);
    expect(smoothProgress(1, 0, 16)).toBeLessThan(1);
    expect(smoothProgress(0.4, 1, 0)).toBe(0.4);
    expect(smoothProgress(0, 1, 1000 / 60)).toBeCloseTo(0.08);
    expect(smoothProgress(0.4, 1, -1)).toBe(0.4);
  });

  it("keeps a milestone fully readable through 825px of continuous scrolling", () => {
    const markers = layoutTimelineEvents();
    for (const index of [0, 10, markers.length - 1]) {
      const stop = scrollTopForProgress(progressForEvent(index, markers.length), markers.length);
      // The intro precedes the first event and nothing follows the last one.
      const first = index === 0 ? 0 : -425;
      const last = index === markers.length - 1 ? 0 : 400;
      for (let offset = first; offset <= last; offset += 25) {
        const progress = journeyProgress(stop + offset, markers.length);
        const cameraZ = cameraZForProgress(progress, markers.length);
        expect(markerOpacity(cameraZ, markers[index].z, progress)).toBeCloseTo(1);
      }
    }
  });

  it("keeps at most two event markers visible at once", () => {
    const markers = layoutTimelineEvents();
    const finalCameraZ = cameraZForProgress(1, markers.length);

    for (let cameraZ = CAMERA_START_Z; cameraZ >= finalCameraZ; cameraZ -= 1) {
      const visibleCount = markers.filter(({ z }) => markerOpacity(cameraZ, z) > 0).length;
      expect(visibleCount).toBeLessThanOrEqual(2);
    }
  });

  it("cycles from paper daylight through night and back", () => {
    const paper = hexToRgb("#eeeee6");
    const night = hexToRgb("#2a323a");

    expect(interpolateSky(0)).toEqual(paper);
    expect(interpolateSky(1)).toEqual(paper);
    expect(interpolateSky(0.64)).toEqual(night);
    expect(interpolateSky(0.11)[0]).toBeCloseTo((paper[0] + hexToRgb("#8a929a")[0]) / 2);
    expect(interpolateSky(0.5)[0]).toBeLessThan(interpolateSky(0.3)[0]);
    expect(interpolateSky(-1)).toEqual(paper);
    expect(interpolateSky(2)).toEqual(paper);
  });
});
