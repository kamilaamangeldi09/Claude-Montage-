import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Thumb } from "../components/VideoContent";
import { clamp, easeInOut, easeOut, ramp, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";

const S = CUES.scenes.timeline[0];
const K = CUES.timeline;
const BEAT_PX = 120;
const PANEL_X = 70;
const PANEL_W = 940;
const PANEL_Y = 760;
const LEFT = 40; // inner padding inside panel

/* raw strip: good clips land exactly on the beat grid after the bad parts are removed */
type Seg = { w: number; bad: boolean; v: number };
const SEGS: Seg[] = [
  { w: 240, bad: false, v: 0 },
  { w: 80, bad: true, v: 9 },
  { w: 240, bad: false, v: 1 },
  { w: 100, bad: true, v: 9 },
  { w: 120, bad: false, v: 3 },
  { w: 70, bad: true, v: 9 },
  { w: 240, bad: false, v: 5 },
  { w: 60, bad: true, v: 9 },
  { w: 240, bad: false, v: 2 },
];

const Hatch: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
    <rect width={w} height={h} fill="#262626" />
    {new Array(Math.ceil((w + h) / 14)).fill(0).map((_, i) => (
      <line key={i} x1={i * 14} y1={0} x2={i * 14 - h} y2={h} stroke={C.red} strokeOpacity={0.55} strokeWidth={3} />
    ))}
  </svg>
);

const Title: React.FC<{ g: number }> = ({ g }) => {
  const p = interpolate(g, [K.title, K.titleLock], [0, 1], { ...clamp, easing: ramp });
  const blade = interpolate(g, [K.titleLock, K.titleLock + 4, K.titleLock + 10], [0, 1, 1], { ...clamp, easing: easeOut });
  const bladeOp = interpolate(g, [K.titleLock, K.titleLock + 2, K.titleLock + 8, K.titleLock + 14], [0, 1, 1, 0], clamp);
  const blur = (1 - p) * 14;
  const line = (text: string, dir: number) => (
    <div style={{ position: "relative", height: 92, width: "100%" }}>
      {[0, 1].map((half) => (
        <div
          key={half}
          style={{
            position: "absolute",
            inset: 0,
            textAlign: "center",
            clipPath: half === 0 ? "inset(0 0 50% 0)" : "inset(50% 0 0 0)",
            translate: `${(1 - p) * 520 * dir * (half === 0 ? 1 : -1)}px 0px`,
            filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
            opacity: p > 0 ? 1 : 0,
          }}
        >
          {text}
        </div>
      ))}
    </div>
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 420,
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 74,
        lineHeight: "92px",
        color: C.milk,
        letterSpacing: "-0.01em",
        whiteSpace: "nowrap",
      }}
    >
      {line("Кадрларды", -1)}
      {line("автоматты қию", 1)}
      {/* blade */}
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          top: 92 - 2,
          height: 4,
          borderRadius: 2,
          background: C.red,
          transformOrigin: "left center",
          scale: `${blade} 1`,
          opacity: bladeOp,
        }}
      />
    </div>
  );
};

