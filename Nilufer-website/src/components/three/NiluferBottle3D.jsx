import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { MathUtils } from "three";
import BottleLabel from "./BottleLabel";
import LotusCap from "./LotusCap";
import { getBottleGeometries } from "./bottleGeometry";
import {
  applyBottleAppearance,
  createBottleMaterials,
  disposeBottleMaterials,
  resolveBottleAppearance,
} from "./bottleMaterials";

const NiluferBottle3D = forwardRef(function NiluferBottle3D(
  {
    fragrance = "bella-donna",
    liquidColor,
    labelText,
    labelColor,
    accentColor,
    capColor,
    labelTone,
    richness = 0.78,
    compact = false,
    darkGlass = false,
    petalCount,
  },
  ref,
) {
  const liquidRef = useRef();
  const geometries = getBottleGeometries(compact);
  const look = useMemo(
    () =>
      resolveBottleAppearance({
        fragrance,
        liquidColor,
        labelText,
        labelColor,
        accentColor,
        capColor,
        labelTone,
      }),
    [
      fragrance,
      liquidColor,
      labelText,
      labelColor,
      accentColor,
      capColor,
      labelTone,
    ],
  );

  const materials = useMemo(
    () => createBottleMaterials(compact, darkGlass),
    [compact, darkGlass],
  );

  useLayoutEffect(() => {
    applyBottleAppearance(materials, look);
  }, [materials, look]);

  useEffect(
    () => () => {
      disposeBottleMaterials(materials);
    },
    [materials],
  );

  useLayoutEffect(() => {
    if (!liquidRef.current) {
      return;
    }
    const fill = MathUtils.clamp(0.72 + richness * 0.22, 0.72, 0.96);
    liquidRef.current.scale.set(1, fill, 1);
    liquidRef.current.position.y = -0.02 + (1 - fill) * -0.12;
  }, [richness]);

  return (
    <group ref={ref} name={`nilufer-bottle-${look.key}`}>
      <mesh geometry={geometries.glass} material={materials.glass} />

      <mesh
        ref={liquidRef}
        geometry={geometries.liquid}
        material={materials.liquid}
      />

      <mesh material={materials.glass} position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.148, 0.155, 0.22, compact ? 16 : 24]} />
      </mesh>

      <mesh material={materials.gold} position={[0, 1.24, 0]}>
        <cylinderGeometry args={[0.178, 0.168, 0.07, compact ? 20 : 28]} />
      </mesh>
      <mesh material={materials.gold} position={[0, 1.205, 0]}>
        <torusGeometry args={[0.172, 0.012, 8, compact ? 20 : 28]} />
      </mesh>

      <LotusCap
        material={materials.cap}
        compact={compact}
        petalCount={petalCount}
      />

      <mesh material={materials.gold} position={[0, 1.33, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.04, 10]} />
      </mesh>

      <BottleLabel look={look} material={materials.label} />
    </group>
  );
});

export default NiluferBottle3D;
