import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Cursor } from "../components/Cursor";
import { ClaudeSpark2D } from "../components/Logos";
import { Portrait, Thumb } from "../components/VideoContent";
import { clamp, easeInOut, easeOut, ramp, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";

export const S6_START = CUES.workflow.flipIn;
const S = S6_START;
const K = CUES.workflow;
const WX = 70;
const WY = 520;
const WW = 940;
const WH = 940;
const IN = { x: 36, y: 700, w: 868, h: 200 };
const CARD = { x: 40, y: 405, w: 860, h: 270 };
const PREV = { x: 20, y: 20, w: 130, h: 230 };

const Headline: React.FC<{ g: number }> = ({ g }) => {
  const { fps } = useVideoConfig();
  const lines = [
    ["Сен", "тек", "қандай", "видео"],
    ["керек", "екенін", "жазасың!"],
  ];
  let idx = 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 292,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 58,
        lineHeight: "76px",
        color: C.graphite,
        textAlign: "center",
        letterSpacing: "-0.01em",
      }}
    >
      {lines.map((ln, li) => (
        <div key={li} style={{ whiteSpace: "nowrap" }}>
          {ln.map((w) => {
            const d = K.headline + idx++ * 2;
            const s = sp(g, fps, d, { damping: 16, stiffness: 190 });
            const red = w === "жазасың!";
            return (
              <span
                key={w}
                style={{
                  display: "inline-block",
                  margin: "0 0.13em",
                  color: red ? C.red : C.graphite,
                  translate: `${(1 - s) * 70}px 0px`,
                  transform: `skewX(${(1 - s) * -16}deg)`,
                  opacity: interpolate(s, [0, 0.4], [0, 1], clamp),
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const WorkCard: React.FC<{ g: number }> = ({ g }) => {
  const { fps } = useVideoConfig();
  const cardIn = sp(g, fps, K.build - 4, { damping: 16, stiffness: 150 });
  const draw = interpolate(g, [K.build, K.build + 10], [0, 1], { ...clamp, easing: easeOut });
  const prog = interpolate(g, [K.build, K.reveal], [0, 1], { ...clamp, easing: easeInOut });
  const clipW = [170, 130, 180, 150];
  let cx = 0;
  const sync = sp(g, fps, K.musicSync, { damping: 14, stiffness: 160 });
  return (
    <div
      style={{
        position: "absolute",
        left: CARD.x,
        top: CARD.y,
        width: CARD.w,
        height: CARD.h,
        borderRadius: 28,
        background: C.graphite,
        overflow: "hidden",
        opacity: cardIn,
        translate: `0px ${(1 - cardIn) * 40}px`,
        scale: String(0.94 + cardIn * 0.06),
      }}
    >
      {/* preview */}
      <div style={{ position: "absolute", left: PREV.x, top: PREV.y, width: PREV.w, height: PREV.h, borderRadius: 14, overflow: "hidden", background: "#222" }}>
        <Portrait t={g} />
        {g >= K.subs && (
          <div
            style={{
              position: "absolute",
              left: 18,
              right: 18,
              bottom: 40,
              height: 16,
              borderRadius: 5,
              background: C.milk,
              scale: String(sp(g, fps, K.subs, { damping: 12 })),
            }}
          />
        )}
      </div>
      {/* progress */}
      <div style={{ position: "absolute", left: 180, right: 24, top: 24, height: 8, borderRadius: 4, background: "#333" }}>
        <div style={{ width: `${prog * 100}%`, height: "100%", borderRadius: 4, background: C.red }} />
      </div>
      {/* lanes */}
      {[52, 122, 170].map((y, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 180,
            right: 24,
            top: y,
            height: i === 0 ? 58 : i === 1 ? 36 : 76,
            borderRadius: 10,
            background: "rgba(229,231,235,0.07)",
            transformOrigin: "left center",
            scale: `${draw} 1`,
          }}
        />
      ))}
      {/* clips */}
      {K.clips.map((c, i) => {
        const s = sp(g, fps, c, { damping: 13, stiffness: 210 });
        const x = 184 + cx;
        cx += clipW[i] + 6;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: 56,
              width: clipW[i],
              height: 50,
              borderRadius: 9,
              overflow: "hidden",
              display: "flex",
              translate: `0px ${(1 - s) * -70}px`,
              opacity: interpolate(s, [0, 0.3], [0, 1], clamp),
            }}
          >
            {new Array(Math.ceil(clipW[i] / 32)).fill(0).map((_, k) => (
              <div key={k} style={{ width: 32, height: "100%", flexShrink: 0, borderRight: `2px solid ${C.graphite}` }}>
                <Thumb v={i * 2 + k} />
              </div>
            ))}
          </div>
        );
      })}
      {/* subtitle pills */}
      {[0, 1, 2, 3].map((i) => {
        const s = sp(g, fps, K.subs + i * 1.5, { damping: 12, stiffness: 220 });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 186 + i * 158,
              top: 128,
              width: 140,
              height: 24,
              borderRadius: 7,
              background: C.milk,
              scale: String(s),
              opacity: s,
            }}
          />
        );
      })}
      {/* music waveform syncing to the beat grid */}
      <svg width={CARD.w} height={80} style={{ position: "absolute", left: 0, top: 168 }}>
        {new Array(78).fill(0).map((_, i) => {
          const x = 186 + i * 8.4;
          const onBeat = i % 9 === 0;
          const raw = 8 + Math.abs(Math.sin(i * 2.3)) * 40;
          const synced = onBeat ? 64 : 10 + Math.abs(Math.sin(i * 0.9)) * 20;
          const h = raw + (synced - raw) * sync;
          return (
            <rect key={i} x={x} y={40 - h / 2} width={4} height={h * draw} rx={2} fill={sync > 0.5 && onBeat ? C.blue : C.silver} fillOpacity={sync > 0.5 && !onBeat ? 0.5 : 0.85} />
          );
        })}
      </svg>
    </div>
  );
};

export const S6Workflow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + S;

  const typed = Math.max(0, Math.min(K.prompt.length, Math.floor((g - K.typeStart) / K.framesPerChar) + 1));
  const sent = g >= K.send;
  const text = sent ? "" : g >= K.typeStart ? K.prompt.slice(0, typed) : "";
  const focused = g >= K.clickInput && !sent;
  const caretOn = Math.floor(g / 8) % 2 === 0 || (g >= K.typeStart && g < K.typeStart + K.prompt.length);
  const sendPress = interpolate(g, [K.send - 1, K.send + 1, K.send + 6], [1, 0.84, 1], clamp);
  const bubble = sp(g, fps, K.send, { damping: 16, stiffness: 140 });
  const think = sp(g, fps, K.send + 4, { damping: 12, stiffness: 160 });

  // camera
  const zoom =
    interpolate(g, [K.headline, K.send], [0.985, 1.02], { ...clamp, easing: easeInOut }) *
    interpolate(g, [K.send + 6, K.reveal], [1, 1.08], { ...clamp, easing: easeInOut });
  const origin = { x: 540, y: 980 };
  const rv = interpolate(g, [K.reveal, K.finalVideo], [0, 1], { ...clamp, easing: ramp });
  const bgBlur = rv * 16;
  const uiOpacity = 1 - rv * 0.72;

  // preview rect in screen space (inside the zoomed UI) -> final video rect
  const px = WX + CARD.x + PREV.x;
  const py = WY + CARD.y + PREV.y;
  const sx = origin.x + (px - origin.x) * zoom;
  const sy = origin.y + (py - origin.y) * zoom;
  const fv = { x: 280, y: 500, w: 520, h: 924 };
  const vr = {
    x: interpolate(rv, [0, 1], [sx, fv.x]),
    y: interpolate(rv, [0, 1], [sy, fv.y]),
    w: interpolate(rv, [0, 1], [PREV.w * zoom, fv.w]),
    h: interpolate(rv, [0, 1], [PREV.h * zoom, fv.h]),
    r: interpolate(rv, [0, 1], [14, 48]),
  };

  // cursor
  const toInput = interpolate(g, [K.cursorIn, K.clickInput - 2], [0, 1], { ...clamp, easing: easeInOut });
  const park = interpolate(g, [K.clickInput + 4, K.clickInput + 16], [0, 1], { ...clamp, easing: easeInOut });
  const toSend = interpolate(g, [K.send - 9, K.send - 1], [0, 1], { ...clamp, easing: easeInOut });
  const sendBtn = { x: WX + IN.x + IN.w - 26 - 34, y: WY + IN.y + IN.h - 22 - 34 };
  let cx = interpolate(toInput, [0, 1], [1000, 330]);
  let cy = interpolate(toInput, [0, 1], [1760, WY + IN.y + 60]) + Math.sin(toInput * Math.PI) * 40;
  cx = cx + (760 - cx) * park;
  cy = cy + (WY + IN.y + IN.h + 110 - cy) * park;
  cx = cx + (sendBtn.x - cx) * toSend;
  cy = cy + (sendBtn.y - cy) * toSend;
  const cScale = interpolate(g, [K.clickInput - 1, K.clickInput + 1, K.clickInput + 5], [1, 0.82, 1], clamp) * sendPress;
  const cOp = interpolate(g, [K.cursorIn, K.cursorIn + 5, K.send + 6, K.send + 14], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: C.milk, overflow: "hidden" }}>
      <Headline g={g} />

      <AbsoluteFill
        style={{
          transformOrigin: `${origin.x}px ${origin.y}px`,
          scale: String(zoom * (1 + rv * 0.06)),
          filter: bgBlur > 0.3 ? `blur(${bgBlur}px)` : undefined,
          opacity: uiOpacity,
        }}
      >
        {/* window */}
        <div
          style={{
            position: "absolute",
            left: WX,
            top: WY,
            width: WW,
            height: WH,
            borderRadius: 46,
            background: "#FFFFFF",
            border: `2px solid ${C.silver}`,
            boxShadow: "0 40px 100px rgba(20,20,20,0.08)",
            overflow: "hidden",
          }}
        >
          {/* header */}
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 100, borderBottom: `2px solid ${C.silver}`, display: "flex", alignItems: "center", padding: "0 34px", gap: 16 }}>
            <ClaudeSpark2D size={46} />
            <div style={{ flex: 1 }} />
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={C.graphite} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </div>

          {/* empty state */}
          <div
            style={{
              position: "absolute",
              left: WW / 2 - 60,
              top: 300,
              opacity: 1 - bubble,
              scale: String(1 - bubble * 0.3),
              rotate: `${g * 0.6}deg`,
            }}
          >
            <ClaudeSpark2D size={120} />
          </div>

          {/* sent message */}
          {sent && (
            <div
              style={{
                position: "absolute",
                right: 36,
                top: 128,
                maxWidth: 640,
                padding: "22px 30px",
                borderRadius: 30,
                background: C.silver,
                fontFamily: FONT,
                fontWeight: 500,
                fontSize: 34,
                lineHeight: 1.36,
                color: C.graphite,
                translate: `0px ${(1 - bubble) * 560}px`,
                scale: String(0.9 + 0.1 * bubble),
                transformOrigin: "right bottom",
              }}
            >
              {K.prompt}
            </div>
          )}

          {/* assistant */}
          {g >= K.send + 2 && (
            <div style={{ position: "absolute", left: 44, top: 340, scale: String(think), rotate: `${(g - K.send) * 7}deg` }}>
              <ClaudeSpark2D size={50} />
            </div>
          )}
          {g >= K.build - 5 && <WorkCard g={g} />}

          {/* input */}
          <div
            style={{
              position: "absolute",
              left: IN.x,
              top: IN.y,
              width: IN.w,
              height: IN.h,
              borderRadius: 34,
              background: C.milk,
              border: `2px solid ${focused ? "#C9CDD3" : C.silver}`,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 32,
                top: 26,
                width: IN.w - 64,
                fontFamily: FONT,
                fontWeight: 500,
                fontSize: 37,
                lineHeight: 1.38,
                color: C.graphite,
              }}
            >
              {text}
              {focused && (
                <span
                  style={{
                    display: "inline-block",
                    width: 3,
                    height: 42,
                    marginLeft: 3,
                    verticalAlign: "-8px",
                    background: C.graphite,
                    opacity: caretOn ? 1 : 0,
                  }}
                />
              )}
            </div>
            <div style={{ position: "absolute", left: 26, bottom: 20, width: 58, height: 58, borderRadius: "50%", border: `2px solid ${C.silver}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={C.graphite} strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </div>
            <div
              style={{
                position: "absolute",
                right: 26,
                bottom: 20,
                width: 68,
                height: 68,
                borderRadius: "50%",
                background: text.length > 0 ? C.red : C.silver,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                scale: String(sendPress),
              }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={C.milk} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
              </svg>
            </div>
          </div>
        </div>
      </AbsoluteFill>

      {/* finished vertical video */}
      {rv > 0 && (
        <div
          style={{
            position: "absolute",
            left: vr.x,
            top: vr.y,
            width: vr.w,
            height: vr.h,
            borderRadius: vr.r,
            overflow: "hidden",
            boxShadow: `0 40px 90px rgba(20,20,20,${0.16 * rv})`,
          }}
        >
          <div style={{ position: "absolute", inset: 0, scale: String(1 + Math.max(0, g - K.finalVideo) * 0.004) }}>
            <Portrait t={g} accent={C.blue} />
          </div>
          <div
            style={{
              position: "absolute",
              left: "14%",
              right: "14%",
              bottom: "17%",
              height: "6.5%",
              borderRadius: vr.w * 0.03,
              background: C.milk,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: vr.w * 0.03,
            }}
          >
            {[0.32, 0.22, 0.18].map((w, i) => (
              <div key={i} style={{ width: `${w * 100}%`, height: "28%", borderRadius: 99, background: i === 1 ? C.red : C.graphite }} />
            ))}
          </div>
          <div style={{ position: "absolute", left: "7%", right: "7%", bottom: "5%", height: Math.max(3, vr.w * 0.012), borderRadius: 99, background: "rgba(250,249,246,0.35)" }}>
            <div style={{ width: `${interpolate(g, [K.finalVideo, 700], [5, 60], clamp)}%`, height: "100%", borderRadius: 99, background: C.milk }} />
          </div>
        </div>
      )}
      {g >= K.finalVideo && (
        <div
          style={{
            position: "absolute",
            left: 280 + 520 - 56,
            top: 500 - 34,
            width: 92,
            height: 92,
            borderRadius: "50%",
            background: C.blue,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: String(sp(g, fps, K.finalVideo + 2, { damping: 10, stiffness: 220 })),
            boxShadow: "0 14px 30px rgba(52,92,255,0.3)",
          }}
        >
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke={C.milk} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5 10 17.5 19 7" />
          </svg>
        </div>
      )}

      <Cursor x={cx} y={cy} scale={cScale} opacity={cOp} variant="dark" />
    </AbsoluteFill>
  );
};
