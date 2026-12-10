import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { sceneStats } from "../src/stats.js";

function positionGeometry(positions: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return geometry;
}

describe("scene statistics", () => {
  it("counts an indexed box mesh", () => {
    const root = new THREE.Group();
    root.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial(),
      ),
    );
    expect(sceneStats(root)).toEqual({
      meshes: 1,
      triangles: 12,
      vertices: 24,
      materials: 1,
      textures: 0,
    });
  });

  it("counts the triangles of a non-indexed geometry", () => {
    const root = new THREE.Mesh(
      positionGeometry([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 2, 0, 0, 3, 0, 0]),
      new THREE.MeshStandardMaterial(),
    );
    expect(sceneStats(root)).toEqual({
      meshes: 1,
      triangles: 2,
      vertices: 6,
      materials: 1,
      textures: 0,
    });
  });

  it("counts a box converted to a non-indexed geometry", () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    expect(geometry.index).toBeNull();
    const stats = sceneStats(
      new THREE.Mesh(geometry, new THREE.MeshStandardMaterial()),
    );
    expect(stats.triangles).toBe(12);
    expect(stats.vertices).toBe(36);
  });

  it("counts the index buffer of an indexed geometry", () => {
    const geometry = positionGeometry([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]);
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const stats = sceneStats(
      new THREE.Mesh(geometry, new THREE.MeshStandardMaterial()),
    );
    expect(stats.triangles).toBe(2);
    expect(stats.vertices).toBe(4);
  });

  it("drops a trailing incomplete triangle", () => {
    const stats = sceneStats(
      new THREE.Mesh(
        positionGeometry([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]),
        new THREE.MeshStandardMaterial(),
      ),
    );
    expect(stats.triangles).toBe(1);
    expect(stats.vertices).toBe(4);
  });

  it("counts a mesh without a position attribute", () => {
    const stats = sceneStats(
      new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()),
    );
    expect(stats).toEqual({
      meshes: 1,
      triangles: 0,
      vertices: 0,
      materials: 1,
      textures: 0,
    });
  });

  it("counts meshes nested in groups", () => {
    const root = new THREE.Group();
    const inner = new THREE.Group();
    inner.add(
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    );
    root.add(new THREE.Group());
    root.add(inner);
    const stats = sceneStats(root);
    expect(stats.meshes).toBe(1);
    expect(stats.triangles).toBe(12);
  });

  it("returns zeros for an empty group", () => {
    expect(sceneStats(new THREE.Group())).toEqual({
      meshes: 0,
      triangles: 0,
      vertices: 0,
      materials: 0,
      textures: 0,
    });
  });

  it("counts a shared material once", () => {
    const shared = new THREE.MeshStandardMaterial();
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), shared));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), shared));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), shared));
    const stats = sceneStats(root);
    expect(stats.meshes).toBe(3);
    expect(stats.triangles).toBe(36);
    expect(stats.vertices).toBe(72);
    expect(stats.materials).toBe(1);
  });

  it("counts every entry of a material array", () => {
    const first = new THREE.MeshStandardMaterial();
    const second = new THREE.MeshStandardMaterial();
    const geometry = new THREE.BoxGeometry();
    geometry.addGroup(0, 18, 0);
    geometry.addGroup(18, 18, 1);
    const stats = sceneStats(new THREE.Mesh(geometry, [first, second]));
    expect(stats.materials).toBe(2);
  });

  it("counts a material array entry shared with another mesh once", () => {
    const shared = new THREE.MeshStandardMaterial();
    const other = new THREE.MeshStandardMaterial();
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), [shared, other]));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), shared));
    expect(sceneStats(root).materials).toBe(2);
  });

  it("counts a shared texture once", () => {
    const texture = new THREE.Texture();
    const first = new THREE.MeshStandardMaterial({ map: texture });
    const second = new THREE.MeshStandardMaterial({
      map: texture,
      normalMap: new THREE.Texture(),
    });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), first));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), second));
    const stats = sceneStats(root);
    expect(stats.materials).toBe(2);
    expect(stats.textures).toBe(2);
  });

  it("skips hidden subtrees by default", () => {
    const root = new THREE.Group();
    root.add(
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    );
    const hidden = new THREE.Group();
    hidden.visible = false;
    hidden.add(
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    );
    root.add(hidden);
    expect(sceneStats(root)).toEqual({
      meshes: 1,
      triangles: 12,
      vertices: 24,
      materials: 1,
      textures: 0,
    });
  });

  it("skips a hidden mesh and its material", () => {
    const root = new THREE.Group();
    const hidden = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial({ map: new THREE.Texture() }),
    );
    hidden.visible = false;
    root.add(hidden);
    expect(sceneStats(root)).toEqual({
      meshes: 0,
      triangles: 0,
      vertices: 0,
      materials: 0,
      textures: 0,
    });
  });

  it("returns zeros when the root itself is hidden", () => {
    const root = new THREE.Group();
    root.add(
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    );
    root.visible = false;
    expect(sceneStats(root)).toEqual({
      meshes: 0,
      triangles: 0,
      vertices: 0,
      materials: 0,
      textures: 0,
    });
  });

  it("includes hidden subtrees when asked", () => {
    const root = new THREE.Group();
    const hidden = new THREE.Group();
    hidden.visible = false;
    hidden.add(
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    );
    root.add(hidden);
    expect(sceneStats(root, { includeHidden: true })).toEqual({
      meshes: 1,
      triangles: 12,
      vertices: 24,
      materials: 1,
      textures: 0,
    });
  });

  it("counts an explicitly hidden option value as the default", () => {
    const root = new THREE.Group();
    const hidden = new THREE.Group();
    hidden.visible = false;
    hidden.add(
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    );
    root.add(hidden);
    expect(sceneStats(root, { includeHidden: false }).meshes).toBe(0);
  });

  it("counts a shared material of a hidden and a visible mesh once", () => {
    const shared = new THREE.MeshStandardMaterial();
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), shared));
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(), shared);
    hidden.visible = false;
    root.add(hidden);
    const stats = sceneStats(root);
    expect(stats.meshes).toBe(1);
    expect(stats.materials).toBe(1);
  });
});
