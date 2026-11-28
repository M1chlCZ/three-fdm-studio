import { describe, expect, it } from "vitest";
import { explodeOffsets } from "../src/explode.js";

const origin = { x: 0, y: 0, z: 0 };
const positions = [
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
];

describe("explode offsets", () => {
  it("returns zero offsets for an amount of zero", () => {
    const offsets = explodeOffsets(origin, 2, positions, 0);
    expect(offsets).toEqual([
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
    ]);
  });

  it("moves each part away from the centre", () => {
    const offsets = explodeOffsets(origin, 2, positions, 1);
    expect(offsets[0]!.x).toBeCloseTo(0.7, 6);
    expect(offsets[1]!.x).toBeCloseTo(-0.7, 6);
    expect(offsets[2]!.y).toBeCloseTo(0.7, 6);
    expect(offsets[0]!.y).toBeCloseTo(0, 6);
  });

  it("scales linearly with the amount", () => {
    const half = explodeOffsets(origin, 2, positions, 0.5);
    const full = explodeOffsets(origin, 2, positions, 1);
    expect(half[0]!.x).toBeCloseTo(full[0]!.x / 2, 6);
  });

  it("clamps the amount to one", () => {
    const clamped = explodeOffsets(origin, 2, positions, 4);
    const full = explodeOffsets(origin, 2, positions, 1);
    expect(clamped).toEqual(full);
  });

  it("treats a non-finite amount as zero", () => {
    const offsets = explodeOffsets(origin, 2, positions, Number.NaN);
    expect(offsets.every((offset) => offset.x === 0 && offset.y === 0 && offset.z === 0)).toBe(true);
  });

  it("gives a part at the centre a deterministic direction", () => {
    const first = explodeOffsets(origin, 2, [origin], 1);
    const second = explodeOffsets(origin, 2, [origin], 1);
    expect(first).toEqual(second);
    expect(Math.hypot(first[0]!.x, first[0]!.y, first[0]!.z)).toBeCloseTo(0.7, 6);
  });

  it("keeps the offsets proportional to the radius", () => {
    const small = explodeOffsets(origin, 1, positions, 1);
    const large = explodeOffsets(origin, 2, positions, 1);
    expect(large[0]!.x).toBeCloseTo(small[0]!.x * 2, 6);
  });

  it("returns no offsets for a non-positive radius", () => {
    const offsets = explodeOffsets(origin, 0, positions, 1);
    expect(offsets.every((offset) => offset.x === 0 && offset.y === 0 && offset.z === 0)).toBe(true);
  });
});
