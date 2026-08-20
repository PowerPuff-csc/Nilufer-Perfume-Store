import { useEffect, useMemo, useState } from "react";
import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";

const SIZE = { width: 512, height: 704 };

const drawLabel = (look) => {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }

  ctx.fillStyle = look.labelBg;
  ctx.fillRect(0, 0, SIZE.width, SIZE.height);

  ctx.strokeStyle = look.labelMeta;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, SIZE.width - 56, SIZE.height - 56);
  ctx.globalAlpha = 1;

  ctx.fillStyle = look.labelMeta;
  ctx.textAlign = "center";
  ctx.letterSpacing = "10px";
  ctx.font = "500 22px Manrope, Arial, sans-serif";
  ctx.fillText("NİLÜFER", SIZE.width / 2, 168);

  ctx.beginPath();
  ctx.moveTo(170, 198);
  ctx.lineTo(342, 198);
  ctx.strokeStyle = look.labelMeta;
  ctx.lineWidth = 1;
  ctx.stroke();

  const name = String(look.name || "").toUpperCase();
  ctx.fillStyle = look.labelInk;
  ctx.letterSpacing = "4px";
  ctx.font = 'italic 500 48px "Cormorant Garamond", "Palatino Linotype", serif';
  ctx.fillText(name, SIZE.width / 2, 360);

  ctx.fillStyle = look.labelMeta;
  ctx.letterSpacing = "8px";
  ctx.font = "500 16px Manrope, Arial, sans-serif";
  ctx.fillText("EAU DE PARFUM", SIZE.width / 2, 520);

  return canvas;
};

export default function BottleLabel({ look, material }) {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    const redraw = () => {
      if (active) {
        setVersion((current) => current + 1);
      }
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(redraw);
    }

    return () => {
      active = false;
    };
  }, [look.name, look.labelBg, look.labelInk]);

  const texture = useMemo(() => {
    const canvas = drawLabel(look);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.minFilter = LinearFilter;
    map.magFilter = LinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
    // version forces a redraw after web fonts resolve
  }, [look, version]);

  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );

  useEffect(() => {
    if (!material) {
      return;
    }
    material.map = texture;
    material.needsUpdate = true;
  }, [material, texture]);

  if (!material) {
    return null;
  }

  return (
    <mesh
      material={material}
      position={[0, 0.08, 0.455]}
      renderOrder={2}
    >
      <planeGeometry args={[0.36, 0.5]} />
    </mesh>
  );
}
