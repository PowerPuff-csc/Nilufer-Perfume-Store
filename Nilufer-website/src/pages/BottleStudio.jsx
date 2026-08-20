import { useMemo } from "react";
import BottleRig from "../components/three/BottleRig";
import NiluferBottle3D from "../components/three/NiluferBottle3D";
import NiluferBottleCanvas, {
  getDeviceProfile,
} from "../components/three/NiluferBottleCanvas";
import { FRAGRANCE_VARIANTS } from "../components/three/bottleMaterials";
import usePrefersReducedMotion from "../hooks/usePrefersReducedMotion";

const KEYS = ["bella-donna", "eterna", "nerolli", "amaranta"];

export default function BottleStudio() {
  const reduced = usePrefersReducedMotion();
  const profile = useMemo(() => getDeviceProfile(), []);
  const lineup = useMemo(
    () => KEYS.map((key) => FRAGRANCE_VARIANTS[key]),
    [],
  );
  const gap = profile.mobile ? 1.28 : 1.72;

  return (
    <main className="bottle-studio">
      <header className="bottle-studio-copy">
        <p className="eyebrow">Development · Bottle studio</p>
        <h1>NİLÜFER bottles</h1>
        <p className="lead">
          Shared procedural glass, one canvas. Only liquid, gold, label and
          cap materials change between expressions.
        </p>
      </header>

      <NiluferBottleCanvas
        className="bottle-studio-canvas"
        cameraPosition={[0, 0.22, profile.mobile ? 12.4 : 8.4]}
        fov={profile.mobile ? 36 : 32}
        interactive={false}
        idle={!reduced}
        reduced={reduced}
        shadow
        shadowScale={profile.mobile ? 10 : 14}
      >
        {lineup.map((item, index) => (
          <group key={item.key} position={[(index - 1.5) * gap, 0, 0]}>
            <BottleRig
              reduced={reduced}
              interactive={false}
              idle={!reduced}
              idlePhase={index * 0.9}
            >
              <NiluferBottle3D
                fragrance={item.key}
                compact={profile.mobile}
              />
            </BottleRig>
          </group>
        ))}
      </NiluferBottleCanvas>

      <ul className="bottle-studio-captions">
        {lineup.map((item) => (
          <li key={item.key}>
            <small>NİLÜFER</small>
            <strong>{item.name}</strong>
            <span>{item.line}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
