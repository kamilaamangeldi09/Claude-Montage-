import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeIn, easeInOut, ramp, sp } from "../lib/anim";
import { C, CUES, FONT } from "../theme";

const K = CUES.question;
export const S7_START = K.slam;

const LINES = [["ЖИ", "арқылы"], ["монтаж", "жасауды"], ["үйренгің", "келе", "ме?"]];

export const S7Question: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + S7_START;

  // diagonal slam with directional motion blur
  const edge = interpolate(g, [K.slam, K.slam + 9], [1800, -900], { ...clamp, easing: ramp });
  const speed = Math.abs(
    interpolate(g + 0.5, [K.slam, K.slam + 9], [1800, -900], { ...clamp, easing: ramp }) -
      interpolate(g - 0.5, [K.slam, K.slam + 9], [1800, -900], { ...clamp, easing: ramp }),
  );
  const skew = 520;
  const clip = g < K.slam + 9 ? `polygon(${edge + skew}px 0px, 2400px 0px, 2400px 1920px, ${edge - skew}px 1920px)` : undefined;
  const blurX = Math.min(40, speed * 0.09);

  const push = interpolate(g, [K.words[0], K.exit], [0.985, 1.035], { ...clamp, easing: easeInOut });
  const qRot = interpolate(g, [K.slam, 810], [-26, 18], clamp);

  const hl = interpolate(g, [K.highlight, K.highlight + 9], [0, 1], { ...clamp, easing: ramp });
  const hlOut = interpolate(g, [K.exit - 2, K.exit + 3], [1, 0], clamp);

  let idx = 0;
  return (
    <AbsoluteFill>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id="slamBlur" x="-20%" y="0%" width="140%" height="100%">
          <feGaussianBlur stdDeviation={`${blurX} 0`} />
        </filter>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#slamBlur)" : undefined }}>
        <AbsoluteFill style={{ clipPath: clip, background: C.red, overflow: "hidden" }}>
          {/* oversized outline question mark rotating in depth */}
          <AbsoluteFill style={{ perspective: 1400 }}>
            <div
              style={{
                position: "absolute",
                right: -160,
                top: 1020,
                fontFamily: FONT,
                fontWeight: 900,
                fontSize: 1100,
                lineHeight: 1,
                color: "transparent",
                WebkitTextStroke: `3px rgba(250,249,246,0.16)`,
                transform: `rotateY(${qRot}deg) rotateZ(10deg)`,
              }}
            >
              ?
            </div>
          </AbsoluteFill>

          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
            <div
              style={{
                scale: String(push),
                fontFamily: FONT,
                fontWeight: 700,
                fontSize: 74,
                lineHeight: "96px",
                color: C.milk,
                textAlign: "center",
                letterSpacing: "-0.01em",
                translate: "0px -40px",
              }}
            >
              {LINES.map((ln, li) => (
                <div key={li} style={{ whiteSpace: "nowrap", position: "relative" }}>
                  {li === 1 && hl > 0 && (
                    <div
                      style={{
                        position: "absolute",
                        left: -10,
                        right: -10,
                        top: 8,
                        bottom: 2,
                        borderRadius: 16,
                        background: C.milk,
                        transformOrigin: "left center",
                        scale: `${hl} 1`,
                        opacity: hlOut,
                      }}
                    />
                  )}
                  {li === 1 && hl > 0 && (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        color: C.red,
                        clipPath: `inset(0 ${(1 - hl) * 100}% 0 0)`,
                        opacity: hlOut,
                        zIndex: 2,
                      }}
                    >
                      {ln.map((w) => (
                        <span key={w} style={{ display: "inline-block", margin: "0 0.12em" }}>
                          {w}
                        </span>
                      ))}
                    </div>
                  )}
                  {ln.map((w) => {
                    const i = idx++;
                    const at = K.words[i];
                    const s = sp(g, fps, at, { damping: 15, stiffness: 190 });
                    const ex = interpolate(g, [K.exit + i * 1.1, K.exit + 6 + i * 1.1], [0, 1], { ...clamp, easing: easeIn });
                    return (
                      <span key={w} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", margin: "0 0.12em", perspective: 600 }}>
                        <span
                          style={{
                            display: "inline-block",
                            transform: `translateY(${(1 - s) * 100 - ex * 105}%) rotateX(${(1 - s) * -70}deg)`,
                            transformOrigin: "50% 100%",
                          }}
                        >
                          {w}
                        </span>
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
