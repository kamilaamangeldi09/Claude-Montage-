import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeIn, easeInOut, easeOut, ramp, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";
import { CAM_Z, ClaudeSpark3D, FOV, px2u, StudioEnv } from "../three/Studio";

const S = CUES.scenes.claude[0];
const K = CUES.claude;
const LX = 540;
const LY = 740;

type CardDef = { x: number; y: number; w: number; h: number; z: number; ax: number; ay: number };
const CARDS: CardDef[] = [
  { x: 110, y: 330, w: 300, h: 190, z: 90, ax: 410, ay: 470 },
  { x: 700, y: 520, w: 270, h: 140, z: 150, ax: 700, ay: 590 },
  { x: 100, y: 930, w: 390, h: 160, z: 60, ax: 400, ay: 930 },
  { x: 640, y: 960, w: 320, h: 124, z: 120, ax: 700, ay: 960 },
];

const cardBase: React.CSSProperties = {
  position: "absolute",
  borderRadius: 30,
  background: "#FFFFFF",
  border: `2px solid ${C.silver}`,
  boxShadow: "0 24px 60px rgba(20,20,20,0.07)",
  overflow: "hidden",
};

/* ---------------------------------------------------------- card bodies */
const ClipCard: React.FC<{ g: number }> = ({ g }) => {
  const prog = interpolate(g, [K.cards[0], K.cards[0] + 90], [0.15, 0.85], clamp);
  return (
    <div style={{ position: "absolute", inset: 18, display: "flex", gap: 16 }}>
      <div style={{ width: 92, height: 150, borderRadius: 16, background: C.graphite, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 20, top: 44, width: 52, height: 52, borderRadius: "50%", background: C.red }} />
        <div style={{ position: "absolute", left: 14, right: 14, bottom: 14, height: 5, borderRadius: 3, background: "#3a3a3a" }}>
          <div style={{ width: `${prog * 100}%`, height: "100%", borderRadius: 3, background: C.milk }} />
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, paddingTop: 10 }}>
        <svg width="34" height="34" viewBox="0 0 24 24">
          <path d="M8 5.5v13l10.5-6.5z" fill={C.graphite} />
        </svg>
        {[1, 0.7, 0.85].map((w, i) => (
          <div key={i} style={{ height: 12, width: `${w * 100}%`, borderRadius: 6, background: C.silver }} />
        ))}
      </div>
    </div>
  );
};

const WaveCard: React.FC<{ g: number }> = ({ g }) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
    {new Array(16).fill(0).map((_, i) => {
      const h = 18 + Math.abs(Math.sin(g * 0.32 + i * 0.75) * Math.cos(g * 0.11 + i * 0.3)) * 70;
      return <div key={i} style={{ width: 8, height: h, borderRadius: 4, background: C.blue }} />;
    })}
  </div>
);

const TimelineCard: React.FC<{ g: number }> = ({ g }) => {
  const ph = interpolate(g, [K.cards[2], K.zoomOut], [30, 330], clamp);
  const rows = [
    [{ x: 24, w: 90, c: C.red }, { x: 120, w: 120, c: C.red }, { x: 246, w: 70, c: C.red }],
    [{ x: 24, w: 150, c: C.blue }, { x: 180, w: 160, c: C.blue }],
    [{ x: 24, w: 330, c: "#3A3A3A" }],
  ];
  return (
    <div style={{ position: "absolute", inset: 0, background: C.graphite }}>
      {rows.map((r, ri) =>
        r.map((b, bi) => (
          <div
            key={`${ri}-${bi}`}
            style={{ position: "absolute", left: b.x, top: 26 + ri * 38, width: b.w, height: 26, borderRadius: 8, background: b.c }}
          />
        )),
      )}
      <div style={{ position: "absolute", left: ph, top: 14, width: 3, height: 130, background: C.milk, borderRadius: 2 }} />
    </div>
  );
};

const CutCard: React.FC<{ g: number }> = ({ g }) => {
  const p = interpolate(g, [K.cards[3] + 4, K.cards[3] + 70], [0, 1], { ...clamp, easing: easeInOut });
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", padding: "0 26px", gap: 20 }}>
      <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke={C.graphite} strokeWidth="2" strokeLinecap="round">
        <circle cx="6" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <path d="M8.1 8.1 20 20M8.1 15.9 20 4" />
      </svg>
      <div style={{ flex: 1, height: 14, borderRadius: 7, background: C.silver, overflow: "hidden" }}>
        <div style={{ width: `${p * 100}%`, height: "100%", background: C.red, borderRadius: 7 }} />
      </div>
    </div>
  );
};

