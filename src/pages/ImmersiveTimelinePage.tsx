import { useKeyedState } from '@/hooks/useKeyedState';
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

import { PolariScopeLogo } from "@/components/icons";
import {
  cameraPose,
  CHUNK_DEPTH,
  CHUNK_WIDTH,
  eventIndexForProgress,
  heroTransition,
  hexToRgb,
  interpolateSky,
  isPastMarker,
  journeyProgress,
  layoutTimelineEvents,
  markerHeight,
  markerOpacity,
  mulberry32,
  progressForEvent,
  scrollTopForProgress,
  smoothProgress,
  terrainHeight,
  TERRAIN_PALETTES,
  type Noise2D,
} from "./immersiveTimeline";
import "./ImmersiveTimelinePage.css";

type RenderState = "loading" | "ready" | "reduced-motion" | "webgl-unavailable";

const StoryModal = lazy(() =>
  import("@/feature/course/chronicles/StoryModal").then(({ StoryModal: Component }) => ({
    default: Component,
  })),
);

const MARKERS = layoutTimelineEvents();
const JOURNEY_DISTANCE = scrollTopForProgress(1, MARKERS.length);
const FOG_NEAR = 20;
const FOG_FAR = 140;
const LOOK_AHEAD = 150;
const LOOK_BEHIND = 20;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function particlesPerChunk() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency || 4;
  if (window.innerWidth < 640 || memory <= 4 || cores <= 4) return 16_000;
  return 40_000;
}

function navigateToProgress(progress: number) {
  window.scrollTo({
    top: scrollTopForProgress(progress, MARKERS.length),
    behavior: "instant",
  });
}

function navigateToEvent(index: number) {
  const targetIdx = Math.max(0, Math.min(MARKERS.length - 1, index));
  navigateToProgress(progressForEvent(targetIdx, MARKERS.length));
}

