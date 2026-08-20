import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useMemo, useState } from "react";
import { ACESFilmicToneMapping, BackSide, SRGBColorSpace } from "three";
import BottleErrorBoundary from "./BottleErrorBoundary";
import BottleFallback from "./BottleFallback";
import BottleLoader from "./BottleLoader";
import BottleRig from "./BottleRig";
import NiluferBottle3D from "./NiluferBottle3D";
import { FRAGRANCE_VARIANTS } from "./bottleMaterials";

export const isWebGLAvailable = () => {
  if (typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl"),
    );
  } catch {
    return false;
  }
};

export const getDeviceProfile = () => {
  if (typeof window === "undefined") {
    return { mobile: false, interactive: true, dpr: [1, 1.75] };
  }
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  return {
    mobile: mobile || coarse,
    interactive: !mobile && !coarse,
    dpr: mobile || coarse ? [1, 1.2] : [1, 1.75],
  };
};

function StudioLights({ compact, darkStudio = false }) {
  return (
    <>
      <ambientLight
        intensity={darkStudio ? 0.16 : 0.42}
        color={darkStudio ? "#c4b09a" : "#f4eee6"}
      />
      <directionalLight
        position={[2.6, 3.4, 2.4]}
        intensity={darkStudio ? 1.55 : 1.15}
        color="#fff6ea"
      />
      <directionalLight
        position={[-2.8, 0.8, 1.4]}
        intensity={darkStudio ? 0.55 : 0.32}
        color={darkStudio ? "#8a5a48" : "#d8c4b0"}
      />
      <directionalLight
        position={[0.2, 1.8, -2.8]}
        intensity={darkStudio ? 1.05 : 0.55}
        color={darkStudio ? "#f0d4b0" : "#fff8f2"}
      />
      <spotLight
        position={[0.4, 4.2, 2.2]}
        angle={0.38}
        penumbra={0.7}
        intensity={darkStudio ? 2.4 : 0}
        color="#ffe8c8"
      />
      <Environment background={false} resolution={compact ? 128 : 256}>
        <mesh>
          <sphereGeometry args={[14, 20, 16]} />
          <meshBasicMaterial
            color={darkStudio ? "#16100d" : "#d8cfc2"}
            side={BackSide}
          />
        </mesh>
        <Lightformer
          intensity={darkStudio ? 3.2 : 2.1}
          position={[0, 4.2, 1.4]}
          scale={[10, 1.4, 1]}
          color="#fff6ea"
        />
        <Lightformer
          intensity={darkStudio ? 1.4 : 0.7}
          position={[-4, 1.2, -1.6]}
          scale={[5, 5, 1]}
          color={darkStudio ? "#6a4030" : "#d4c4b0"}
        />
        <Lightformer
          intensity={darkStudio ? 2.4 : 1.15}
          position={[4.2, 2.2, 3]}
          scale={[3.2, 5, 1]}
          color="#ffffff"
        />
      </Environment>
    </>
  );
}

export default function NiluferBottleCanvas({
  fragrance = "bella-donna",
  liquidColor,
  labelText,
  labelColor,
  accentColor,
  capColor,
  labelTone,
  richness = 0.78,
  interactive = true,
  idle = true,
  reduced = false,
  className = "",
  cameraPosition = [0, 0.15, 5],
  fov = 34,
  shadow = true,
  shadowScale,
  showNameplate = false,
  phase = "compose",
  darkStudio = false,
  children,
  bottleRef,
}) {
  const profile = useMemo(() => getDeviceProfile(), []);
  const [webgl, setWebgl] = useState(() => isWebGLAvailable());
  const compact = profile.mobile;
  const canInteract = interactive && profile.interactive && !reduced;
  const look =
    FRAGRANCE_VARIANTS[fragrance] || FRAGRANCE_VARIANTS.custom;

  if (!webgl) {
    return (
      <div className={`bottle-canvas ${className}`.trim()}>
        <BottleFallback
          image={look.fallback}
          name={labelText || look.name}
        />
      </div>
    );
  }

  return (
    <div className={`bottle-canvas ${className}`.trim()}>
      <Suspense fallback={<BottleLoader />}>
        <BottleErrorBoundary
          fallback={
            <BottleFallback
              image={look.fallback}
              name={labelText || look.name}
            />
          }
        >
          <Canvas
            dpr={profile.dpr}
            camera={{ position: cameraPosition, fov }}
            gl={{
              antialias: !compact,
              alpha: true,
              powerPreference: compact ? "low-power" : "high-performance",
              toneMapping: ACESFilmicToneMapping,
              outputColorSpace: SRGBColorSpace,
            }}
            onCreated={({ gl }) => {
              gl.setClearColor(0x000000, 0);
              gl.domElement.addEventListener(
                "webglcontextlost",
                () => setWebgl(false),
                { once: true },
              );
            }}
          >
            <StudioLights compact={compact} darkStudio={darkStudio} />
            {children || (
              <group ref={bottleRef}>
                <BottleRig
                  reduced={reduced}
                  interactive={canInteract}
                  idle={idle && !reduced}
                  phase={phase}
                >
                  <NiluferBottle3D
                    fragrance={fragrance}
                    liquidColor={liquidColor}
                    labelText={labelText}
                    labelColor={labelColor}
                    accentColor={accentColor}
                    capColor={capColor}
                    labelTone={labelTone}
                    richness={richness}
                    compact={compact}
                    darkGlass={darkStudio}
                  />
                </BottleRig>
              </group>
            )}
            {shadow ? (
              <ContactShadows
                position={[0, -1.18, 0]}
                opacity={compact ? 0.28 : 0.38}
                scale={shadowScale || (compact ? 6 : 10)}
                blur={compact ? 2.8 : 2.2}
                far={2.4}
                color="#3a2a22"
                frames={compact ? 1 : Infinity}
              />
            ) : null}
          </Canvas>
        </BottleErrorBoundary>
      </Suspense>
      {showNameplate ? (
        <div className="bottle-nameplate" aria-hidden="true">
          <small>NİLÜFER</small>
          <strong>{labelText || look.name}</strong>
        </div>
      ) : null}
    </div>
  );
}
