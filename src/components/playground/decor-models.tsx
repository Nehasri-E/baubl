"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { radiusAt } from "@/lib/tree-geometry";
import type { DecorItem } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Lazily-built shared geometry/textures (client only: no module-level */
/* DOM access, so SSR importing this file is safe).                    */
/* ------------------------------------------------------------------ */

let starGeo: THREE.ExtrudeGeometry | null = null;
function getStarGeometry() {
  if (starGeo) return starGeo;
  const shape = new THREE.Shape();
  const spikes = 5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 0.3 : 0.13;
    const a = (i / (spikes * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  starGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  starGeo.translate(0, 0.28, -0.035);
  return starGeo;
}

let caneGeo: THREE.TubeGeometry | null = null;
function getCaneGeometry() {
  if (caneGeo) return caneGeo;
  // straight shaft that curls over into a hook
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.07, -0.4, 0),
      new THREE.Vector3(0.07, -0.05, 0),
      new THREE.Vector3(0.06, 0.04, 0),
      new THREE.Vector3(0.0, 0.09, 0),
      new THREE.Vector3(-0.06, 0.04, 0),
      new THREE.Vector3(-0.07, -0.03, 0),
    ],
    false,
    "catmullrom",
    0.5,
  );
  caneGeo = new THREE.TubeGeometry(curve, 48, 0.022, 8, false);
  return caneGeo;
}

let caneTex: THREE.CanvasTexture | null = null;
function getCaneTexture() {
  if (caneTex) return caneTex;
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fbfdfd";
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = "#c8283f";
  for (let x = -32; x < 64; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 8, 0);
    ctx.lineTo(x + 8 + 32, 32);
    ctx.lineTo(x + 32, 32);
    ctx.closePath();
    ctx.fill();
  }
  caneTex = new THREE.CanvasTexture(c);
  caneTex.wrapS = THREE.RepeatWrapping;
  caneTex.repeat.set(5, 1);
  caneTex.colorSpace = THREE.SRGBColorSpace;
  return caneTex;
}

