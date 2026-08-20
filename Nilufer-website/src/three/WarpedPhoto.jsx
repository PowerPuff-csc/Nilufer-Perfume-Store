/* eslint-disable react/no-unknown-property */
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { SRGBColorSpace, TextureLoader, Vector2 } from "three";

const vertexShader = `
uniform float uTime;
uniform vec2 uMouse;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;
  float dist = distance(uv, uMouse);
  float ripple = sin(dist * 10.0 - uTime * 0.45) * 0.012;
  pos.z += ripple * (1.0 - smoothstep(0.0, 0.7, dist));
  pos.z += sin(pos.x * 1.4 + uTime * 0.18) * 0.008;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const fragmentShader = `
uniform sampler2D uTexture;
uniform float uTime;
uniform vec2 uMouse;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float dist = distance(uv, uMouse);
  float falloff = 1.0 - smoothstep(0.0, 0.7, dist);
  uv += 0.004 * sin(dist * 12.0 - uTime * 0.4) * falloff;
  vec4 color = texture2D(uTexture, uv);
  color.rgb = pow(color.rgb, vec3(0.86));
  color.rgb *= 1.32;
  color.rgb += vec3(0.06, 0.045, 0.028);
  gl_FragColor = color;
}
`;

function WarpedPlane({ src }) {
  const meshRef = useRef();
  const texture = useLoader(TextureLoader, src);
  const { viewport } = useThree();
  const mouse = useRef(new Vector2(0.72, 0.58));
  const target = useRef(new Vector2(0.72, 0.58));

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new Vector2(0.72, 0.58) },
      uTexture: { value: texture },
    }),
    [texture],
  );

  useEffect(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
  }, [texture]);

  useEffect(() => {
    const onMove = (event) => {
      target.current.set(
        event.clientX / window.innerWidth,
        1 - event.clientY / window.innerHeight,
      );
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useFrame((_, delta) => {
    uniforms.uTime.value += delta * 0.55;
    mouse.current.lerp(target.current, 0.025);
    uniforms.uMouse.value.copy(mouse.current);
  });

  const image = texture.image;
  const imageAspect = image?.width && image?.height ? image.width / image.height : 16 / 9;
  const viewAspect = viewport.width / viewport.height;
  const scale =
    viewAspect > imageAspect
      ? [viewport.width * 1.08, (viewport.width * 1.08) / imageAspect, 1]
      : [viewport.height * 1.08 * imageAspect, viewport.height * 1.08, 1];

  return (
    <mesh ref={meshRef} scale={scale}>
      <planeGeometry args={[1, 1, 24, 24]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
}

export default function WarpedPhoto({ src }) {
  const wrapRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) {
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="story-warp" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={visible && !reduceMotion ? "always" : "never"}
        gl={{ alpha: true, antialias: true }}
        camera={{ position: [0, 0, 1.15], fov: 50 }}
      >
        <Suspense fallback={null}>
          <WarpedPlane src={src} />
        </Suspense>
      </Canvas>
    </div>
  );
}
