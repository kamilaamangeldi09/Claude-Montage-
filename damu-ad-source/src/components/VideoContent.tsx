import React from "react";
import { C } from "../theme";

/**
 * Abstract "footage" for vertical-video mockups: a minimal portrait of a
 * speaker built from flat shapes (no photos, no gradients).
 * Drawn in a 520 x 924 coordinate space and scaled by the parent.
 */
export const Portrait: React.FC<{ t: number; accent?: string }> = ({ t, accent = C.red }) => {
  const breathe = Math.sin(t * 0.12) * 4;
  const sway = Math.sin(t * 0.07) * 6;
  return (
    <svg width="100%" height="100%" viewBox="0 0 520 924" preserveAspectRatio="xMidYMid slice">
      <rect width="520" height="924" fill={C.graphite} />
      <circle cx={300 + sway * 0.4} cy={300} r={170} fill={accent} />
      <g transform={`translate(${sway} ${breathe})`}>
        <circle cx="260" cy="330" r="86" fill={C.silver} />
        <path d="M70 960 C 80 650, 165 520, 260 520 C 355 520, 440 650, 450 960 Z" fill="#262626" stroke={C.silver} strokeWidth="4" />
        <path d="M222 522 L260 572 L298 522" fill="none" stroke={C.silver} strokeWidth="4" strokeLinejoin="round" />
      </g>
    </svg>
  );
};

/** Little abstract thumbnails used as timeline frames / clip cards. */
export const Thumb: React.FC<{ v: number }> = ({ v }) => {
  const k = ((v % 6) + 6) % 6;
  const variants: React.ReactNode[] = [
    <>
      <rect width="60" height="100" fill={C.milk} />
      <circle cx="30" cy="42" r="16" fill={C.red} />
    </>,
    <>
      <rect width="60" height="100" fill={C.blue} />
      <rect x="12" y="58" width="36" height="8" rx="4" fill={C.milk} />
      <circle cx="30" cy="34" r="12" fill={C.milk} />
    </>,
    <>
      <rect width="60" height="100" fill={C.silver} />
      <path d="M10 80 L30 30 L50 80 Z" fill={C.graphite} />
    </>,
    <>
      <rect width="60" height="100" fill={C.red} />
      <rect x="10" y="20" width="40" height="40" rx="10" fill={C.milk} />
    </>,
    <>
      <rect width="60" height="100" fill="#2A2A2A" />
      <circle cx="30" cy="50" r="20" fill="none" stroke={C.silver} strokeWidth="5" />
    </>,
    <>
      <rect width="60" height="100" fill={C.milk} />
      <rect x="0" y="62" width="60" height="38" fill={C.blue} />
      <circle cx="42" cy="30" r="9" fill={C.red} />
    </>,
  ];
  return (
    <svg width="100%" height="100%" viewBox="0 0 60 100" preserveAspectRatio="xMidYMid slice">
      {variants[k]}
    </svg>
  );
};
