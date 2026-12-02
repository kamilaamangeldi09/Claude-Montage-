import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Cursor } from "../components/Cursor";
import { capcutMarkSvg, svgDataUri } from "../components/Logos";
import { clamp, easeIn, easeInOut, easeOut, lerp, rand, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";

const H = CUES.hook;
const ICON = 380;
const ICON_R = 88;
const CX = 540;
const CY = 800;
const LAYERS = 18;
const DEPTH = 2.3;

const mix = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

const FACE = svgDataUri(capcutMarkSvg(C.graphite, C.milk, ICON_R));

/* ---------------------------------------------------------------- shards */
type Shard = { cx: number; cy: number; poly: string; vx: number; vy: number; vz: number; rx: number; ry: number; rz: number; delay: number };
const GRID = 8;
const SHARDS: Shard[] = (() => {
  const out: Shard[] = [];
  const cell = ICON / GRID;
  let k = 0;
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      const flip = (gx + gy) % 2 === 0;
      const tris = flip
        ? ["0% 0%, 100% 0%, 0% 100%", "100% 0%, 100% 100%, 0% 100%"]
        : ["0% 0%, 100% 0%, 100% 100%", "0% 0%, 100% 100%, 0% 100%"];
      tris.forEach((poly, ti) => {
        k++;
        const cx = gx * cell + cell / 2 - ICON / 2;
        const cy = gy * cell + cell / 2 - ICON / 2;
        const dist = Math.hypot(cx, cy) + 1;
        const spread = 520 + rand(k) * 620;
        out.push({
          cx,
          cy,
          poly,
          vx: (cx / dist) * spread + (rand(k + 11) - 0.5) * 260 + (ti ? 30 : -30),
          vy: (cy / dist) * spread + (rand(k + 23) - 0.5) * 260 - 120,
          vz: 250 + rand(k + 37) * 1100,
          rx: (rand(k + 41) - 0.5) * 720,
          ry: (rand(k + 53) - 0.5) * 720,
          rz: (rand(k + 67) - 0.5) * 360,
          delay: (dist / (ICON * 0.7)) * 2.2,
        });
      });
    }
  }
  return out;
})();

/* ------------------------------------------------------------ 3D icon */
const Icon3D: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const shattered = frame >= H.shatter;
  const appear = sp(frame, fps, H.logoIn - 5, { damping: 13, stiffness: 120 });
  // fly in from far away, then keep pushing toward the camera
  const z =
    interpolate(frame, [0, 12], [-1100, 0], { ...clamp, easing: easeOut }) +
    interpolate(frame, [12, H.shatter], [0, 300], { ...clamp, easing: easeInOut });
  const rotY = interpolate(frame, [0, 18, H.shatter], [-48, -18, 16], { ...clamp, easing: easeInOut });
  const rotX = interpolate(frame, [0, 18, H.shatter], [26, 12, 10], { ...clamp, easing: easeInOut });
  const rotZ = interpolate(frame, [0, H.shatter], [-6, 2], clamp);
  const zVel = Math.abs(
    interpolate(frame + 0.5, [0, 12], [-1100, 0], { ...clamp, easing: easeOut }) -
      interpolate(Math.max(0, frame - 0.5), [0, 12], [-1100, 0], { ...clamp, easing: easeOut }),
  );
  const blur = Math.min(10, zVel * 0.02);
  // anticipation squash right before the hit
  const pre = interpolate(frame, [H.click, H.shatter], [1, 0.94], clamp);

  return (
    <div
      style={{
        position: "absolute",
        left: CX - ICON / 2,
        top: CY - ICON / 2,
        width: ICON,
        height: ICON,
        transformStyle: "preserve-3d",
        transform: `translateZ(${z}px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${appear * pre})`,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
      }}
    >
      {!shattered &&
        new Array(LAYERS).fill(0).map((_, i) => {
          const isFront = i === LAYERS - 1;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: ICON_R,
                transform: `translateZ(${(i - LAYERS + 1) * DEPTH}px)`,
                background: isFront ? undefined : mix(C.silver, C.graphite, 0.55 - (i / LAYERS) * 0.35),
                backgroundImage: isFront ? FACE : undefined,
                backgroundSize: "100% 100%",
                backfaceVisibility: "hidden",
              }}
            />
          );
        })}
      {shattered &&
        SHARDS.map((s, i) => {
          const t = Math.max(0, frame - H.shatter - s.delay);
          const p = 1 - Math.exp(-t / 7.5);
          const g = t * t * 0.55; // a touch of gravity
          const op = interpolate(t, [10, 30], [1, 0], clamp);
          const cell = ICON / GRID;
          const b = Math.min(6, (1 - p) * 6 * Math.min(1, t));
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: s.cx + ICON / 2 - cell / 2,
                top: s.cy + ICON / 2 - cell / 2,
                width: cell,
                height: cell,
                clipPath: `polygon(${s.poly})`,
                backgroundImage: FACE,
                backgroundSize: `${ICON}px ${ICON}px`,
                backgroundPosition: `${-(s.cx + ICON / 2 - cell / 2)}px ${-(s.cy + ICON / 2 - cell / 2)}px`,
                transform: `translate3d(${s.vx * p}px, ${s.vy * p + g}px, ${s.vz * p}px) rotateX(${s.rx * p}deg) rotateY(${s.ry * p}deg) rotateZ(${s.rz * p}deg)`,
                opacity: op,
                filter: b > 0.4 ? `blur(${b}px)` : undefined,
              }}
            />
          );
        })}
    </div>
  );
};

