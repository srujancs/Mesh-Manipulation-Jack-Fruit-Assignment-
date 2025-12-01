// src/utils/MathUtils.js
// Reusable math helpers. Keep allocations low by accepting existing vector
// instances where possible.

export function pointToSegmentDistanceSquared(point, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const vz = b.z - a.z;
  const wx = point.x - a.x;
  const wy = point.y - a.y;
  const wz = point.z - a.z;
  const c1 = vx * wx + vy * wy + vz * wz;
  const c2 = vx * vx + vy * vy + vz * vz;
  let t = 0;
  if (c2 > 0) t = Math.max(0, Math.min(1, c1 / c2));
  const px = a.x + vx * t;
  const py = a.y + vy * t;
  const pz = a.z + vz * t;
  const dx = point.x - px;
  const dy = point.y - py;
  const dz = point.z - pz;
  return dx * dx + dy * dy + dz * dz;
}
