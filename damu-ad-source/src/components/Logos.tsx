import React from "react";
import { C } from "../theme";

/* ------------------------------------------------------------------ *
 * Logo artwork, drawn as clean vectors.
 * NOTE: these are stylised redraws. To use official brand files, put
 * them in public/ and swap the components below.
 * ------------------------------------------------------------------ */

/** Rays of the Claude spark, shared by the 2D SVG and the 3D extrusion. */
export type Ray = { angle: number; length: number; base: number; tip: number };

export const CLAUDE_RAYS: Ray[] = (() => {
  const rays: Ray[] = [];
  const n = 12;
  // hand-tuned irregularity so the mark feels organic, not mechanical
  const lengths = [1.0, 0.82, 0.95, 0.78, 0.98, 0.86, 0.93, 0.8, 1.0, 0.84, 0.9, 0.79];
  const jitter = [0, 4, -3, 2, -2, 5, -4, 1, 3, -5, 2, -1];
  for (let i = 0; i < n; i++) {
    rays.push({
      angle: ((i * 360) / n + jitter[i] - 90) * (Math.PI / 180),
      length: lengths[i],
      base: 0.09,
      tip: 0.046,
    });
  }
  return rays;
})();

/** Path (in unit coords, centre 0,0, radius ~1) for one ray, pointing along +X. */
export const rayPathUnit = (r: Ray) => {
  const L = r.length;
  const b = r.base;
  const t = r.tip;
  // base near the centre, rounded tip
  return `M ${-0.02} ${-b} L ${L - t} ${-t} A ${t} ${t} 0 0 1 ${L - t} ${t} L ${-0.02} ${b} Z`;
};

export const ClaudeSpark2D: React.FC<{ size: number; color?: string; rotate?: number }> = ({
  size,
  color = C.claude,
  rotate = 0,
}) => {
  return (
    <svg width={size} height={size} viewBox="-1.05 -1.05 2.1 2.1" style={{ overflow: "visible" }}>
      <g transform={`rotate(${rotate})`}>
        {CLAUDE_RAYS.map((r, i) => (
          <path key={i} d={rayPathUnit(r)} fill={color} transform={`rotate(${(r.angle * 180) / Math.PI})`} />
        ))}
        <circle r={0.16} fill={color} />
      </g>
    </svg>
  );
};

/** Stylised CapCut-like app glyph (hourglass/clapper outline). 400x400 viewBox. */
export const capcutMarkSvg = (fg: string, bg: string, radius = 92) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">` +
  `<rect width="400" height="400" rx="${radius}" fill="${bg}"/>` +
  `<path d="M112 128 H288 L112 272 H288 Z" fill="none" stroke="${fg}" stroke-width="34" stroke-linejoin="round" stroke-linecap="round"/>` +
  `<path d="M200 200 L200 200" stroke="${fg}" stroke-width="2"/>` +
  `</svg>`;

export const svgDataUri = (svg: string) => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;

/** DAMU AI wordmark */
export const DamuLogo: React.FC<{ height?: number; color?: string; accent?: string }> = ({
  height = 46,
  color = C.graphite,
  accent = C.red,
}) => {
  const fs = height * 0.78;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: height * 0.28, height }}>
      <div
        style={{
          width: height * 0.78,
          height: height * 0.78,
          borderRadius: height * 0.22,
          background: accent,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: height * 0.26, height: height * 0.26, borderRadius: "50%", background: C.milk }} />
      </div>
      <div
        style={{
          fontFamily: "Montserrat",
          fontWeight: 800,
          fontSize: fs,
          letterSpacing: "0.16em",
          color,
          lineHeight: 1,
        }}
      >
        DAMU
      </div>
      <div style={{ width: 2, height: height * 0.7, background: C.silver }} />
      <div
        style={{
          fontFamily: "Montserrat",
          fontWeight: 800,
          fontSize: fs,
          letterSpacing: "0.08em",
          color: accent,
          lineHeight: 1,
        }}
      >
        AI
      </div>
    </div>
  );
};
