import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils } from "three";

const toRad = (deg) => (deg * Math.PI) / 180;

export default function BottleRig({
  reduced = false,
  interactive = false,
  idle = true,
  idlePhase = 0,
  phase = "compose",
  children,
}) {
  const group = useRef();
  const pointer = useRef({ x: 0, y: 0 });
  const reveal = useRef(0);
  const { gl } = useThree();

  useEffect(() => {
    if (!interactive || reduced) {
      pointer.current.x = 0;
      pointer.current.y = 0;
      return undefined;
    }

    const onMove = (event) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      pointer.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };

    const onLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };

    const node = gl.domElement;
    node.addEventListener("pointermove", onMove, { passive: true });
    node.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, [gl, interactive, reduced]);

  useFrame((state, delta) => {
    if (!group.current) {
      return;
    }

    const time = state.clock.elapsedTime;
    const targetReveal = phase === "reveal" ? 1 : 0;
    reveal.current = MathUtils.lerp(
      reveal.current,
      targetReveal,
      1 - Math.pow(0.08, delta * 60),
    );

    const float = reduced || !idle ? 0 : Math.sin(time * 0.55 + idlePhase) * 0.028;
    const maxY = reduced || !interactive ? 0 : toRad(10);
    const maxX = reduced || !interactive ? 0 : toRad(4);

    group.current.position.y = MathUtils.lerp(
      group.current.position.y,
      float,
      0.08,
    );
    group.current.rotation.y = MathUtils.lerp(
      group.current.rotation.y,
      pointer.current.x * maxY + reveal.current * toRad(18),
      0.06,
    );
    group.current.rotation.x = MathUtils.lerp(
      group.current.rotation.x,
      -pointer.current.y * maxX,
      0.06,
    );
    const scale = 1 + reveal.current * 0.12;
    group.current.scale.setScalar(
      MathUtils.lerp(group.current.scale.x || 1, scale, 0.06),
    );
  });

  return <group ref={group}>{children}</group>;
}