/* ------------------------------------------------------- delete button */
const DeleteKey: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const s = sp(frame, fps, H.buttonIn, { damping: 12, stiffness: 180 });
  const press = interpolate(frame, [H.click, H.click + 2, H.shatter], [0, 1, 1], clamp);
  const gone = interpolate(frame, [H.shatter, H.shatter + 7], [0, 1], { ...clamp, easing: easeIn });
  if (gone >= 1) return null;
  const W = 330;
  const Hh = 112;
  const depth = 14 * (1 - press * 0.7);
  return (
    <div
      style={{
        position: "absolute",
        left: CX - W / 2,
        top: 1210,
        width: W,
        height: Hh + 14,
        scale: String(s * (1 - gone * 0.6)),
        translate: `0px ${(1 - s) * 60}px`,
        opacity: 1 - gone,
        filter: gone > 0 ? `blur(${gone * 8}px)` : undefined,
      }}
    >
      {/* key body (depth) */}
      <div style={{ position: "absolute", left: 0, top: 14, width: W, height: Hh, borderRadius: Hh / 2, background: "#A3112A" }} />
      {/* key cap */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 14 - depth,
          width: W,
          height: Hh,
          borderRadius: Hh / 2,
          background: C.red,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          color: C.milk,
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 42,
          letterSpacing: "0.02em",
        }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={C.milk} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 7h16M9 7V4.8c0-.4.4-.8.8-.8h4.4c.4 0 .8.4.8.8V7M6.5 7l.9 12.2c.1.9.8 1.8 1.8 1.8h5.6c1 0 1.7-.9 1.8-1.8L17.5 7M10 11v6M14 11v6" />
        </svg>
        Delete
      </div>
    </div>
  );
};

