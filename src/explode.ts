/**
 * Three-dimensional point in the local frame of a loaded model.
 */
export type StudioExplodePoint = {
  /** Position on the X axis. */
  x: number;
  /** Position on the Y axis. */
  y: number;
  /** Position on the Z axis. */
  z: number;
};

const explodeSpread = 0.35;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const fallbackBands = 5;
const zeroPoint: StudioExplodePoint = { x: 0, y: 0, z: 0 };

function clampAmount(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.min(Math.max(amount, 0), 1);
}

function fallbackDirection(index: number): StudioExplodePoint {
  const band = ((index % fallbackBands) + 0.5) / fallbackBands;
  const y = 1 - 2 * band;
  const ring = Math.sqrt(Math.max(0, 1 - y * y));
  const angle = index * goldenAngle;
  return { x: Math.cos(angle) * ring, y, z: Math.sin(angle) * ring };
}

/**
 * Computes one radial offset per top-level model node for an explode view.
 * Each offset is `normalize(position - center) * amount * 0.35 * radius`, so
 * the offsets spread a model apart without changing its orientation. The
 * `amount` value is clamped to `0`–`1`; a non-finite amount and a non-finite
 * or non-positive radius produce zero offsets. A node that sits exactly at
 * `center` receives a deterministic unit direction derived from its index.
 */
export function explodeOffsets(
  center: StudioExplodePoint,
  radius: number,
  positions: readonly StudioExplodePoint[],
  amount: number,
): StudioExplodePoint[] {
  const strength = clampAmount(amount);
  if (strength === 0 || !Number.isFinite(radius) || radius <= 0) {
    return positions.map(() => ({ ...zeroPoint }));
  }
  const scale = strength * explodeSpread * radius;
  return positions.map((position, index) => {
    const dx = position.x - center.x;
    const dy = position.y - center.y;
    const dz = position.z - center.z;
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-9) {
      const direction = fallbackDirection(index);
      return {
        x: direction.x * scale,
        y: direction.y * scale,
        z: direction.z * scale,
      };
    }
    const factor = scale / length;
    return { x: dx * factor, y: dy * factor, z: dz * factor };
  });
}