export default function ImmersiveTimelinePage() {
  const { i18n } = useTranslation();

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [renderState, setRenderState] = useKeyedState<RenderState>([reducedMotion], () =>
    reducedMotion ? "reduced-motion" : "loading",
  );

  const mainRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const markerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const markerSizesRef = useRef(MARKERS.map(() => ({ width: 0, height: 0 })));
  const progressRef = useRef(0);
  const rangeRef = useRef<HTMLInputElement>(null);
  const wakeRef = useRef<() => void>(() => {});
  const pausedRef = useRef(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const isZh = i18n.language.startsWith("zh");
  const isFallback = renderState === "reduced-motion" || renderState === "webgl-unavailable";

  useEffect(() => {
    if (renderState !== "ready") return;
    const indices = new Map<Element, number>();
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const index = indices.get(entry.target);
        if (index === undefined) continue;
        const box = entry.borderBoxSize[0];
        markerSizesRef.current[index] = {
          width: box?.inlineSize ?? entry.contentRect.width,
          height: box?.blockSize ?? entry.contentRect.height,
        };
      }
      wakeRef.current();
    });
    markerRefs.current.forEach((element, index) => {
      if (!element) return;
      indices.set(element, index);
      observer.observe(element);
    });
    return () => observer.disconnect();
  }, [renderState]);

  useEffect(() => {
    if (isFallback && heroRef.current) heroRef.current.inert = false;
  }, [isFallback]);

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference?.matches ?? false);
    preference?.addEventListener("change", update);
    return () => preference?.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    pausedRef.current = selectedIndex !== null;
    if (selectedIndex === null) {
      wakeRef.current();
      openerRef.current?.focus({ preventScroll: true });
      openerRef.current = null;
    }
  }, [selectedIndex]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedIndex !== null) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === " " && e.target instanceof Element &&
          e.target.closest('button, a, [role="button"]')) return;

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        navigateToEvent(activeIndex < 0 ? 0 : activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        navigateToEvent(activeIndex <= 0 ? 0 : activeIndex - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        navigateToProgress(0);
      } else if (e.key === "End") {
        e.preventDefault();
        navigateToProgress(1);
      } else if (e.key === " " && activeIndex >= 0) {
        e.preventDefault();
        setSelectedIndex(activeIndex);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, selectedIndex]);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas || !hasWebGL()) {
      const frame = window.requestAnimationFrame(() => setRenderState("webgl-unavailable"));
      return () => window.cancelAnimationFrame(frame);
    }

    let cancelled = false;
    let frameId = 0;
    let removeListeners: (() => void) | undefined;
    let disposeRenderer: (() => void) | undefined;

    async function initializeScene() {
      try {
        const [THREE, { SimplexNoise }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/math/SimplexNoise.js"),
        ]);

        if (cancelled || !canvas) return;

        const particleCount = particlesPerChunk();
        const lowPower = particleCount < 40_000;
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: !lowPower,
          powerPreference: "high-performance",
        });

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, 1, 0.1, LOOK_AHEAD + 10);
        const background = new THREE.Color();
        scene.background = background;

        // Solid round dot; the alpha cutoff in the shader keeps its edge crisp.
        const dotCanvas = document.createElement("canvas");
        dotCanvas.width = 64;
        dotCanvas.height = 64;
        const dotCtx = dotCanvas.getContext("2d");
        if (dotCtx) {
          dotCtx.fillStyle = "#ffffff";
          dotCtx.beginPath();
          dotCtx.arc(32, 32, 24, 0, Math.PI * 2);
          dotCtx.fill();
        }
        const dotTexture = new THREE.CanvasTexture(dotCanvas);

        // Uniform and vertex colors bypass three's color management, so they hold sRGB values.
        const fogColor = new THREE.Color();
        const material = new THREE.ShaderMaterial({
          uniforms: {
            pointTexture: { value: dotTexture },
            fogColor: { value: fogColor },
            fogNear: { value: FOG_NEAR },
            fogFar: { value: FOG_FAR },
          },
          vertexShader: `
            attribute float size;
            varying vec3 vColor;
            varying float vFogDepth;
            void main() {
              vColor = color;
              vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
              gl_PointSize = size * (300.0 / -mvPosition.z);
              gl_Position = projectionMatrix * mvPosition;
              vFogDepth = -mvPosition.z;
            }
          `,
          fragmentShader: `
            uniform sampler2D pointTexture;
            uniform vec3 fogColor;
            uniform float fogNear;
            uniform float fogFar;
            varying vec3 vColor;
            varying float vFogDepth;
            void main() {
              vec4 color = vec4(vColor, 1.0) * texture2D(pointTexture, gl_PointCoord);
              if (color.a < 0.5) discard;
              float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
              gl_FragColor = vec4(mix(color.rgb, fogColor, fogFactor), 1.0);
            }
          `,
          transparent: true,
          depthTest: true,
          vertexColors: true,
        });

        const simplex = new SimplexNoise({ random: mulberry32(Math.random() * 2 ** 32) });
        const noise: Noise2D = (x, y) => simplex.noise(x, y);
        const terrainSeed = Math.floor(Math.random() * 2 ** 32);
        const paletteKeys = Object.keys(TERRAIN_PALETTES);
        const palette = TERRAIN_PALETTES[paletteKeys[Math.floor(Math.random() * paletteKeys.length)]]
          .map(hexToRgb);
        const [river, lowland, ridge, canopy, midland] = palette;

        const chunks = new Map<number, InstanceType<typeof THREE.Points>>();

        // Chunk k spans z in (k·DEPTH − DEPTH, k·DEPTH]. Biomes: forest clumps,
        // banded rivers, and height-colored rolling land.
        const buildChunk = (chunkIndex: number) => {
          const random = mulberry32(terrainSeed + Math.imul(chunkIndex, 0x9e3779b1));
          const positions = new Float32Array(particleCount * 3);
          const colors = new Float32Array(particleCount * 3);
          const sizes = new Float32Array(particleCount);
          const offsetZ = chunkIndex * CHUNK_DEPTH;
          let count = 0;

          for (let index = 0; index < particleCount; index += 1) {
            let x = (random() - 0.5) * CHUNK_WIDTH;
            const z = offsetZ - random() * CHUNK_DEPTH;
            const biome = noise(x * 0.02, z * 0.02);
            let y = terrainHeight(noise, x, z);
            let color: readonly number[];
            let size: number;

            if (biome > 0.4) {
              if (random() <= 0.5) continue;
              color = canopy;
              size = 0.8 + random() * 0.5;
              y += random() * 3;
            } else if (biome < -0.3) {
              const flow = Math.sin(x * 0.1 + z * 0.05 + noise(x * 0.05, z * 0.05) * 5);
              if (Math.abs(flow) <= 0.6) continue;
              color = river;
              size = 1.0 + random() * 0.6;
              x += (random() - 0.5) * 2;
              y += -5 + (random() - 0.5) * 2;
            } else {
              const level = (y + 20) / 40 + (random() - 0.5) * 0.2;
              if (level < 0.3) color = river;
              else if (level < 0.5) color = lowland;
              else if (level < 0.7) color = midland;
              else color = ridge;
              size = 0.7 + random() * 0.8;
              y += (random() - 0.5) * 4;
              if (random() > 0.5) x += (random() - 0.5) * 3;
              else x = Math.floor(x / 2) * 2 + random() * 0.5;
            }

            const offset = count * 3;
            positions[offset] = x;
            positions[offset + 1] = y;
            positions[offset + 2] = z;
            colors[offset] = color[0];
            colors[offset + 1] = color[1];
            colors[offset + 2] = color[2];
            sizes[count] = size;
            count += 1;
          }

          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute("position", new THREE.BufferAttribute(positions.subarray(0, count * 3), 3));
          geometry.setAttribute("color", new THREE.BufferAttribute(colors.subarray(0, count * 3), 3));
          geometry.setAttribute("size", new THREE.BufferAttribute(sizes.subarray(0, count), 1));
          const points = new THREE.Points(geometry, material);
          points.frustumCulled = false;
          scene.add(points);
          return points;
        };

        const updateChunks = (cameraZ: number) => {
          const nearest = Math.ceil((cameraZ + LOOK_BEHIND) / CHUNK_DEPTH);
          const farthest = Math.ceil((cameraZ - LOOK_AHEAD) / CHUNK_DEPTH);
          for (let index = nearest; index >= farthest; index -= 1) {
            if (!chunks.has(index)) chunks.set(index, buildChunk(index));
          }
          for (const [index, points] of chunks) {
            if (index <= nearest && index >= farthest) continue;
            scene.remove(points);
            points.geometry.dispose();
            chunks.delete(index);
          }
        };

        let disposed = false;
        disposeRenderer = () => {
          if (disposed) return;
          disposed = true;
          for (const points of chunks.values()) points.geometry.dispose();
          chunks.clear();
          material.dispose();
          dotTexture.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        };

        const markerWorld = MARKERS.map(({ x, z }) => ({ x, y: markerHeight(noise, x, z), z }));

        let sceneProgress = 0;
        let lastTime = 0;
        let previousIndex = -2;
        let previousHeroOpacity = -1;
        let previousCueOpacity = -1;
        const markerStates = MARKERS.map(() => ({ visible: false, interactive: false, past: false }));
        const visibleMarkerBounds: Array<{ left: number; right: number; top: number; bottom: number }> = [];
        let width = window.innerWidth;
        let height = window.innerHeight;

        const requestDraw = () => {
          if (!frameId && !cancelled && !document.hidden && !pausedRef.current) {
            frameId = window.requestAnimationFrame(draw);
          }
        };
        wakeRef.current = requestDraw;

        const updateScroll = () => {
          progressRef.current = journeyProgress(window.scrollY, MARKERS.length);
          requestDraw();
        };

        const resize = () => {
          width = window.innerWidth;
          height = window.innerHeight;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.fov = width < 640 ? 72 : 60;
          camera.updateProjectionMatrix();
          updateScroll();
        };

        const visibilityChange = () => {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
          lastTime = 0;
          requestDraw();
        };

        const contextLost = (event: Event) => {
          event.preventDefault();
          window.cancelAnimationFrame(frameId);
          frameId = 0;
          removeListeners?.();
          disposeRenderer?.();
          wakeRef.current = () => {};
          setRenderState("webgl-unavailable");
        };

        window.addEventListener("scroll", updateScroll, { passive: true });
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", visibilityChange);
        canvas.addEventListener("webglcontextlost", contextLost);

        let listenersActive = true;
        removeListeners = () => {
          if (!listenersActive) return;
          listenersActive = false;
          window.removeEventListener("scroll", updateScroll);
          window.removeEventListener("resize", resize);
          document.removeEventListener("visibilitychange", visibilityChange);
          canvas.removeEventListener("webglcontextlost", contextLost);
        };

        const projected = new THREE.Vector3();

        const draw = (time: number) => {
          frameId = 0;
          if (cancelled || document.hidden || pausedRef.current) {
            lastTime = 0;
            return;
          }
          const delta = lastTime ? Math.min(time - lastTime, 64) : 16;
          lastTime = time;
          sceneProgress = smoothProgress(sceneProgress, progressRef.current, delta);
          const settled = Math.abs(sceneProgress - progressRef.current) < 0.00001;
          if (settled) sceneProgress = progressRef.current;
          const currentJourneyProgress = sceneProgress;

          const pose = cameraPose(currentJourneyProgress, MARKERS.length);
          camera.position.set(pose.x, pose.y, pose.z);
          camera.lookAt(0, 0, pose.z - 50);
          camera.updateMatrixWorld();
          updateChunks(pose.z);

          const sky = interpolateSky(currentJourneyProgress);
          background.setRGB(sky[0], sky[1], sky[2], THREE.SRGBColorSpace);
          fogColor.setRGB(sky[0], sky[1], sky[2]);

          const trackScale = width < 640 ? 0.6 : 1;
          const focusedIndex = eventIndexForProgress(currentJourneyProgress, MARKERS.length);
          if (focusedIndex !== previousIndex) {
            previousIndex = focusedIndex;
            setActiveIndex(focusedIndex);
          }

          if (rangeRef.current) {
            rangeRef.current.value = String(progressRef.current * 1000);
          }
          mainRef.current?.style.setProperty(
            "--journey-progress",
            String(currentJourneyProgress),
          );

          visibleMarkerBounds.length = 0;
          // Cull before projection; only visible markers receive per-frame DOM writes.
          markerWorld.forEach((marker, index) => {
            const element = markerRefs.current[index];
            if (!element) return;
            const state = markerStates[index];
            let opacity = markerOpacity(pose.z, marker.z, currentJourneyProgress);
            if (opacity > 0) {
              projected.set(marker.x * trackScale, marker.y, marker.z).project(camera);
              if (projected.z < -1 || projected.z > 1) opacity = 0;
            }
            if (opacity === 0) {
              if (state.visible) {
                element.style.opacity = "0";
                element.style.pointerEvents = "none";
                element.style.willChange = "auto";
                element.tabIndex = -1;
                element.setAttribute("aria-hidden", "true");
                state.visible = false;
                state.interactive = false;
              }
              return;
            }

            const { width: markerWidth, height: markerHeight } = markerSizesRef.current[index];
            if (!markerWidth || !markerHeight) return;
            const margin = 12;
            const screenX = Math.max(margin + markerWidth / 2, Math.min(
              width - margin - markerWidth / 2, (projected.x * 0.5 + 0.5) * width,
            ));
            const bottom = height - 120;
            let screenY = Math.max(80 + markerHeight, Math.min(
              bottom, (-projected.y * 0.5 + 0.5) * height,
            ));
            const left = screenX - markerWidth / 2;
            const right = screenX + markerWidth / 2;
            for (const previous of visibleMarkerBounds) {
              if (left < previous.right + 12 && right > previous.left - 12 &&
                  screenY > previous.top - 12 && screenY - markerHeight < previous.bottom + 12) {
                screenY = previous.top - 12;
              }
            }
            visibleMarkerBounds.push({ left, right, top: screenY - markerHeight, bottom: screenY });

            element.style.transform = `translate3d(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px, 0) translate(-50%, -100%)`;
            element.style.opacity = String(opacity);
            const past = isPastMarker(pose.z, marker.z);
            if (past !== state.past) {
              element.classList.toggle("past", past);
              state.past = past;
            }
            const interactive = opacity > 0.45;
            if (!state.visible || interactive !== state.interactive) {
              element.style.pointerEvents = interactive ? "auto" : "none";
              element.tabIndex = interactive ? 0 : -1;
              element.setAttribute("aria-hidden", String(!interactive));
            }
            element.style.willChange = !settled ? "transform, opacity" : "auto";
            state.visible = true;
            state.interactive = interactive;
          });

          // Hero fades and lifts as the flight starts; the journey bar takes its place.
          const scrollY = scrollTopForProgress(currentJourneyProgress, MARKERS.length);
          const hero = heroTransition(scrollY);
          if (hero.opacity > 0 || previousHeroOpacity !== hero.opacity) {
            if (heroRef.current) {
              heroRef.current.style.opacity = String(hero.opacity);
              heroRef.current.style.transform = `translate(-50%, calc(-50% - ${hero.lift}px))`;
              heroRef.current.inert = hero.opacity < 0.1;
            }
            if (navRef.current) {
              navRef.current.style.opacity = String(1 - hero.opacity);
              navRef.current.inert = hero.opacity > 0.9;
            }
            previousHeroOpacity = hero.opacity;
          }

          const cueOpacity = Math.max(0, 1 - currentJourneyProgress * 15);
          if (scrollCueRef.current && cueOpacity !== previousCueOpacity) {
            scrollCueRef.current.style.opacity = String(cueOpacity);
            scrollCueRef.current.style.pointerEvents = cueOpacity > 0.1 ? "auto" : "none";
            scrollCueRef.current.inert = cueOpacity <= 0.1;
            previousCueOpacity = cueOpacity;
          }

          renderer.render(scene, camera);
          if (!settled) requestDraw();
          else lastTime = 0;
        };

        resize();
        sceneProgress = progressRef.current;
        setRenderState("ready");
        requestDraw();
      } catch {
        removeListeners?.();
        disposeRenderer?.();
        wakeRef.current = () => {};
        if (!cancelled) setRenderState("webgl-unavailable");
      }
    }

    void initializeScene();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      removeListeners?.();
      disposeRenderer?.();
      wakeRef.current = () => {};
    };
  }, [reducedMotion, setRenderState]);

  return (
    <>
      <main
        ref={mainRef}
        inert={selectedIndex !== null}
        className={`immersive-timeline ${isFallback ? "immersive-timeline--fallback" : ""}`}
        style={{ height: isFallback ? "100svh" : `calc(100dvh + ${JOURNEY_DISTANCE}px)` }}
        aria-label={isZh ? "PolarCraft 沉浸式时间线" : "PolarCraft immersive timeline"}
        data-render-state={renderState}
      >
        <div className="immersive-timeline__stage">
          <canvas ref={canvasRef} className="immersive-timeline__canvas" aria-hidden="true" />
        </div>

        <div className="immersive-timeline__hero" ref={heroRef}>
          <PolariScopeLogo size={120} theme="light" animated={false} rotating={false} className="hero-logo" />
          <h1 className="hero-heading">
            {isZh ? "穿越偏振光的历史" : "A flight through polarized light"}
          </h1>
          <p className="hero-subtitle">
            {isZh ? "从冰岛石的双影，飞向今天" : "From a doubled image in calcite to today"}
          </p>
        </div>

        <Link
          className="immersive-timeline__back"
          to="/"
          aria-label={isZh ? "返回首页" : "Back to home"}
          title={isZh ? "返回首页" : "Back to home"}
        >
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        </Link>

        {/* Timeline markers are the only in-scene event surface. */}
        {renderState === "ready" && (
          <div
            className="immersive-timeline__markers"
            aria-label={isZh ? "历史事件标记" : "Milestone markers"}
          >
            {MARKERS.map(({ event }, index) => (
              <button
                key={`marker-${event.year}-${event.track}-${event.titleEn}`}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                ref={(element) => {
                  markerRefs.current[index] = element;
                }}
                className={`marker ${event.track === "polarization" ? "polarization" : "optics"}`}
                onClick={() => {
                  openerRef.current = markerRefs.current[index];
                  setSelectedIndex(index);
                }}
                aria-label={`${event.year} ${isZh ? event.titleZh : event.titleEn}`}
              >
                <span className="marker-content">
                  <span className="marker-meta">
                    <span className="marker-track">
                      {event.track === "polarization"
                        ? isZh ? "偏振" : "Polarization"
                        : isZh ? "光学" : "Optics"}
                    </span>
                    <span className="marker-year">{event.year}</span>
                  </span>
                  <span className="marker-label">{isZh ? event.titleZh : event.titleEn}</span>
                  {(event.scientistZh || event.scientistEn) && (
                    <span className="marker-author">
                      {isZh ? event.scientistZh : event.scientistEn}
                    </span>
                  )}
                  <span className="marker-hint" aria-hidden="true">
                    {isZh ? "阅读故事" : "Read story"}
                    <ChevronRight size={14} strokeWidth={2} />
                  </span>
                </span>
                <span className="marker-pin" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        {!isFallback && renderState === "ready" && (
          <div
            ref={scrollCueRef}
            className="scroll-cue"
            onClick={() => navigateToEvent(0)}
            onKeyDown={(event) => {
              if (event.key === "Enter") navigateToEvent(0);
            }}
            role="button"
            tabIndex={0}
            aria-label={isZh ? "向下滚动开始飞行" : "Scroll to begin the flight"}
          >
            <span className="scroll-cue__caret" aria-hidden="true" />
            <span className="scroll-cue__label">SCROLL</span>
          </div>
        )}

        {renderState === "ready" && (
          <nav
            ref={navRef}
            className="immersive-timeline__journey"
            aria-label={isZh ? "时间线导航" : "Timeline navigation"}
          >
            <div className="immersive-timeline__journey-row">
              <button
                type="button"
                onClick={() => navigateToProgress(0)}
                disabled={activeIndex < 0}
                aria-label={isZh ? "回到起点" : "Back to start"}
                title={isZh ? "回到起点" : "Back to start"}
              >
                <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => navigateToEvent(activeIndex - 1)}
                disabled={activeIndex <= 0}
                aria-label={isZh ? "上一个事件" : "Previous event"}
                title={isZh ? "上一个事件" : "Previous event"}
              >
                <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>

              <div
                className={`immersive-timeline__position ${
                  activeIndex >= 0 ? MARKERS[activeIndex].event.track : ""
                }`}
              >
                <span className="immersive-timeline__position-year">
                  {activeIndex < 0
                    ? `${MARKERS[0].event.year}–${MARKERS.at(-1)?.event.year}`
                    : MARKERS[activeIndex].event.year}
                </span>
                <strong>
                  {activeIndex < 0
                    ? isZh ? "偏振光编年史" : "Polarization chronicle"
                    : isZh ? MARKERS[activeIndex].event.titleZh : MARKERS[activeIndex].event.titleEn}
                </strong>
                <span className="immersive-timeline__count">{`${Math.max(0, activeIndex + 1)}/${MARKERS.length}`}</span>
              </div>

              <button
                type="button"
                onClick={() => navigateToEvent(activeIndex + 1)}
                disabled={activeIndex === MARKERS.length - 1}
                aria-label={isZh ? "下一个事件" : "Next event"}
                title={isZh ? "下一个事件" : "Next event"}
              >
                <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <input
              ref={rangeRef}
              className="immersive-timeline__scrubber"
              type="range"
              min="0"
              max="1000"
              defaultValue="0"
              aria-label={isZh ? "时间线进度" : "Timeline progress"}
              aria-valuetext={
                activeIndex < 0
                  ? isZh
                    ? "起点"
                    : "Start"
                  : `${MARKERS[activeIndex].event.year}, ${
                      isZh ? MARKERS[activeIndex].event.titleZh : MARKERS[activeIndex].event.titleEn
                    }`
              }
              onChange={(event) => navigateToProgress(Number(event.target.value) / 1000)}
            />
          </nav>
        )}

        {isFallback && (
          <section className="immersive-timeline__fallback" role="status">
            <p>
              {renderState === "reduced-motion"
                ? isZh
                  ? "已根据你的动态效果偏好关闭飞行场景。"
                  : "The flight is paused to respect your motion preference."
                : isZh
                  ? "此设备无法启动 WebGL 飞行场景。"
                  : "This device cannot start the WebGL flight."}
            </p>
            <Link to="/chronicles/explore">
              {isZh ? "浏览历史事件" : "Browse historical events"}
            </Link>
          </section>
        )}
      </main>

      {selectedIndex !== null && (
        <Suspense fallback={null}>
          <StoryModal
            event={MARKERS[selectedIndex].event}
            onClose={() => setSelectedIndex(null)}
            onPrev={() => {
              if (selectedIndex > 0) {
                const nextIdx = selectedIndex - 1;
                setSelectedIndex(nextIdx);
                navigateToEvent(nextIdx);
              }
            }}
            onNext={() => {
              if (selectedIndex < MARKERS.length - 1) {
                const nextIdx = selectedIndex + 1;
                setSelectedIndex(nextIdx);
                navigateToEvent(nextIdx);
              }
            }}
            hasPrev={selectedIndex > 0}
            hasNext={selectedIndex < MARKERS.length - 1}
          />
        </Suspense>
      )}
    </>
  );
}
