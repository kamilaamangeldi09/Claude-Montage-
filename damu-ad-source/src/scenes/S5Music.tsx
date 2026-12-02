import { ThreeCanvas } from "@remotion/three";
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Thumb } from "../components/VideoContent";
import { clamp, easeIn, easeInOut, ramp, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";
import { CAM_Z, FOV, px2u, StudioEnv } from "../three/Studio";

const K = CUES.music;
export const S5_START = CUES.subtitles.waveWipe; // starts early: the wave reveal is part of this scene
const CY = 900;

const wordStyle: React.CSSProperties = {
  position: "absolute",
  left: 0,
  right: 0,
  top: CY - 60,
  height: 120,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  fontFamily: FONT,
  fontWeight: 800,
  fontSize: 96,
  color: C.milk,
  letterSpacing: "-0.01em",
  whiteSpace: "nowrap",
};

/* «Музыка» — letters grow like equaliser bars and bounce on the beat */
const WordMusic: React.FC<{ g: number }> = ({ g }) => {
  const { fps } = useVideoConfig();
  const exitP = (i: number) => interpolate(g, [K.word2 - 4 + i * 0.6, K.word2 + 1 + i * 0.6], [0, 1], { ...clamp, easing: easeIn });
  if (g < K.word1 - 1 || g > K.word2 + 6) return null;
  return (
    <div style={wordStyle}>
      {"Музыка".split("").map((ch, i) => {
        const s = sp(g, fps, K.word1 + i * 2, { damping: 9, stiffness: 210 });
        const b = sp(g, fps, K.word1 + 15 + i * 1.5, { damping: 7, stiffness: 260 }) - sp(g, fps, K.word1 + 19 + i * 1.5, { damping: 9, stiffness: 200 });
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: "0 1px" }}>
            <span
              style={{
                display: "inline-block",
                transformOrigin: "50% 100%",
                scale: `1 ${Math.max(0, s)}`,
                translate: `0px ${-b * 26 + exitP(i) * 130}%`,
              }}
            >
              {ch}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/* «Эффект» — speed-ramped zoom-in with motion blur and tracking collapse */
const WordEffect: React.FC<{ g: number }> = ({ g }) => {
  if (g < K.word2 - 1 || g > K.word3 + 4) return null;
  const p = interpolate(g, [K.word2, K.word2 + 9], [0, 1], { ...clamp, easing: ramp });
  const out = interpolate(g, [K.word3 - 4, K.word3 + 2], [0, 1], { ...clamp, easing: easeIn });
  const scale = interpolate(p, [0, 1], [3.2, 1]) * interpolate(out, [0, 1], [1, 0.55]);
  const blur = (1 - p) * 26 + out * 10;
  return (
    <div
      style={{
        ...wordStyle,
        scale: String(scale),
        letterSpacing: `${interpolate(p, [0, 1], [0.45, -0.01])}em`,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        opacity: Math.min(interpolate(p, [0, 0.3], [0, 1], clamp), 1 - out),
        rotate: `${(1 - p) * -8}deg`,
      }}
    >
      Эффект
    </div>
  );
};

/* «Анимация» — letters fly in one by one through 3D space */
const WordAnim: React.FC<{ g: number }> = ({ g }) => {
  const { fps } = useVideoConfig();
  if (g < K.word3 - 1) return null;
  return (
    <div style={{ ...wordStyle, perspective: 900 }}>
      {"Анимация".split("").map((ch, i) => {
        const s = sp(g, fps, K.word3 + i * 1.6, { damping: 12, stiffness: 170 });
        const hop = i === 7 ? sp(g, fps, K.word3 + 20, { damping: 6, stiffness: 300 }) - sp(g, fps, K.word3 + 23, { damping: 8, stiffness: 220 }) : 0;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              transform: `translate3d(${(1 - s) * -90}px, ${(1 - s) * 40 - hop * 30}px, ${(1 - s) * -400}px) rotateY(${(1 - s) * -110}deg) rotateZ(${(1 - s) * -20}deg)`,
              opacity: interpolate(s, [0, 0.2], [0, 1], clamp),
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

const ClipCard: React.FC<{ g: number; x: number; y: number; delay: number; seed: number; tilt: number }> = ({ g, x, y, delay, seed, tilt }) => {
  const { fps } = useVideoConfig();
  const s = sp(g, fps, delay, { damping: 13, stiffness: 140 });
  const beat = Math.floor((g - 420) / 15);
  const cutPunch = Math.exp(-(((g - 420) % 15) + 15) % 15 / 3);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 168,
        height: 298,
        borderRadius: 26,
        overflow: "hidden",
        border: `5px solid ${C.milk}`,
        background: C.milk,
        scale: String(s * (1 + cutPunch * 0.04)),
        rotate: `${tilt + Math.sin(g * 0.06 + seed) * 3}deg`,
        translate: `0px ${Math.sin(g * 0.08 + seed) * 14}px`,
        boxShadow: "0 24px 50px rgba(20,20,20,0.18)",
      }}
    >
      <Thumb v={beat + seed} />
    </div>
  );
};

export const S5Music: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const g = frame + S5_START;

  // wave reveal (from the subtitles scene)
  const level = interpolate(g, [S5_START, 420], [1980, -160], { ...clamp, easing: easeInOut });
  const wavePts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * 1080;
    const y = level + Math.sin(i * 0.55 + g * 0.6) * 70 * Math.min(1, (420 - g) / 6 + 0.2);
    wavePts.push(`${x}px ${y}px`);
  }
  const clip = g < 420 ? `polygon(${wavePts.join(", ")}, 1080px 1920px, 0px 1920px)` : undefined;

  // torus motion: a speed-ramped spin on each word
  const spin =
    interpolate(g, [S5_START, 510], [0, 2.2]) +
    [K.word1, K.word2, K.word3].reduce((a, w) => a + interpolate(g, [w - 2, w + 10], [0, 1.6], { ...clamp, easing: ramp }), 0);
  const step = (w: number) => interpolate(g, [w - 3, w + 9], [0, 1], { ...clamp, easing: ramp });
  const tilt = 1.18 - 0.16 * step(K.word1) - 0.14 * step(K.word2) + 0.22 * step(K.word3);
  const yaw = 0.3 * step(K.word1) - 0.62 * step(K.word2) + 0.5 * step(K.word3) + Math.sin(g * 0.05) * 0.05;
  const ringIn = sp(g, fps, 414, { damping: 14, stiffness: 90 });

  // equaliser bars driven by the kick
  const beatPhase = (((g - 420) % 15) + 15) % 15;
  const kick = Math.exp(-beatPhase / 3.5);

  return (
    <AbsoluteFill style={{ clipPath: clip }}>
      <AbsoluteFill style={{ background: C.blue, overflow: "hidden" }}>
        <AbsoluteFill>
          <ThreeCanvas flat width={width} height={height} camera={{ fov: FOV, position: [0, 0, CAM_Z] }}>
            <StudioEnv intensity={0.8} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[3, 6, 6]} intensity={1.4} />
            <group position={[0, px2u(960 - CY), 0]} scale={ringIn}>
              <mesh rotation={[tilt, yaw, spin]}>
                <torusGeometry args={[px2u(410), px2u(30), 64, 220]} />
                <meshPhysicalMaterial color={C.milk} roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} />
              </mesh>
              {[0, 1].map((k) => {
                const a = g * 0.06 + k * Math.PI + spin * 0.5;
                const r = px2u(410);
                // orbit on the ring plane (same rotation as the torus)
                const v = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(new THREE.Euler(tilt, yaw, 0));
                return (
                  <mesh key={k} position={[v.x, v.y, v.z]}>
                    <sphereGeometry args={[px2u(k ? 30 : 40), 48, 48]} />
                    <meshPhysicalMaterial color={k ? C.silver : C.red} roughness={k ? 0.2 : 0.3} metalness={k ? 0.9 : 0} clearcoat={1} />
                  </mesh>
                );
              })}
            </group>
          </ThreeCanvas>
        </AbsoluteFill>

        <ClipCard g={g} x={100} y={360} delay={422} seed={0} tilt={-7} />
        <ClipCard g={g} x={800} y={1140} delay={428} seed={3} tilt={6} />

        <WordMusic g={g} />
        <WordEffect g={g} />
        <WordAnim g={g} />

        {/* equaliser */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 1260,
            height: 120,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 9,
            opacity: interpolate(g, [418, 426], [0, 1], clamp),
          }}
        >
          {new Array(26).fill(0).map((_, i) => {
            const center = 1 - Math.abs(i - 12.5) / 13;
            const h = 14 + (Math.abs(Math.sin(i * 1.9 + g * 0.45)) * 40 + kick * 60) * (0.35 + center * 0.75);
            return <div key={i} style={{ width: 10, height: h, borderRadius: 5, background: C.milk }} />;
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
