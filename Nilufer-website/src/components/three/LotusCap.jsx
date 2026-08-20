import { memo, useMemo } from "react";
import { getBottleGeometries } from "./bottleGeometry";

function LotusCap({ material, compact = false, petalCount }) {
  const geometries = getBottleGeometries(compact);
  const outerCount = petalCount || (compact ? 6 : 8);
  const innerCount = Math.max(5, outerCount - 2);

  const outerRotations = useMemo(
    () =>
      Array.from({ length: outerCount }, (_, index) => [
        0.22,
        (index / outerCount) * Math.PI * 2,
        0,
      ]),
    [outerCount],
  );

  const innerRotations = useMemo(
    () =>
      Array.from({ length: innerCount }, (_, index) => [
        0.08,
        (index / innerCount) * Math.PI * 2 + Math.PI / innerCount,
        0,
      ]),
    [innerCount],
  );

  return (
    <group position={[0, 1.28, 0]}>
      {outerRotations.map((rotation, index) => (
        <mesh
          key={`outer-${index}`}
          geometry={geometries.outerPetal}
          material={material}
          rotation={rotation}
          castShadow={false}
        />
      ))}
      {innerRotations.map((rotation, index) => (
        <mesh
          key={`inner-${index}`}
          geometry={geometries.innerPetal}
          material={material}
          rotation={rotation}
          scale={0.86}
          position={[0, 0.05, 0]}
        />
      ))}
      <mesh material={material} position={[0, 0.08, 0]} scale={[1, 0.62, 1]}>
        <sphereGeometry args={[0.07, compact ? 10 : 14, compact ? 8 : 10]} />
      </mesh>
    </group>
  );
}

export default memo(LotusCap);
