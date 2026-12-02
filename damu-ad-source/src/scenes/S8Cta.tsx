import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Cursor } from "../components/Cursor";
import { DamuLogo } from "../components/Logos";
import { clamp, easeInOut, easeOut, ramp, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";
import { CAM_Z, FOV, Plus3D, px2u, StudioEnv } from "../three/Studio";

const K = CUES.cta;
export const S8_START = K.morph;
const PX = 540;
const PY = 820;
const ARM = 370;
const THICK = 120;

const Text: React.FC<{ g: number }> = ({ g }) => {
  const { fps } = useVideoConfig();
  const str = "ПІКІРГЕ + ҚАЛДЫР";
  const clickPulse = sp(g, fps, K.click + 2, { damping: 7, stiffness: 260 }) - sp(g, fps, K.click + 6, { damping: 9, stiffness: 200 });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1132,
        display: "flex",
        justifyContent: "center",
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 72,
        letterSpacing: "0.01em",
        color: C.graphite,
        whiteSpace: "pre",
      }}
    >
      {str.split("").map((ch, i) => {
        const d = K.text + i * 1.1;
        const s = sp(g, fps, d, { damping: 14, stiffness: 180 });
        const b = interpolate(g, [d, d + 7], [9, 0], clamp);
        const isPlus = ch === "+";
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              color: isPlus ? C.red : C.graphite,
              translate: `0px ${(1 - s) * 60}px`,
              opacity: interpolate(s, [0, 0.3], [0, 1], clamp),
              filter: b > 0.3 ? `blur(${b}px)` : undefined,
              scale: isPlus ? String(1 + clickPulse * 0.5) : undefined,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

export const S8Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const g = frame + S8_START;

  // 1) red full-frame -> rounded square -> plus (2D morph)
  const m1 = interpolate(g, [K.morph, K.morph + 12], [0, 1], { ...clamp, easing: ramp });
  const m2 = interpolate(g, [K.morph + 11, K.plusLand], [0, 1], { ...clamp, easing: easeOut });
  const sq = { w: interpolate(m1, [0, 1], [1080, ARM]), h: interpolate(m1, [0, 1], [1920, ARM]) };
  const cxm = interpolate(m1, [0, 1], [540, PX]);
  const cym = interpolate(m1, [0, 1], [960, PY]);
  const hb = { w: sq.w, h: interpolate(m2, [0, 1], [sq.h, THICK]) };
  const vb = { w: interpolate(m2, [0, 1], [sq.w, THICK]), h: sq.h };
  const rad = interpolate(m1, [0, 1], [0, 64]) * (1 - m2) + m2 * 34;
  const show2D = g < K.plusLand + 6;

  // 2) the plus becomes a real 3D object
  const t3 = interpolate(g, [K.plusLand, K.plusLand + 6], [0, 1], clamp);
  const settle = interpolate(g, [K.plusLand, K.click - 6], [0, 1], { ...clamp, easing: easeInOut });
  const press = sp(g, fps, K.click, { damping: 7, stiffness: 240 }) - sp(g, fps, K.click + 4, { damping: 9, stiffness: 170 });
  const wobble = sp(g, fps, K.click + 1, { damping: 6, stiffness: 120 }) - sp(g, fps, K.click + 8, { damping: 10, stiffness: 120 });
  const idle = Math.max(0, g - K.click - 10);
  const rotX = interpolate(settle, [0, 1], [0, 0.38]) + Math.sin(idle * 0.05) * 0.06;
  const rotY = interpolate(settle, [0, 1], [0, -0.52]) + wobble * 0.5 + Math.sin(idle * 0.04) * 0.1;
  const rotZ = wobble * 0.12;
  const sXY: [number, number, number] = [1 + press * 0.16, 1 - press * 0.16, 1 - press * 0.2];

  // ripple
  const rip = interpolate(g, [K.click, K.click + 26], [0, 1], { ...clamp, easing: easeOut });

  // cursor
  const cp = interpolate(g, [K.cursorIn, K.click - 3], [0, 1], { ...clamp, easing: easeInOut });
  const cx = interpolate(cp, [0, 1], [1000, PX + 70]) + Math.sin(cp * Math.PI) * 30;
  const cy = interpolate(cp, [0, 1], [1780, PY + 40]) + Math.sin(cp * Math.PI) * 50;
  const cScale = interpolate(g, [K.click - 1, K.click + 1, K.click + 6], [1, 0.8, 1], clamp);
  const leave = interpolate(g, [K.click + 10, K.click + 24], [0, 1], { ...clamp, easing: easeInOut });
  const cOp = interpolate(g, [K.cursorIn, K.cursorIn + 5], [0, 1], clamp) * (1 - leave);

  const logo = sp(g, fps, K.logo, { damping: 16, stiffness: 140 });

  return (
    <AbsoluteFill style={{ background: C.milk, overflow: "hidden" }}>
      {/* ripple */}
      {rip > 0 && rip < 1 && (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <circle cx={PX} cy={PY} r={200 + rip * 330} fill="none" stroke={C.red} strokeOpacity={(1 - rip) * 0.45} strokeWidth={3} />
          <circle cx={PX} cy={PY} r={200 + rip * 210} fill="none" stroke={C.silver} strokeOpacity={(1 - rip) * 0.9} strokeWidth={2} />
        </svg>
      )}

      {/* 3D plus */}
      {g >= K.plusLand && (
        <AbsoluteFill style={{ opacity: t3 }}>
          <ThreeCanvas flat width={width} height={height} camera={{ fov: FOV, position: [0, 0, CAM_Z] }}>
            <StudioEnv intensity={0.3} />
            <ambientLight intensity={0.3} />
            <directionalLight position={[2, 4, 9]} intensity={0.85} />
            <directionalLight position={[-6, -2, 1]} intensity={0.2} />
            <Plus3D
              arm={px2u(ARM)}
              thick={px2u(THICK)}
              radius={px2u(34)}
              depth={px2u(70)}
              color={C.red}
              position={[0, px2u(960 - PY), 0]}
              rotation={[rotX, rotY, rotZ]}
              scale={sXY}
            />
          </ThreeCanvas>
        </AbsoluteFill>
      )}

      {/* 2D morph from the red background */}
      {show2D && (
        <AbsoluteFill style={{ opacity: 1 - t3 }}>
          <div style={{ position: "absolute", left: cxm - hb.w / 2, top: cym - hb.h / 2, width: hb.w, height: hb.h, borderRadius: rad, background: C.red }} />
          <div style={{ position: "absolute", left: cxm - vb.w / 2, top: cym - vb.h / 2, width: vb.w, height: vb.h, borderRadius: rad, background: C.red }} />
        </AbsoluteFill>
      )}

      <Text g={g} />

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1352,
          display: "flex",
          justifyContent: "center",
          opacity: logo,
          translate: `0px ${(1 - logo) * 30}px`,
        }}
      >
        <DamuLogo height={56} />
      </div>

      <Cursor x={cx + leave * 120} y={cy + leave * 160} scale={cScale * 1.05} opacity={cOp} variant="dark" />
    </AbsoluteFill>
  );
};
