import React from "react";
import { C } from "../theme";

/**
 * Clean macOS-style pointer. (x, y) is the tip of the arrow.
 */
export const Cursor: React.FC<{
  x: number;
  y: number;
  scale?: number;
  opacity?: number;
  variant?: "light" | "dark";
  size?: number;
}> = ({ x, y, scale = 1, opacity = 1, variant = "light", size = 64 }) => {
  const fill = variant === "light" ? C.milk : C.graphite;
  const stroke = variant === "light" ? C.graphite : C.milk;
  return (
    <svg
      width={size}
      height={size * 1.4}
      viewBox="0 0 20 28"
      style={{
        position: "absolute",
        left: x,
        top: y,
        overflow: "visible",
        transformOrigin: "0 0",
        scale: String(scale),
        opacity,
        translate: "-2px -1px",
        filter: "drop-shadow(0px 6px 10px rgba(20,20,20,0.18))",
      }}
    >
      <path
        d="M1.5 1.5 L1.5 21.5 L6.6 16.9 L10.1 25.2 L13.6 23.7 L10.2 15.6 L17.2 15.6 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  );
};
