import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

import { cn } from "@/utils/classNames";

export type PolarizationViewMode = "lens" | "crossed" | "natural";

export interface PolarizationTheaterHeroProps {
  title: string;
  onStartExperiments: () => void;
  onOpenSimulations: () => void;
}

const VIEW_MODES: Array<{
  id: PolarizationViewMode;
  label: string;
  telemetry: string;
}> = [
  { id: "lens", label: "检偏镜透视", telemetry: "θ = 90°" },
  { id: "crossed", label: "正交偏振", telemetry: "90° CROSSED" },
  { id: "natural", label: "自然光", telemetry: "UNPOLARIZED" },
];

const TEX_W = 360;
const TEX_H = 220;

function michelLevyRGB(retardationNm: number): [number, number, number] {
  const wavelengths = [650, 532, 460];
  return wavelengths.map((wl) => {
    const phase = (Math.PI * retardationNm) / wl;
    const t = Math.pow(Math.sin(phase), 2);
    return Math.round(Math.max(0, Math.min(1, t)) * 255);
  }) as [number, number, number];
}

function createStressTextures(): {
  polarCanvas: HTMLCanvasElement;
  naturalCanvas: HTMLCanvasElement;
} | null {
  const polarCanvas = document.createElement("canvas");
  polarCanvas.width = TEX_W;
  polarCanvas.height = TEX_H;
  const pCtx = polarCanvas.getContext("2d");

  const naturalCanvas = document.createElement("canvas");
  naturalCanvas.width = TEX_W;
  naturalCanvas.height = TEX_H;
  const nCtx = naturalCanvas.getContext("2d");

  if (!pCtx || !nCtx) {
    return null;
  }

  const pImg = pCtx.createImageData(TEX_W, TEX_H);
  const nImg = nCtx.createImageData(TEX_W, TEX_H);
  const pData = pImg.data;
  const nData = nImg.data;

  for (let y = 0; y < TEX_H; y += 1) {
    for (let x = 0; x < TEX_W; x += 1) {
      const nx = (x / TEX_W) * 2 - 1;
      const ny = (y / TEX_H) * 2 - 1;

      const r1 = Math.hypot(nx - 0.34, ny + 0.12);
      const r2 = Math.hypot(nx + 0.18, ny - 0.25);
      const r3 = Math.hypot(nx - 0.62, ny - 0.36);

      const tape1 = Math.abs(nx * 0.72 + ny * 0.68 - 0.18) < 0.26 ? 320 : 0;
      const tape2 = Math.abs(nx * 0.55 - ny * 0.83 - 0.14) < 0.22 ? 410 : 0;
      const stress =
        260 * Math.exp(-r1 * 2.1) * (1.2 + Math.sin(r1 * 11)) +
        220 * Math.exp(-r2 * 2.3) * (1.1 + Math.cos(r2 * 9)) +
        190 * Math.exp(-r3 * 2.5) * (1.0 + Math.sin(r3 * 12));

      const isoclinic = Math.pow(Math.sin(Math.atan2(ny + 0.1, nx - 0.34) * 2), 2);
      const retardation = (stress + tape1 + tape2) * (0.55 + 0.55 * isoclinic) + 90;
      const [r, g, b] = michelLevyRGB(retardation);

      const idx = (y * TEX_W + x) * 4;
      const vig = Math.max(0.28, 1 - 0.36 * (nx * nx * 0.6 + ny * ny * 0.8));
      pData[idx] = Math.round(r * 0.88 * vig + 10);
      pData[idx + 1] = Math.round(g * 0.88 * vig + 16);
      pData[idx + 2] = Math.round(b * 0.86 * vig + 18);
      pData[idx + 3] = 255;

      const lum =
        18 +
        (tape1 > 0 ? 11 : 0) +
        (tape2 > 0 ? 10 : 0) +
        Math.round(Math.exp(-r1 * 2.8) * 18);
      nData[idx] = Math.round(lum * 0.92);
      nData[idx + 1] = Math.round(lum * 1.08);
      nData[idx + 2] = Math.round(lum * 1.12);
      nData[idx + 3] = 255;
    }
  }

  pCtx.putImageData(pImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  return { polarCanvas, naturalCanvas };
}

export function PolarizationTheaterHero({
  title,
  onStartExperiments,
  onOpenSimulations,
}: PolarizationTheaterHeroProps) {
  const [viewMode, setViewMode] = useState<PolarizationViewMode>("lens");
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewModeRef = useRef<PolarizationViewMode>(viewMode);
  const pointerRef = useRef({
    active: false,
    x: 0.69,
    y: 0.48,
    targetX: 0.69,
    targetY: 0.48,
  });

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const textures = createStressTextures();
    if (!textures) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = section.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      const rect = section.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) return;

      const ptr = pointerRef.current;
      if (!ptr.active && !reducedMotion) {
        time += 0.008;
        const isNarrow = w < 640;
        ptr.targetX = (isNarrow ? 0.68 : 0.69) + Math.cos(time * 0.9) * 0.05;
        ptr.targetY = (isNarrow ? 0.56 : 0.48) + Math.sin(time * 1.1) * 0.05;
      }

      if (reducedMotion) {
        ptr.x = ptr.targetX;
        ptr.y = ptr.targetY;
      } else {
        ptr.x += (ptr.targetX - ptr.x) * 0.1;
        ptr.y += (ptr.targetY - ptr.y) * 0.1;
      }

      ctx.clearRect(0, 0, w, h);

      const mode = viewModeRef.current;
      if (mode === "crossed") {
        ctx.drawImage(textures.polarCanvas, 0, 0, w, h);
      } else {
        ctx.drawImage(textures.naturalCanvas, 0, 0, w, h);
      }

      // Delicate optical bench crosshairs
      ctx.strokeStyle = "rgba(255, 250, 240, 0.06)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.moveTo(w * 0.68, 0);
      ctx.lineTo(w * 0.68, h);
      ctx.stroke();

      if (mode === "lens") {
        const cx = ptr.x * w;
        const cy = ptr.y * h;
        const radius = Math.min(w, h) * (w < 640 ? 0.24 : 0.3);

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(textures.polarCanvas, 0, 0, w, h);

        ctx.strokeStyle = "rgba(255, 250, 240, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - radius, cy);
        ctx.lineTo(cx + radius, cy);
        ctx.moveTo(cx, cy - radius);
        ctx.lineTo(cx, cy + radius);
        ctx.stroke();
        ctx.restore();

        // Graduated 90° analyzer bezel
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = "rgba(255, 250, 240, 0.82)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 250, 240, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
        ctx.stroke();

        for (let d = 0; d < 360; d += 15) {
          const a = (d * Math.PI) / 180;
          const len = d % 45 === 0 ? 8 : 4;
          ctx.strokeStyle = d % 90 === 0 ? "#e9c46a" : "rgba(255, 250, 240, 0.42)";
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
          ctx.lineTo(Math.cos(a) * (radius + len), Math.sin(a) * (radius + len));
          ctx.stroke();
        }

        ctx.fillStyle = "#e9c46a";
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("90° ANALYZER", 0, -radius - 16);
        ctx.restore();
      }
    };

    const tick = () => {
      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    resize();
    if (reducedMotion) {
      drawFrame();
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    const handleResize = () => {
      resize();
      if (reducedMotion) drawFrame();
    };

    window.addEventListener("resize", handleResize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(handleResize);
      ro.observe(section);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      ro?.disconnect();
    };
  }, [viewMode]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.targetX = Math.max(
      0.14,
      Math.min(0.88, (e.clientX - rect.left) / rect.width),
    );
    pointerRef.current.targetY = Math.max(
      0.18,
      Math.min(0.82, (e.clientY - rect.top) / rect.height),
    );
    pointerRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  const activeMeta = VIEW_MODES.find((m) => m.id === viewMode) ?? VIEW_MODES[0];

  return (
    <section
      ref={sectionRef}
      data-testid="home-visitor-hero"
      aria-label={title}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex min-h-[420px] w-full select-none flex-col justify-between overflow-hidden rounded-[1.5rem] border border-[#252420] bg-[#090d0e] sm:min-h-[480px] lg:min-h-[520px] dark:border-[rgba(118,159,152,0.24)]"
      style={{ cursor: viewMode === "lens" ? "crosshair" : "default" }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Directional dark scrim ensuring >10:1 foreground contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(14deg, rgba(8,12,13,0.88) 0%, rgba(8,12,13,0.48) 38%, rgba(8,12,13,0.06) 72%), linear-gradient(180deg, rgba(8,12,13,0.42) 0%, rgba(8,12,13,0) 24%)",
        }}
      />

      {/* Top Bar: Quiet attribution + Huey-style precision optical switcher */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-6">
        <span className="text-xs font-medium tracking-wide text-[#fffaf0]/75 sm:text-sm">
          深圳零一学院
        </span>

        <div
          role="group"
          aria-label="偏振观察视角"
          className="inline-flex items-center gap-1 rounded-full border border-[#fffaf0]/20 bg-[#0d1b1d]/75 p-1 backdrop-blur-md"
        >
          {VIEW_MODES.map((mode) => {
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  e.stopPropagation();
                  setViewMode(mode.id);
                }}
                className={cn(
                  "min-h-[36px] whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors duration-150 sm:text-sm",
                  active
                    ? "bg-[#fffaf0] font-semibold text-[#0a0a0a]"
                    : "text-[#fffaf0]/78 hover:text-[#fffaf0]",
                )}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Bar: Minimal gallery-grade headline, actions, and quiet telemetry */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-6 px-5 pb-6 pt-12 sm:px-8 sm:pb-9 lg:px-10 lg:pb-10">
        <div className="max-w-xl">
          <h1
            className="text-[clamp(2.25rem,5vw,3.85rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#fffaf0]"
            style={{ fontFamily: "var(--font-ui-display)" }}
          >
            {title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartExperiments}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#fffaf0] bg-[#fffaf0] px-5 text-sm font-semibold text-[#0a0a0a] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#f5f0e0] sm:text-base"
            >
              开启实验之旅
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenSimulations}
              className="inline-flex min-h-[46px] items-center justify-center whitespace-nowrap rounded-xl border border-[#fffaf0]/35 bg-[#111110]/40 px-5 text-sm font-medium text-[#fffaf0] transition-colors duration-150 hover:border-[#fffaf0]/65 hover:bg-[#fffaf0]/15 sm:text-base"
            >
              体验交互模拟
            </button>
          </div>
        </div>

        <span
          data-testid="home-hero-telemetry"
          className="font-mono text-xs font-medium tracking-wider tabular-nums text-[#e9c46a] sm:text-sm"
        >
          {activeMeta.telemetry}
        </span>
      </div>
    </section>
  );
}
