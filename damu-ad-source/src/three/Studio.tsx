import { useThree } from "@react-three/fiber";
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CLAUDE_RAYS } from "../components/Logos";

/**
 * Procedural studio reflections (no HDRI download needed).
 * Must be rendered inside <ThreeCanvas>.
 */
export const StudioEnv: React.FC<{ intensity?: number }> = ({ intensity = 1 }) => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    pmrem.dispose();
  }, [gl, scene, intensity]);
  return null;
};

/** Camera with a narrow FOV for a product-shot look. 1 world unit ~= PX px at z=0. */
export const CAM_Z = 10;
export const FOV = 30;
export const PX = 1920 / (2 * CAM_Z * Math.tan((FOV / 2) * (Math.PI / 180)));
export const px2u = (px: number) => px / PX;

/* ----------------------------------------------------------- Claude spark */
const rayShape = (length: number, base: number, tip: number) => {
  const s = new THREE.Shape();
  s.moveTo(-0.02, -base);
  s.lineTo(length - tip, -tip);
  s.absarc(length - tip, 0, tip, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-0.02, base);
  s.closePath();
  return s;
};

export const useClaudeGeometry = () =>
  useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (const r of CLAUDE_RAYS) {
      const g = new THREE.ExtrudeGeometry(rayShape(r.length, r.base, r.tip), {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.028,
        bevelSegments: 5,
        curveSegments: 24,
      });
      g.translate(0, 0, -0.08);
      g.rotateZ(-r.angle);
      geos.push(g);
    }
    const hub = new THREE.CylinderGeometry(0.17, 0.17, 0.2, 48);
    hub.rotateX(Math.PI / 2);
    geos.push(hub);
    return geos;
  }, []);

export const ClaudeSpark3D: React.FC<{
  scale: number;
  rotation: [number, number, number];
  position?: [number, number, number];
  color?: string;
}> = ({ scale, rotation, position = [0, 0, 0], color = "#D97757" }) => {
  const geos = useClaudeGeometry();
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        roughness: 0.32,
        metalness: 0.0,
        clearcoat: 0.8,
        clearcoatRoughness: 0.18,
        sheen: 0.3,
      }),
    [color],
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} />
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ plus */
/** Closed outline with every corner filleted (works for convex and concave corners). */
const roundedPolygon = (pts: [number, number][], radii: number[]) => {
  const s = new THREE.Shape();
  const n = pts.length;
  const cut = (i: number) => {
    const p = pts[i];
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const r = radii[i];
    const d1 = Math.hypot(prev[0] - p[0], prev[1] - p[1]);
    const d2 = Math.hypot(next[0] - p[0], next[1] - p[1]);
    const a: [number, number] = [p[0] + ((prev[0] - p[0]) / d1) * r, p[1] + ((prev[1] - p[1]) / d1) * r];
    const b: [number, number] = [p[0] + ((next[0] - p[0]) / d2) * r, p[1] + ((next[1] - p[1]) / d2) * r];
    return { a, b, p };
  };
  const c0 = cut(0);
  s.moveTo(c0.b[0], c0.b[1]);
  for (let k = 1; k <= n; k++) {
    const c = cut(k % n);
    s.lineTo(c.a[0], c.a[1]);
    s.quadraticCurveTo(c.p[0], c.p[1], c.b[0], c.b[1]);
  }
  return s;
};

/** A plus sign extruded from ONE outline (no seams), in world units. */
export const Plus3D: React.FC<{
  arm: number;
  thick: number;
  radius: number;
  depth: number;
  rotation: [number, number, number];
  scale?: [number, number, number];
  position?: [number, number, number];
  color: string;
}> = ({ arm, thick, radius, depth, rotation, scale = [1, 1, 1], position = [0, 0, 0], color }) => {
  const geo = useMemo(() => {
    const bevel = thick * 0.07;
    const A = arm / 2 - bevel;
    const T = thick / 2 - bevel;
    const pts: [number, number][] = [
      [-T, A], [T, A], [T, T], [A, T], [A, -T], [T, -T],
      [T, -A], [-T, -A], [-T, -T], [-A, -T], [-A, T], [-T, T],
    ];
    const ro = Math.min(radius, T * 0.95);
    const ri = ro * 0.35;
    const radii = pts.map((_, i) => (i % 3 === 2 ? ri : ro));
    const g = new THREE.ExtrudeGeometry(roundedPolygon(pts, radii), {
      depth,
      bevelEnabled: true,
      bevelThickness: depth * 0.2,
      bevelSize: bevel,
      bevelSegments: 10,
      curveSegments: 24,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  }, [arm, thick, radius, depth]);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.42,
        roughness: 0.45,
        clearcoat: 0.3,
        clearcoatRoughness: 0.45,
      }),
    [color],
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={mat} />
    </group>
  );
};