export const S3Timeline: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + S;

  // camera: start inside (continuing the push from the previous scene), pull back & tilt
  const enter = interpolate(g, [S, S + 16], [0, 1], { ...clamp, easing: easeOut });
  const camScale = interpolate(enter, [0, 1], [1.6, 1]) * interpolate(g, [S + 16, 330], [1, 1.05], clamp);
  const tiltX = interpolate(g, [S, 330], [20, 6], { ...clamp, easing: easeInOut });
  const tiltZ = interpolate(g, [S, 330], [-3, 0.5], { ...clamp, easing: easeInOut });

  // ripple-delete state
  const removed = K.cuts.map((c) => sp(g, fps, c + 3, { damping: 18, stiffness: 170 }));
  const lift = K.cuts.map((c) => interpolate(g, [c + 1, c + 10], [0, 1], { ...clamp, easing: easeOut }));
  const segX: number[] = [];
  {
    let x = LEFT;
    let badIdx = 0;
    for (let i = 0; i < SEGS.length; i++) {
      segX.push(x);
      if (SEGS[i].bad) {
        x += SEGS[i].w * (1 - removed[badIdx]);
        badIdx++;
      } else {
        x += SEGS[i].w;
      }
    }
  }
  // playhead jumps to the next bad segment before each cut
  const badPositions = SEGS.map((s, i) => (s.bad ? segX[i] : -1)).filter((x) => x >= 0);
  const targets = [LEFT, ...badPositions];
  let ph = targets[0];
  for (let k = 0; k < K.cuts.length; k++) {
    const t = sp(g, fps, K.cuts[k] - 8, { damping: 20, stiffness: 200 });
    ph = ph + (targets[k + 1] - ph) * t;
  }
  const after = interpolate(g, [K.cuts[3] + 10, 330], [0, 1], { ...clamp, easing: easeInOut });
  ph = ph + (LEFT + 840 - ph) * after;

  // beat pulse
  const beatPhase = ((g % 15) + 15) % 15;
  const pulse = Math.exp(-beatPhase / 4);

  // exit bars
  const bars = new Array(8).fill(0).map((_, i) =>
    interpolate(g, [K.barsWipe + i * 0.8, K.barsWipe + 7 + i * 0.8], [0, 1], { ...clamp, easing: ramp }),
  );

  const trackH = 176;
  const V1 = 70;
  const V2 = V1 + trackH + 20;
  const A1 = V2 + 92 + 20;

  return (
    <AbsoluteFill style={{ background: C.graphite, overflow: "hidden" }}>
      <Title g={g} />

      <AbsoluteFill style={{ perspective: 1700, perspectiveOrigin: "540px 900px" }}>
        <div
          style={{
            position: "absolute",
            left: PANEL_X,
            top: PANEL_Y,
            width: PANEL_W,
            height: 680,
            transform: `scale(${camScale}) rotateX(${tiltX}deg) rotateZ(${tiltZ}deg)`,
            transformOrigin: "50% 40%",
            opacity: interpolate(g, [S, S + 4], [0, 1], clamp),
          }}
        >
          {/* ruler */}
          <svg width={PANEL_W} height={50} style={{ position: "absolute", top: 0, left: 0 }}>
            {new Array(32).fill(0).map((_, i) => {
              const x = LEFT + i * 30;
              const major = i % 4 === 0;
              return <line key={i} x1={x} y1={major ? 18 : 30} x2={x} y2={44} stroke={C.silver} strokeOpacity={major ? 0.5 : 0.22} strokeWidth={2} />;
            })}
            {new Array(8).fill(0).map((_, i) => (
              <g key={i} transform={`translate(${LEFT + i * BEAT_PX} 8) scale(${1 + pulse * 0.35})`}>
                <path d="M0 -7 L7 0 L0 7 L-7 0 Z" fill={C.blue} />
              </g>
            ))}
          </svg>
          {/* beat grid */}
          {new Array(8).fill(0).map((_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: LEFT + i * BEAT_PX - 1,
                top: 50,
                width: 2,
                height: 560,
                background: C.blue,
                opacity: 0.18 + pulse * 0.25,
              }}
            />
          ))}

          {/* track lanes */}
          {[V1, V2, A1].map((y, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                width: PANEL_W,
                top: y,
                height: i === 0 ? trackH : i === 1 ? 92 : 150,
                borderRadius: 18,
                background: "rgba(229,231,235,0.05)",
              }}
            />
          ))}

          {/* V1 clips */}
          <div style={{ position: "absolute", left: 0, top: V1 + 8, width: PANEL_W, height: trackH - 16 }}>
            {SEGS.map((s, i) => {
              let badIdx = -1;
              if (s.bad) badIdx = SEGS.slice(0, i + 1).filter((q) => q.bad).length - 1;
              const lft = s.bad ? lift[badIdx] : 0;
              const cutFlash = s.bad ? interpolate(g, [K.cuts[badIdx] - 6, K.cuts[badIdx] - 2, K.cuts[badIdx]], [0, 1, 1], clamp) : 0;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: segX[i],
                    top: 0,
                    width: s.w - 4,
                    height: trackH - 16,
                    borderRadius: 12,
                    overflow: "hidden",
                    display: "flex",
                    translate: `0px ${-lft * 120}px`,
                    rotate: `${lft * (badIdx % 2 ? 8 : -8)}deg`,
                    opacity: 1 - lft,
                    outline: s.bad ? `3px solid rgba(227,24,55,${0.4 + cutFlash * 0.6})` : `2px solid rgba(250,249,246,0.18)`,
                    outlineOffset: -3,
                  }}
                >
                  {s.bad ? (
                    <Hatch w={s.w} h={trackH - 16} />
                  ) : (
                    new Array(Math.round(s.w / 60)).fill(0).map((_, k) => (
                      <div key={k} style={{ width: 60, height: "100%", flexShrink: 0, borderRight: `2px solid ${C.graphite}` }}>
                        <Thumb v={s.v + k} />
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>

          {/* blades */}
          {K.cuts.map((c, k) => {
            const op = interpolate(g, [c - 1, c, c + 5], [0, 1, 0], clamp);
            const x = targets[k + 1];
            const w = SEGS.filter((s) => s.bad)[k].w;
            return (
              <React.Fragment key={k}>
                {[0, w].map((dx, j) => (
                  <div
                    key={j}
                    style={{
                      position: "absolute",
                      left: x + dx - 2,
                      top: V1 - 14,
                      width: 4,
                      height: trackH + 28,
                      background: C.milk,
                      borderRadius: 2,
                      opacity: op,
                      scale: `1 ${interpolate(g, [c - 1, c + 2], [0.2, 1], clamp)}`,
                    }}
                  />
                ))}
              </React.Fragment>
            );
          })}

          {/* V2: graphics snapped to beats */}
          {[0, 2, 4, 6].map((b, i) => {
            const s = sp(g, fps, K.cuts[i] + 8, { damping: 13, stiffness: 190 });
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: LEFT + b * BEAT_PX + 6,
                  top: V2 + 14,
                  width: BEAT_PX - 12,
                  height: 64,
                  borderRadius: 12,
                  background: C.blue,
                  scale: String(s),
                  opacity: s,
                }}
              />
            );
          })}

          {/* A1 waveform */}
          <svg width={PANEL_W} height={150} style={{ position: "absolute", left: 0, top: A1 }}>
            {new Array(110).fill(0).map((_, i) => {
              const x = LEFT + i * 8;
              const nearBeat = Math.exp(-Math.pow(((x - LEFT) % BEAT_PX) / 10, 2)) + Math.exp(-Math.pow((BEAT_PX - ((x - LEFT) % BEAT_PX)) / 10, 2));
              const h = 14 + (Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.23)) * 52 + nearBeat * 64);
              return <rect key={i} x={x} y={75 - h / 2} width={4} height={h} rx={2} fill={nearBeat > 0.5 ? C.blue : C.silver} fillOpacity={nearBeat > 0.5 ? 1 : 0.5} />;
            })}
          </svg>

          {/* playhead */}
          <div style={{ position: "absolute", left: ph - 2, top: 30, width: 4, height: 640, background: C.red, borderRadius: 2 }} />
          <div style={{ position: "absolute", left: ph - 14, top: 20, width: 28, height: 22, borderRadius: 6, background: C.red }} />
        </div>
      </AbsoluteFill>

      {/* exit: staggered milk bars */}
      {bars.map((b, i) =>
        b > 0 ? (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              top: i * 240,
              width: 1080,
              height: 241,
              background: C.milk,
              transformOrigin: "right center",
              scale: `${b} 1`,
            }}
          />
        ) : null,
      )}
    </AbsoluteFill>
  );
};
