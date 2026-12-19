"use client";

import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useEffect, useState } from "react";
import * as THREE from "three";
import { DECOR_BY_ID } from "@/lib/catalog";
import { placementFor } from "@/lib/placement";
import { TIERS, TREE_CENTER_Y } from "@/lib/tree-geometry";
import type { Placement, Vec3 } from "@/lib/types";
import { DecorModel, LightsRing } from "./decor-models";

export interface EditBindings {
  armedDecorId: string | null;
  selectedUid: string | null;
  onPlace: (decorId: string, position: Vec3) => void;
  onSelect: (uid: string | null) => void;
}

interface TreeCanvasProps {
  placements: Placement[];
  /** Pass to make the scene editable (playground). Omit for the read-only viewer and hero. */
  edit?: EditBindings;
  autoRotate?: boolean;
  /** Allow orbit/zoom. The hero turns this off so the page can scroll. */
  controls?: boolean;
  /** Skip the sky colour and bloom so the page behind shows through (landing hero). */
  transparent?: boolean;
  cameraPosition?: Vec3;
  className?: string;
}

export function TreeCanvas({
  placements,
  edit,
  autoRotate,
  controls = true,
  transparent = false,
  cameraPosition = [0, 3.2, 9.5],
  className,
}: TreeCanvasProps) {
  return (
    <Canvas
      className={className}
      dpr={[1, 2]}
      camera={{ position: cameraPosition, fov: 38 }}
      gl={{ antialias: true, alpha: transparent }}
    >
      <Scene
        placements={placements}
        edit={edit}
        autoRotate={autoRotate}
        controls={controls}
        transparent={transparent}
      />
    </Canvas>
  );
}

const TREE_GREEN = "#2f7f5c";
const TIER_SHADES = ["#27704f", "#2f7f5c", "#379069"];

function Scene({
  placements,
  edit,
  autoRotate,
  controls,
  transparent,
}: Required<Pick<TreeCanvasProps, "controls" | "transparent">> &
  Omit<TreeCanvasProps, "className" | "controls" | "transparent" | "cameraPosition">) {
  const [hover, setHover] = useState<Vec3 | null>(null);
  const armed = edit?.armedDecorId ? DECOR_BY_ID[edit.armedDecorId] : null;

  // Cursor feedback while a decoration is armed.
  useEffect(() => {
    document.body.style.cursor = "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [armed]);

  useEffect(() => {
    if (!armed) setHover(null);
  }, [armed]);

  const surfaceVec = (e: ThreeEvent<PointerEvent | MouseEvent>): [Vec3, Vec3] => {
    const n = (e.face?.normal ?? new THREE.Vector3(0, 1, 0))
      .clone()
      .transformDirection(e.object.matrixWorld);
    return [e.point.toArray() as Vec3, n.toArray() as Vec3];
  };

  const treeHandlers = edit
    ? {
        onPointerMove: (e: ThreeEvent<PointerEvent>) => {
          if (!armed) return;
          e.stopPropagation();
          const [p, n] = surfaceVec(e);
          setHover(placementFor(armed.id, p, n));
          document.body.style.cursor = "copy";
        },
        onPointerOut: () => {
          setHover(null);
          document.body.style.cursor = "";
        },
        onClick: (e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 4) return; // it was an orbit drag, not a click
          if (!armed) {
            edit.onSelect(null);
            return;
          }
          e.stopPropagation();
          const [p, n] = surfaceVec(e);
          edit.onPlace(armed.id, placementFor(armed.id, p, n));
        },
      }
    : {};

  const selected = placements.find((p) => p.uid === edit?.selectedUid);

  return (
    <>
      {!transparent && <color attach="background" args={["#0f1a33"]} />}
      {!transparent && <fog attach="fog" args={["#0f1a33", 16, 34]} />}

      {/* Night lighting: cool fill, warm key, blue rim */}
      <ambientLight intensity={0.55} color="#a9bde6" />
      <directionalLight position={[4, 7, 5]} intensity={1.5} color="#fff0d2" />
      <directionalLight position={[-6, 4, -5]} intensity={0.9} color="#6d95ff" />

      {/* Snowy hill: the top of a big sphere sunk below the origin */}
      <mesh position={[0, -14, 0]} receiveShadow raycast={() => null}>
        <sphereGeometry args={[14, 48, 32]} />
        <meshStandardMaterial color="#e3eef6" roughness={1} />
      </mesh>

      {/* Trunk */}
      <mesh position={[0, 0.3, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.22, 0.28, 0.6, 10]} />
        <meshStandardMaterial color="#5b3a26" roughness={0.9} />
      </mesh>

      {/* Tiers: low-poly flat-shaded cones. These are what the pointer raycasts against. */}
      <group {...treeHandlers}>
        {TIERS.map((t, i) => (
          <mesh key={i} position={[0, t.base + t.height / 2, 0]}>
            <coneGeometry args={[t.radius, t.height, 14, 1]} />
            <meshStandardMaterial
              color={TIER_SHADES[i] ?? TREE_GREEN}
              flatShading
              roughness={0.85}
            />
          </mesh>
        ))}
      </group>

      {/* Placed decorations */}
      {placements.map((p) => {
        const decor = DECOR_BY_ID[p.decorId];
        if (!decor) return null;
        const onClick = edit
          ? (e: ThreeEvent<MouseEvent>) => {
              if (edit.armedDecorId || e.delta > 4) return;
              e.stopPropagation();
              edit.onSelect(p.uid);
            }
          : undefined;
        return decor.kind === "lights" ? (
          <group key={p.uid} onClick={onClick}>
            <LightsRing y={p.position[1]} color={decor.color} />
          </group>
        ) : (
          <group key={p.uid} position={p.position} onClick={onClick}>
            <DecorModel decor={decor} scale={p.scale} rotation={p.rotation} />
          </group>
        );
      })}

      {/* Ghost preview under the cursor */}
      {armed && hover ? (
        armed.kind === "lights" ? (
          <LightsRing y={hover[1]} color={armed.color} ghost />
        ) : (
          <group position={hover}>
            <DecorModel decor={armed} ghost />
          </group>
        )
      ) : null}

      {/* Selection marker */}
      {selected ? (
        <mesh
          position={
            DECOR_BY_ID[selected.decorId]?.kind === "lights"
              ? [0, selected.position[1], 0]
              : selected.position
          }
          raycast={() => null}
        >
          {DECOR_BY_ID[selected.decorId]?.kind === "lights" ? (
            <torusGeometry args={[1.7, 0.03, 8, 48]} />
          ) : (
            <sphereGeometry args={[0.27, 16, 10]} />
          )}
          <meshBasicMaterial color="#f2b63c" wireframe />
        </mesh>
      ) : null}

      <Sparkles
        count={140}
        scale={[11, 7, 11]}
        position={[0, 3.2, 0]}
        size={2.4}
        speed={0.35}
        opacity={0.75}
        color="#ffffff"
      />

      <OrbitControls
        enabled={controls}
        target={[0, TREE_CENTER_Y, 0]}
        enablePan={false}
        enableDamping
        minDistance={5.5}
        maxDistance={14}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2 - 0.04}
        autoRotate={autoRotate}
        autoRotateSpeed={0.7}
      />

      {!transparent && (
        <EffectComposer multisampling={0}>
          <Bloom luminanceThreshold={1} mipmapBlur intensity={0.85} radius={0.7} />
        </EffectComposer>
      )}
    </>
  );
}
