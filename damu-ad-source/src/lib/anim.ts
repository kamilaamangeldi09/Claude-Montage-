import { Easing, interpolate, spring } from "remotion";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Premium "expo out" — fast start, long soft landing */
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
/** Smooth in-out for camera moves */
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
/** Speed ramp: slow -> very fast -> slow */
export const ramp = Easing.bezier(0.85, 0, 0.15, 1);
/** Accelerate into a cut */
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);

export const lerp = (
  frame: number,
  input: number[],
  output: number[],
  easing: (t: number) => number = easeOut,
) => interpolate(frame, input, output, { ...clamp, easing });

export const sp = (
  frame: number,
  fps: number,
  delay = 0,
  config: { damping?: number; stiffness?: number; mass?: number } = {},
  durationInFrames?: number,
) =>
  spring({
    frame: frame - delay,
    fps,
    config: { damping: 14, stiffness: 160, mass: 0.8, ...config },
    durationInFrames,
  });

/** deterministic pseudo random in [0,1) */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** velocity-based blur amount for soft motion blur */
export const velocityBlur = (f: (t: number) => number, frame: number, k = 0.35, max = 14) =>
  Math.min(max, Math.abs(f(frame + 0.5) - f(frame - 0.5)) * k);