const BODIES = [ClipCard, WaveCard, TimelineCard, CutCard];

/* ----------------------------------------------------------- headline */
const Word: React.FC<{ g: number; at: number; children: string }> = ({ g, at, children }) => {
  const { fps } = useVideoConfig();
  const s = sp(g, fps, at, { damping: 17, stiffness: 170 });
  return (
    <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", padding: "0 0.12em" }}>
      <span style={{ display: "inline-block", translate: `0px ${(1 - s) * 105}%`, rotate: `${(1 - s) * 6}deg` }}>{children}</span>
    </span>
  );
};

const Headline: React.FC<{ g: number }> = ({ g }) => {
  const { fps } = useVideoConfig();
  const e = K.emphasis;
  const cover = interpolate(g, [e, e + 6, e + 8, e + 15], [0, 1, 1, 0], { ...clamp, easing: ramp });
  const coverFromLeft = g < e + 7;
  const textOn = g >= e + 7;
  const emph = "ЖИ монтаждайды!";
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1225,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontFamily: FONT,
        color: C.graphite,
      }}
    >
      <div style={{ fontSize: 50, fontWeight: 600, letterSpacing: "-0.005em", whiteSpace: "nowrap" }}>
        <Word g={g} at={K.text1}>Енді</Word>
        <Word g={g} at={K.text1 + 2}>сенің</Word>
        <Word g={g} at={K.text1 + 4}>орныңа</Word>
        <Word g={g} at={K.text2}>видеоны</Word>
      </div>
      <div style={{ position: "relative", marginTop: 14, padding: "0 18px" }}>
        <div style={{ fontSize: 86, fontWeight: 800, color: C.blue, letterSpacing: "-0.015em", whiteSpace: "nowrap", display: "flex" }}>
          {emph.split("").map((ch, i) => {
            const d = e + 7 + i * 0.9;
            const s = sp(g, fps, d, { damping: 13, stiffness: 200 });
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  whiteSpace: "pre",
                  opacity: textOn ? 1 : 0,
                  translate: `0px ${(1 - s) * 40}px`,
                  rotate: `x ${(1 - s) * 80}deg`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        <div
          style={{
            position: "absolute",
            top: 6,
            bottom: 6,
            left: 0,
            right: 0,
            background: C.blue,
            borderRadius: 14,
            transformOrigin: coverFromLeft ? "left center" : "right center",
            scale: `${cover} 1`,
          }}
        />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------- scene */
export const S2Claude: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const g = frame + S;

  const appear = sp(g, fps, K.logoIn - 2, { damping: 12, stiffness: 120, mass: 0.9 });
  const pulse = 1 + 0.07 * Math.max(0, sp(g, fps, K.emphasis, { damping: 8, stiffness: 220 }) - sp(g, fps, K.emphasis + 6, { damping: 10, stiffness: 160 }));
  const orbit = interpolate(g, [K.logoIn, K.zoomOut + 16], [-0.55, 0.5], { ...clamp, easing: easeInOut });
  const spinIn = interpolate(appear, [0, 1], [-2.4, 0]);

  // exit: push into the timeline card, which becomes the next scene's background
  const ex = interpolate(g, [K.zoomOut, 240], [0, 1], { ...clamp, easing: ramp });
  const card = CARDS[2];
  const oc = {
    x: interpolate(ex, [0, 1], [card.x, 0]),
    y: interpolate(ex, [0, 1], [card.y, 0]),
    w: interpolate(ex, [0, 1], [card.w, 1080]),
    h: interpolate(ex, [0, 1], [card.h, 1920]),
    r: interpolate(ex, [0, 1], [30, 0]),
  };
  const zoom =
    interpolate(g, [K.zoomOut, 240], [1, 2.2], { ...clamp, easing: easeIn }) *
    interpolate(g, [K.cards[0], K.zoomOut], [1, 1.06], { ...clamp, easing: easeInOut });
  const zBlur = interpolate(g, [K.zoomOut + 2, 240], [0, 10], clamp);
  const origin = `${card.x + card.w / 2}px ${card.y + card.h / 2}px`;

  const ringP = interpolate(g, [K.ring, K.ring + 22], [0, 1], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill style={{ background: C.milk, overflow: "hidden" }}>
      <AbsoluteFill style={{ transformOrigin: origin, scale: String(zoom), filter: zBlur > 0.3 ? `blur(${zBlur}px)` : undefined }}>
        {/* orbit ring + connectors */}
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <circle
            cx={LX}
            cy={LY}
            r={290}
            fill="none"
            stroke={C.silver}
            strokeWidth={2}
            strokeDasharray={2 * Math.PI * 290}
            strokeDashoffset={(1 - ringP) * 2 * Math.PI * 290}
            transform={`rotate(-90 ${LX} ${LY})`}
          />
          {CARDS.map((c, i) => {
            const p = interpolate(g, [K.cards[i] - 4, K.cards[i] + 10], [0, 1], { ...clamp, easing: easeOut });
            const ang = Math.atan2(c.ay - LY, c.ax - LX);
            const sx = LX + Math.cos(ang) * 290;
            const sy = LY + Math.sin(ang) * 290;
            return (
              <g key={i} opacity={p}>
                <line x1={sx} y1={sy} x2={sx + (c.ax - sx) * p} y2={sy + (c.ay - sy) * p} stroke={C.silver} strokeWidth={2} />
                <circle cx={sx} cy={sy} r={7} fill={i % 2 ? C.blue : C.red} />
              </g>
            );
          })}
        </svg>

        {/* 3D logo */}
        <AbsoluteFill>
          <ThreeCanvas flat width={width} height={height} camera={{ fov: FOV, position: [0, 0, CAM_Z] }}>
            <StudioEnv intensity={0.55} />
            <ambientLight intensity={0.25} />
            <directionalLight position={[4, 6, 8]} intensity={1.3} />
            <directionalLight position={[-6, -2, 3]} intensity={0.5} color={C.blue} />
            <ClaudeSpark3D
              scale={px2u(205) * appear * pulse}
              position={[0, px2u(960 - LY), 0]}
              rotation={[0.32 - orbit * 0.25, orbit + spinIn * 0.4, spinIn + g * 0.004]}
            />
          </ThreeCanvas>
        </AbsoluteFill>

        {/* UI cards in 3D space */}
        <AbsoluteFill style={{ perspective: 1500, perspectiveOrigin: `${LX}px ${LY}px` }}>
          <AbsoluteFill style={{ transformStyle: "preserve-3d", rotate: `y ${orbit * 9}deg` }}>
            {CARDS.map((c, i) => {
              const s = sp(g, fps, K.cards[i], { damping: 14, stiffness: 150 });
              const Body = BODIES[i];
              const fromX = LX - (c.x + c.w / 2);
              const fromY = LY - (c.y + c.h / 2);
              return (
                <div
                  key={i}
                  style={{
                    ...cardBase,
                    left: c.x,
                    top: c.y,
                    width: c.w,
                    height: c.h,
                    opacity: interpolate(s, [0, 0.25], [0, 1], clamp),
                    transform: `translate3d(${fromX * (1 - s)}px, ${fromY * (1 - s) + Math.sin(g * 0.07 + i * 1.7) * 9}px, ${c.z * s}px) scale(${0.4 + 0.6 * s}) rotateY(${(1 - s) * (i % 2 ? -40 : 40)}deg) rotateZ(${Math.sin(g * 0.05 + i) * 1.2}deg)`,
                    background: i === 2 ? C.graphite : "#FFFFFF",
                    border: i === 2 ? "none" : cardBase.border,
                  }}
                >
                  <Body g={g} />
                </div>
              );
            })}
          </AbsoluteFill>
        </AbsoluteFill>

        <Headline g={g} />
      </AbsoluteFill>

      {/* timeline card expanding into the next scene */}
      {ex > 0 && (
        <div style={{ position: "absolute", left: oc.x, top: oc.y, width: oc.w, height: oc.h, borderRadius: oc.r, background: C.graphite, opacity: interpolate(ex, [0, 0.35], [0, 1], clamp) }} />
      )}
    </AbsoluteFill>
  );
};
