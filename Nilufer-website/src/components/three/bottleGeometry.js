import {
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  Vector2,
  Vector3,
} from "three";

const cache = new Map();

const toPoints = (pairs) => pairs.map(([x, y]) => new Vector2(x, y));

const OUTER_PROFILE = [
  [0.001, -1.1],
  [0.34, -1.1],
  [0.41, -1.05],
  [0.45, -0.92],
  [0.49, -0.58],
  [0.505, -0.22],
  [0.49, 0.12],
  [0.45, 0.42],
  [0.36, 0.72],
  [0.22, 0.92],
  [0.155, 1.04],
  [0.148, 1.18],
  [0.168, 1.22],
];

const LIQUID_PROFILE = [
  [0.001, -0.76],
  [0.3, -0.76],
  [0.37, -0.58],
  [0.4, -0.28],
  [0.392, 0.04],
  [0.35, 0.34],
  [0.26, 0.58],
  [0.14, 0.76],
  [0.001, 0.78],
];

const applySwirl = (geometry, twists = 0.62, facets = 8) => {
  const position = geometry.attributes.position;
  const vertex = new Vector3();

  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position, i);
    const yNorm = (vertex.y + 1.1) / 2.32;
    const radius = Math.hypot(vertex.x, vertex.z);
    if (radius < 0.02) {
      continue;
    }
    const angle = Math.atan2(vertex.z, vertex.x) + yNorm * twists;
    const swell = Math.cos(angle * facets) * radius * 0.018;
    const nextRadius = radius + swell;
    position.setXYZ(
      i,
      Math.cos(angle) * nextRadius,
      vertex.y,
      Math.sin(angle) * nextRadius,
    );
  }

  geometry.computeVertexNormals();
  return geometry;
};

const createLathe = (profile, segments) =>
  new LatheGeometry(toPoints(profile), segments, 0, Math.PI * 2);

const createPetalGeometry = (width, height, depth, curveSegments) => {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(
    width * 0.9,
    height * 0.1,
    width,
    height * 0.36,
    width * 0.52,
    height * 0.7,
  );
  shape.bezierCurveTo(
    width * 0.26,
    height * 0.9,
    width * 0.08,
    height * 0.98,
    0,
    height,
  );
  shape.bezierCurveTo(
    -width * 0.08,
    height * 0.98,
    -width * 0.26,
    height * 0.9,
    -width * 0.52,
    height * 0.7,
  );
  shape.bezierCurveTo(-width, height * 0.36, -width * 0.9, height * 0.1, 0, 0);

  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.55,
    bevelSize: depth * 0.7,
    bevelSegments: 2,
    curveSegments,
  });

  geometry.center();
  geometry.rotateX(Math.PI / 2.35);
  geometry.translate(0, height * 0.28, 0.09);
  geometry.computeVertexNormals();
  return geometry;
};

export const getBottleGeometries = (compact = false) => {
  const key = compact ? "compact" : "desktop";
  const hit = cache.get(key);
  if (hit) {
    return hit;
  }

  const bodySegments = compact ? 28 : 48;
  const liquidSegments = compact ? 22 : 36;
  const curveSegments = compact ? 6 : 10;

  const glass = applySwirl(createLathe(OUTER_PROFILE, bodySegments));
  const liquid = createLathe(LIQUID_PROFILE, liquidSegments);
  const outerPetal = createPetalGeometry(
    0.155,
    0.46,
    compact ? 0.012 : 0.016,
    curveSegments,
  );
  const innerPetal = createPetalGeometry(
    0.1,
    0.32,
    compact ? 0.01 : 0.013,
    curveSegments,
  );

  const geometries = { glass, liquid, outerPetal, innerPetal };
  cache.set(key, geometries);
  return geometries;
};
