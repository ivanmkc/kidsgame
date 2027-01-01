import React, { useRef, useEffect } from "react";
import { t } from "../../i18n";
import type { Lang } from "../../lang";
import { playNote, primeMusic } from "../../music";
import { songById, harmonyOffsets, octaveOffset } from "./logic";
import { drawJourney, type Wonder } from "./skyArt";

const melody = songById("twinkle")!.notes;

export function SkySong({
  lang,
  back,
  rich,
}: {
  lang: Lang;
  back: () => void;
  rich: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef({
    beat: 0,
    distance: 0,
    last: -10000,
    x: 0.5,
    y: 0.5,
    streak: 0,
    wonders: [] as Wonder[],
    fingers: new Set<number>(),
    played: new Set<number>(),
    root: 0,
  });
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let frame = 0,
      previous = performance.now();
    const paint = (now: number) => {
      const w = world.current;
      const dt = Math.min(80, now - previous);
      previous = now;
      w.distance += (w.beat - w.distance) * (1 - Math.exp(-dt / 155));
      const width = el.clientWidth,
        height = el.clientHeight;
      if (width && height) {
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        if (
          el.width !== Math.round(width * ratio) ||
          el.height !== Math.round(height * ratio)
        ) {
          el.width = Math.round(width * ratio);
          el.height = Math.round(height * ratio);
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawJourney(ctx, width, height, now, w, melody.length);
      }
      frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, []);
  function tap(x: number, y: number, fingers: number) {
    const w = world.current,
      now = performance.now();
    const chord = fingers > 1 && now - w.last < 65;
    primeMusic();
    if (!chord) {
      w.root = melody[w.beat % melody.length].m + octaveOffset(y);
      w.played.clear();
      w.streak =
        Math.hypot(x - w.x, y - w.y) < 0.14 && now - w.last < 2200
          ? w.streak + 1
          : 1;
      w.last = now;
      w.beat++;
      w.x = x;
      w.y = y;
    }
    const offsets = harmonyOffsets(fingers, w.root, rich);
    for (const offset of offsets)
      if (!w.played.has(offset)) {
        playNote(
          w.root + offset,
          offsets.length > 1 ? 0.7 : 1,
          y < 0.33 ? "glass" : y > 0.66 ? "pluck" : "bell",
        );
        w.played.add(offset);
      }
    const high =
      Math.sin((Math.PI * (w.beat % melody.length)) / melody.length) ** 2;
    const kind =
      w.streak % 3 === 0
        ? "school"
        : high > 0.7
          ? y < 0.5
            ? "comet"
            : "planet"
          : y > 0.69 && high < 0.34
            ? "flower"
            : y < 0.33
              ? "sun"
              : "bird";
    if (kind === "school")
      w.wonders = w.wonders.filter((a) => a.kind !== "school");
    w.wonders.push({ x, y, born: now, at: w.distance, kind, seed: w.beat });
    if (w.wonders.length > 7) w.wonders.shift();
  }
  const release = (e: React.PointerEvent) =>
    world.current.fingers.delete(e.pointerId);
  return (
    <div
      style={{
        position: "relative",
        flex: 1,
        overflow: "hidden",
        background: "#75d6ef",
      }}
    >
      <canvas
        ref={canvas}
        aria-label={t(lang, "musicbox.stage")}
        role="button"
        tabIndex={0}
        aria-description={t(lang, "musicbox.play")}
        data-testid="musicbox-stage"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          touchAction: "none",
          cursor: "pointer",
          outlineOffset: -5,
        }}
        onClick={(e) => {
          if (e.detail === 0) tap(0.67, 0.49, 1);
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          const fingers = world.current.fingers;
          fingers.add(e.pointerId);
          tap(
            (e.clientX - r.left) / (r.width || 800),
            (e.clientY - r.top) / (r.height || 600),
            fingers.size,
          );
        }}
        onLostPointerCapture={release}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!e.repeat) tap(0.67, 0.49, 1);
          } else if (e.key === "Escape") back();
        }}
      />
      <button
        aria-label={t(lang, "a11y.backPicker")}
        onClick={back}
        style={{
          position: "absolute",
          left: 14,
          top: 14,
          width: 48,
          height: 48,
          borderRadius: 24,
          border: "2px solid #ffffffac",
          background: "#ffffffbd",
          color: "#284361",
          cursor: "pointer",
          display: "grid",
          placeItems: "center",
        }}
      >
        <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
          <path
            d="M14 5L6 13L14 21M6 13H22"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
