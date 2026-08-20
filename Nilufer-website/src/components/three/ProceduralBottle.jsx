import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  MathUtils,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from "three";

export default function ProceduralBottle({
  liquid = "#9c4a5a",
  accent = "#c4a06a",
  richness = 0.62,
  reduced = false,
  compact = false,
}) {
  const liquidRef = useRef();

  const glass = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: "#f4efe6",
        roughness: 0.08,
        metalness: 0.04,
        transmission: compact || reduced ? 0 : 0.78,
        transparent: true,
        opacity: compact || reduced ? 0.34 : 0.92,
        thickness: 1.4,
        ior: 1.45,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
      }),
    [compact, reduced],
  );

  const metal = useMemo(
    () =>
      new MeshStandardMaterial({
        color: new Color(accent),
        metalness: 0.92,
        roughness: 0.22,
      }),
    [accent],
  );

  const juice = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: new Color(liquid),
        roughness: 0.28,
        metalness: 0.04,
        transparent: true,
        opacity: 0.78,
        transmission: 0.12,
      }),
    [liquid],
  );

  useEffect(
    () => () => {
      glass.dispose();
      metal.dispose();
      juice.dispose();
    },
    [glass, metal, juice],
  );

  useFrame(() => {
    if (!liquidRef.current) {
      return;
    }
    const level = 0.34 + richness * 0.42;
    liquidRef.current.scale.y = MathUtils.lerp(
      liquidRef.current.scale.y || level,
      level,
      0.08,
    );
  });

  return (
    <group>
      <mesh material={metal} position={[0, 1.46, 0]}>
        <cylinderGeometry args={[0.22, 0.24, 0.22, 24]} />
      </mesh>
      <mesh material={metal} position={[0, 1.32, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.1, 24]} />
      </mesh>
      <mesh material={glass} position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.34, 24]} />
      </mesh>
      <mesh material={glass} position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.42, 0.46, 1.55, 32]} />
      </mesh>
      <mesh
        ref={liquidRef}
        material={juice}
        position={[0, -0.18, 0]}
        scale={[0.86, 0.62, 0.86]}
      >
        <cylinderGeometry args={[0.38, 0.42, 1.22, 32]} />
      </mesh>
      <mesh material={glass} position={[0, -0.62, 0]}>
        <cylinderGeometry args={[0.46, 0.44, 0.12, 32]} />
      </mesh>
    </group>
  );
}
