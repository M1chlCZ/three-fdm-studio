import type * as THREE from "three";

/**
 * Totals of one scene subtree.
 */
export type SceneStats = {
  /** Number of meshes. */
  meshes: number;
  /** Number of triangles across every counted mesh. */
  triangles: number;
  /** Number of position values across every counted mesh. */
  vertices: number;
  /** Number of distinct materials. A shared material counts once. */
  materials: number;
  /** Number of distinct textures referenced by the counted materials. A
   * shared texture counts once. */
  textures: number;
};

/**
 * Options of {@link sceneStats}.
 */
export type SceneStatsOptions = {
  /** Counts the meshes of a subtree whose `visible` flag is `false`. Defaults
   * to `false`. */
  includeHidden?: boolean;
};

function isMesh(object: THREE.Object3D): object is THREE.Mesh {
  return (object as THREE.Mesh).isMesh === true;
}

function isTexture(value: unknown): value is THREE.Texture {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as THREE.Texture).isTexture === true
  );
}

function triangleCount(geometry: THREE.BufferGeometry | undefined): number {
  const indexed = geometry?.index?.count;
  const positions = geometry?.getAttribute("position")?.count ?? 0;
  return Math.floor((indexed ?? positions) / 3);
}

function vertexCount(geometry: THREE.BufferGeometry | undefined): number {
  return geometry?.getAttribute("position")?.count ?? 0;
}

function collectTextures(
  material: THREE.Material,
  textures: Set<THREE.Texture>,
): void {
  const properties = Object.values(material as unknown as Record<string, unknown>);
  for (const value of properties) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (isTexture(entry)) textures.add(entry);
      }
      continue;
    }
    if (isTexture(value)) textures.add(value);
  }
}

/**
 * Counts the meshes, triangles, vertices, materials and textures of a scene
 * subtree. Triangles come from the index buffer of an indexed geometry and
 * from the position attribute of a non-indexed geometry; a trailing
 * incomplete triangle is dropped. A material shared by several meshes and a
 * texture shared by several materials count once. A subtree whose `visible`
 * flag is `false` is skipped unless `includeHidden` is `true`, and the
 * textures are read from the properties of the counted materials that hold a
 * texture directly or in an array.
 */
export function sceneStats(
  root: THREE.Object3D,
  options?: SceneStatsOptions,
): SceneStats {
  const includeHidden = options?.includeHidden ?? false;
  const stats: SceneStats = {
    meshes: 0,
    triangles: 0,
    vertices: 0,
    materials: 0,
    textures: 0,
  };
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  const visit = (object: THREE.Object3D) => {
    if (!object.visible && !includeHidden) return;
    if (isMesh(object)) {
      stats.meshes += 1;
      stats.triangles += triangleCount(object.geometry);
      stats.vertices += vertexCount(object.geometry);
      const material = object.material;
      for (const entry of Array.isArray(material) ? material : [material]) {
        if (materials.has(entry)) continue;
        materials.add(entry);
        collectTextures(entry, textures);
      }
    }
    for (const child of object.children) visit(child);
  };
  visit(root);

  stats.materials = materials.size;
  stats.textures = textures.size;
  return stats;
}
