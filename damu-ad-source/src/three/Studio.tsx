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
const roundedRectShape = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};

/** A plus sign built from two rounded bars (arm = full length, thick = bar thickness), in world units. */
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
  const geos = useMemo(() => {
    const opts = {
      depth,
      bevelEnabled: true,
      bevelThickness: depth * 0.22,
      bevelSize: thick * 0.08,
      bevelSegments: 8,
      curveSegments: 32,
    };
    const inset = thick * 0.08;
    const h = new THREE.ExtrudeGeometry(roundedRectShape(arm - inset * 2, thick - inset * 2, radius - inset), opts);
    const v = new THREE.ExtrudeGeometry(roundedRectShape(thick - inset * 2, arm - inset * 2, radius - inset), opts);
    h.translate(0, 0, -depth / 2);
    v.translate(0, 0, -depth / 2 + 0.0005);
    return [h, v];
  }, [arm, thick, radius, depth]);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        roughness: 0.42,
        clearcoat: 0.35,
        clearcoatRoughness: 0.4,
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