let bellGeo: THREE.LatheGeometry | null = null;
function getBellGeometry() {
  if (bellGeo) return bellGeo;
  const profile = [
    [0.12, 0.0],
    [0.12, 0.012],
    [0.1, 0.05],
    [0.08, 0.11],
    [0.055, 0.17],
    [0.02, 0.2],
    [0.0, 0.2],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  bellGeo = new THREE.LatheGeometry(profile, 20);
  return bellGeo;
}

/* ------------------------------------------------------------------ */

interface ModelProps {
  decor: DecorItem;
  scale?: number;
  rotation?: number;
  /** Semi-transparent, non-interactive preview that follows the cursor. */
  ghost?: boolean;
}

/** Common material props; ghosts are see-through and never block the pointer. */
function useGhost(ghost?: boolean) {
  return useMemo(
    () => ({
      mat: ghost
        ? ({ transparent: true, opacity: 0.55, depthWrite: false } as const)
        : ({} as const),
      mesh: ghost ? { raycast: () => null } : {},
    }),
    [ghost],
  );
}

export function DecorModel({ decor, scale = 1, rotation = 0, ghost }: ModelProps) {
  switch (decor.kind) {
    case "star":
      return <Star decor={decor} scale={scale} rotation={rotation} ghost={ghost} />;
    case "bauble":
      return <Bauble decor={decor} scale={scale} rotation={rotation} ghost={ghost} />;
    case "candycane":
      return <Candycane decor={decor} scale={scale} rotation={rotation} ghost={ghost} />;
    case "gift":
      return <Gift decor={decor} scale={scale} rotation={rotation} ghost={ghost} />;
    case "bell":
      return <Bell decor={decor} scale={scale} rotation={rotation} ghost={ghost} />;
    default:
      return null;
  }
}

function Star({ decor, scale = 1, ghost }: ModelProps) {
  const g = useGhost(ghost);
  return (
    <group scale={scale}>
      <mesh geometry={getStarGeometry()} {...g.mesh}>
        <meshStandardMaterial
          color={decor.color}
          emissive={decor.color}
          emissiveIntensity={1.6}
          toneMapped={false}
          metalness={0.4}
          roughness={0.35}
          {...g.mat}
        />
      </mesh>
    </group>
  );
}

function Bauble({ decor, scale = 1, rotation = 0, ghost }: ModelProps) {
  const g = useGhost(ghost);
  return (
    <group scale={scale} rotation={[0, rotation, 0]}>
      <mesh {...g.mesh}>
        <sphereGeometry args={[0.16, 24, 16]} />
        <meshStandardMaterial color={decor.color} metalness={0.7} roughness={0.22} {...g.mat} />
      </mesh>
      <mesh position={[0, 0.17, 0]} {...g.mesh}>
        <cylinderGeometry args={[0.04, 0.05, 0.05, 10]} />
        <meshStandardMaterial color="#d9a437" metalness={0.9} roughness={0.3} {...g.mat} />
      </mesh>
    </group>
  );
}

function Candycane({ scale = 1, rotation = 0, ghost }: ModelProps) {
  const g = useGhost(ghost);
  return (
    <group scale={scale} rotation={[0, rotation, 0]}>
      <mesh geometry={getCaneGeometry()} {...g.mesh}>
        <meshStandardMaterial map={getCaneTexture()} roughness={0.35} {...g.mat} />
      </mesh>
    </group>
  );
}

function Gift({ decor, scale = 1, rotation = 0, ghost }: ModelProps) {
  const g = useGhost(ghost);
  return (
    <group scale={scale} rotation={[0, rotation, 0]} position={[0, -0.12, 0]}>
      <mesh {...g.mesh}>
        <boxGeometry args={[0.2, 0.2, 0.2]} />
        <meshStandardMaterial color={decor.color} roughness={0.6} {...g.mat} />
      </mesh>
      <mesh {...g.mesh}>
        <boxGeometry args={[0.215, 0.04, 0.215]} />
        <meshStandardMaterial color="#f2b63c" metalness={0.5} roughness={0.4} {...g.mat} />
      </mesh>
      <mesh {...g.mesh}>
        <boxGeometry args={[0.04, 0.215, 0.215]} />
        <meshStandardMaterial color="#f2b63c" metalness={0.5} roughness={0.4} {...g.mat} />
      </mesh>
      <mesh position={[0, 0.12, 0]} {...g.mesh}>
        <sphereGeometry args={[0.035, 10, 8]} />
        <meshStandardMaterial color="#f2b63c" metalness={0.5} roughness={0.4} {...g.mat} />
      </mesh>
    </group>
  );
}

function Bell({ decor, scale = 1, rotation = 0, ghost }: ModelProps) {
  const g = useGhost(ghost);
  return (
    <group scale={scale} rotation={[0, rotation, 0]} position={[0, -0.2, 0]}>
      <mesh geometry={getBellGeometry()} {...g.mesh}>
        <meshStandardMaterial
          color={decor.color}
          metalness={0.85}
          roughness={0.28}
          side={THREE.DoubleSide}
          {...g.mat}
        />
      </mesh>
      <mesh position={[0, 0.0, 0]} {...g.mesh}>
        <sphereGeometry args={[0.03, 10, 8]} />
        <meshStandardMaterial color="#b8861f" metalness={0.8} roughness={0.4} {...g.mat} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Fairy lights: a garland ring around the tree at height y            */
/* ------------------------------------------------------------------ */

export function LightsRing({ y, color, ghost }: { y: number; color: string; ghost?: boolean }) {
  // Two shared materials (even/odd bulbs) so we can twinkle without per-bulb state.
  const mats = useMemo(() => {
    const make = () =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: 2.2,
        toneMapped: false,
        transparent: !!ghost,
        opacity: ghost ? 0.5 : 1,
        depthWrite: !ghost,
      });
    return [make(), make()] as const;
  }, [color, ghost]);

  const { bulbs, wire } = useMemo(() => {
    const base = radiusAt(y) + 0.06;
    const count = Math.max(8, Math.round((Math.PI * 2 * base) / 0.3));
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      // garland sag: height wobbles, radius follows the cone at that height
      const yy = y + Math.sin(a * 3) * 0.09;
      const r = Math.max(0.1, radiusAt(yy) + 0.06);
      points.push(new THREE.Vector3(Math.cos(a) * r, yy, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(points, true);
    return { bulbs: points, wire: new THREE.TubeGeometry(curve, count * 4, 0.008, 5, true) };
  }, [y]);

  useFrame(({ clock }) => {
    if (ghost) return;
    const t = clock.elapsedTime;
    const [even, odd] = mats;
    /* eslint-disable react-hooks/immutability -- per-frame animation of three.js materials */
    even.emissiveIntensity = 2.2 + Math.sin(t * 2.1) * 0.9;
    odd.emissiveIntensity = 2.2 + Math.cos(t * 2.1) * 0.9;
    /* eslint-enable react-hooks/immutability */
  });

  const raycast = ghost ? { raycast: () => null } : {};

  return (
    <group>
      <mesh geometry={wire} {...raycast}>
        <meshStandardMaterial
          color="#1c3b2e"
          roughness={0.8}
          transparent={!!ghost}
          opacity={ghost ? 0.5 : 1}
          depthWrite={!ghost}
        />
      </mesh>
      {bulbs.map((p, i) => (
        <mesh key={i} position={p} material={mats[i % 2]} {...raycast}>
          <sphereGeometry args={[0.05, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}