/* ------------------------------------------------------------ headline */
const Headline: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const blockRef = useRef<HTMLDivElement>(null);
  const oRef = useRef<HTMLSpanElement>(null);
  const [origin, setOrigin] = useState<string>("50% 50%");
  useLayoutEffect(() => {
    const b = blockRef.current;
    const o = oRef.current;
    if (!b || !o) return;
    let x = o.offsetWidth / 2;
    let y = o.offsetHeight * 0.56;
    let el: HTMLElement | null = o;
    while (el && el !== b) {
      x += el.offsetLeft;
      y += el.offsetTop;
      el = el.offsetParent as HTMLElement | null;
    }
    const str = `${x}px ${y}px`;
    if (str !== origin) setOrigin(str);
  });

  const l1 = sp(frame, fps, H.line1, { damping: 18, stiffness: 170 });
  const l3 = sp(frame, fps, H.line3, { damping: 18, stiffness: 170 });
  const tracking3 = interpolate(frame, [H.line3, H.line3 + 14], [0.22, -0.01], { ...clamp, easing: easeOut });
  const zoom = interpolate(frame, [H.portal, 90], [1, 3.2], { ...clamp, easing: easeIn });
  const zBlur = interpolate(frame, [H.portal + 3, 90], [0, 7], clamp);
  const drift = interpolate(frame, [H.line1, H.portal], [0.97, 1.02], clamp);
  const portal = interpolate(frame, [H.portal, 90], [0, 1], { ...clamp, easing: Easingexp });
  const word = "ӨШІРЕТІН";

  if (frame < H.line1 - 1) return null;

  const lineStyle: React.CSSProperties = {
    fontFamily: FONT,
    fontWeight: 800,
    fontSize: 84,
    lineHeight: 1.12,
    letterSpacing: "-0.01em",
    textAlign: "center",
    whiteSpace: "nowrap",
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        ref={blockRef}
        style={{
          position: "relative",
          translate: "0px -30px",
          transformOrigin: origin,
          scale: String(zoom * drift),
          filter: zBlur > 0.3 ? `blur(${zBlur}px)` : undefined,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div style={{ overflow: "hidden", padding: "0 10px" }}>
          <div style={{ ...lineStyle, color: C.milk, translate: `0px ${(1 - l1) * 110}%` }}>CAPCUT-ТЫ</div>
        </div>
        <div style={{ ...lineStyle, color: C.red, display: "flex" }}>
          {word.split("").map((ch, i) => {
            const d = H.line2 + i * 1.4;
            const s = sp(frame, fps, d, { damping: 15, stiffness: 220 });
            const b = interpolate(frame, [d, d + 6], [10, 0], clamp);
            const inner = (
              <span
                style={{
                  display: "inline-block",
                  scale: String(interpolate(s, [0, 1], [1.9, 1])),
                  opacity: interpolate(frame, [d, d + 3], [0, 1], clamp),
                  filter: b > 0.3 ? `blur(${b}px)` : undefined,
                }}
              >
                {ch}
              </span>
            );
            if (i === 0) {
              return (
                <span key={i} ref={oRef} style={{ position: "relative", display: "inline-block" }}>
                  {inner}
                  <span
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "56%",
                      width: 28,
                      height: 28,
                      marginLeft: -14,
                      marginTop: -14,
                      borderRadius: "50%",
                      background: C.milk,
                      scale: String(portal * 110),
                      opacity: portal > 0 ? 1 : 0,
                    }}
                  />
                </span>
              );
            }
            return <React.Fragment key={i}>{inner}</React.Fragment>;
          })}
        </div>
        <div style={{ overflow: "hidden", padding: "0 10px" }}>
          <div style={{ ...lineStyle, color: C.milk, letterSpacing: `${tracking3}em`, translate: `0px ${-(1 - l3) * 110}%` }}>
            УАҚЫТ КЕЛДІ!
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Easingexp = (t: number) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10));

/* -------------------------------------------------------------- scene */
export const S1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // cursor path
  const p = interpolate(frame, [H.cursorIn, H.click - 2], [0, 1], { ...clamp, easing: easeInOut });
  const cx = interpolate(p, [0, 1], [960, 600]) - Math.sin(p * Math.PI) * 40;
  const cy = interpolate(p, [0, 1], [1760, 1290]) + Math.sin(p * Math.PI) * 30;
  const cScale = interpolate(frame, [H.click - 1, H.click + 1, H.click + 5], [1, 0.82, 1], clamp);
  const cOp = interpolate(frame, [H.cursorIn, H.cursorIn + 4, H.shatter + 4, H.shatter + 10], [0, 1, 1, 0], clamp);

  // shockwave ring at the shatter
  const ring = interpolate(frame, [H.shatter, H.shatter + 18], [0, 1], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill style={{ background: C.graphite, overflow: "hidden" }}>
      {/* faint orbit guide behind the icon — gives depth without clutter */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <circle
          cx={CX}
          cy={CY}
          r={interpolate(frame, [0, 30], [240, 330], { ...clamp, easing: easeOut })}
          fill="none"
          stroke={C.silver}
          strokeOpacity={interpolate(frame, [0, 8, H.shatter, H.shatter + 6], [0, 0.14, 0.14, 0], clamp)}
          strokeWidth={1.5}
        />
        {ring > 0 && ring < 1 && (
          <circle cx={CX} cy={CY} r={200 + ring * 520} fill="none" stroke={C.silver} strokeOpacity={(1 - ring) * 0.45} strokeWidth={2} />
        )}
      </svg>

      <AbsoluteFill style={{ perspective: 1200, perspectiveOrigin: `${CX}px ${CY}px` }}>
        <Icon3D frame={frame} fps={fps} />
      </AbsoluteFill>

      <DeleteKey frame={frame} fps={fps} />
      <Headline frame={frame} fps={fps} />
      <Cursor x={cx} y={cy} scale={cScale * 1.05} opacity={cOp} variant="light" />
    </AbsoluteFill>
  );
};

// keep lerp import used for future tweaks
void lerp;
