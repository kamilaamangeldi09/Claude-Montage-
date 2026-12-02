import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Portrait } from "../components/VideoContent";
import { clamp, easeInOut, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";

const S = CUES.scenes.subtitles[0];
const K = CUES.subtitles;
const MW = 540;
const MH = 960;
const MX = 540 - MW / 2;
const MY = 470;

/** speech envelope: syllable-like bursts around each word */
const speech = (g: number) => {
  const burst = (c: number, len: number) => {
    if (g < c - 2 || g > c + len) return 0;
    const u = (g - c + 2) / (len + 2);
    return Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(g * 0.9)));
  };
  return Math.max(0.12, burst(K.word1, 13), burst(K.word2, 13), burst(K.mockIn + 14, 12) * 0.5);
};

export const S4Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + S;

  const enter = sp(g, fps, K.mockIn, { damping: 16, stiffness: 120 });
  const rotY = interpolate(g, [S, 420], [-16, 10], { ...clamp, easing: easeInOut });
  const rotX = interpolate(enter, [0, 1], [38, 6]);
  const zoom = interpolate(g, [S, 420], [0.94, 1.04], { ...clamp, easing: easeInOut });

  const words = [
    { text: "Автоматты", at: K.word1, y: 560 },
    { text: "субтитр", at: K.word2, y: 640 },
  ];
  const waveY = 780;
  const active = g >= K.word2 ? 1 : 0;
  const pillMove = sp(g, fps, K.word2, { damping: 16, stiffness: 200 });
  const pillIn = sp(g, fps, K.word1, { damping: 14, stiffness: 200 });
  const scan = interpolate(g, [K.mockIn + 8, K.word1], [0, 1], { ...clamp, easing: easeInOut });
  const env = speech(g);

  return (
    <AbsoluteFill style={{ background: C.milk, overflow: "hidden" }}>
      <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: `540px ${MY + MH / 2}px` }}>
        <div
          style={{
            position: "absolute",
            left: MX,
            top: MY,
            width: MW,
            height: MH,
            borderRadius: 56,
            overflow: "hidden",
            transform: `translateY(${(1 - enter) * 520}px) scale(${zoom}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
            boxShadow: "0 40px 90px rgba(20,20,20,0.12)",
            outline: `2px solid ${C.silver}`,
            background: C.graphite,
          }}
        >
          <div style={{ position: "absolute", inset: 0, scale: String(1 + (g - S) * 0.0012) }}>
            <Portrait t={g} accent={C.red} />
          </div>
          {/* story progress */}
          <div style={{ position: "absolute", left: 28, right: 28, top: 28, display: "flex", gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(250,249,246,0.35)", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    background: C.milk,
                    width: `${i === 0 ? 100 : i === 1 ? interpolate(g, [S, 420], [10, 100], clamp) : 0}%`,
                  }}
                />
              </div>
            ))}
          </div>

          {/* waveform */}
          <svg width={MW} height={140} style={{ position: "absolute", left: 0, top: waveY - 70 }}>
            {new Array(30).fill(0).map((_, i) => {
              const x = 58 + i * 14.5;
              const k = Math.abs(Math.sin(i * 1.3 + g * 0.55) * Math.cos(i * 0.4 - g * 0.21));
              const h = 8 + k * 96 * env + 6 * Math.sin(i * 0.8);
              const lit = x / MW < scan;
              return <rect key={i} x={x} y={70 - h / 2} width={7} height={Math.max(6, h)} rx={3.5} fill={C.milk} fillOpacity={lit ? 1 : 0.45} />;
            })}
            {scan > 0 && scan < 1 && <rect x={58 + scan * 420} y={8} width={3} height={124} rx={1.5} fill={C.red} />}
          </svg>

          {/* subtitles */}
          {words.map((w, i) => {
            const s = sp(g, fps, w.at, { damping: 12, stiffness: 170 });
            const y = interpolate(s, [0, 1], [waveY - w.y, 0]);
            const b = interpolate(g, [w.at, w.at + 6], [12, 0], clamp);
            const isActive = active === i;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: w.y - 40,
                  height: 80,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  translate: `0px ${y}px`,
                  scale: String(interpolate(s, [0, 1], [0.3, 1])),
                  opacity: g >= w.at ? interpolate(s, [0, 0.3], [0, 1], clamp) : 0,
                  filter: b > 0.3 ? `blur(${b}px)` : undefined,
                }}
              >
                <div
                  style={{
                    position: "relative",
                    padding: "4px 22px 8px",
                    fontFamily: FONT,
                    fontWeight: 800,
                    fontSize: 62,
                    color: C.milk,
                    letterSpacing: "-0.01em",
                    lineHeight: 1.1,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 16,
                      background: C.red,
                      opacity: isActive ? (i === 0 ? pillIn : pillMove) : 0,
                      scale: isActive ? String(i === 0 ? 0.7 + 0.3 * pillIn : 0.7 + 0.3 * pillMove) : "1",
                    }}
                  />
                  <span style={{ position: "relative" }}>{w.text}</span>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* little caption chip floating beside the phone, purely graphic */}
      <div
        style={{
          position: "absolute",
          left: MX - 40,
          top: MY + 150,
          width: 92,
          height: 92,
          borderRadius: 26,
          background: C.blue,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: String(sp(g, fps, K.mockIn + 10, { damping: 12 })),
          translate: `0px ${Math.sin(g * 0.08) * 10}px`,
          rotate: `${-8 + Math.sin(g * 0.05) * 4}deg`,
          boxShadow: "0 18px 40px rgba(52,92,255,0.25)",
        }}
      >
        <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke={C.milk} strokeWidth="2.2" strokeLinecap="round">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="M7 15h4M13 15h4M7 11h10" />
        </svg>
      </div>
      <div
        style={{
          position: "absolute",
          left: MX + MW - 52,
          top: MY + MH - 260,
          width: 104,
          height: 104,
          borderRadius: "50%",
          background: C.milk,
          border: `2px solid ${C.silver}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: String(sp(g, fps, K.mockIn + 16, { damping: 12 })),
          translate: `0px ${Math.cos(g * 0.07) * 12}px`,
          boxShadow: "0 18px 40px rgba(20,20,20,0.08)",
        }}
      >
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={C.graphite} strokeWidth="2" strokeLinecap="round">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};
