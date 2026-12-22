# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- The peer dependency range covers three.js 0.185 through 0.187. three.js
  r188 retired the WebGL `GTAOPass` used for ambient occlusion, so the
  canary tracks the latest supported three.js release.

## [0.5.0] - 2026-12-18

### Added

- `sceneStats` helper with the `SceneStats` and `SceneStatsOptions` types. It
  counts the meshes, triangles, vertices, materials and textures of a scene
  subtree, counts shared materials and textures once, and skips hidden
  subtrees unless `includeHidden` is `true`.
- `stats` prop for a statistics overlay and `getStats` on the
  `StudioViewerHandle`. The overlay and the handle report the visible model
  and return zeros until the model is ready.

## [0.4.0] - 2026-11-30

### Added

- `explode` prop and `setExplode` handle for an explode view that moves the
  top-level parts along the line from the model center. Values are clamped to
  `0..1` and animate over 300 ms unless reduced motion is requested.
- `explodeOffsets` helper with the `StudioExplodePoint` type.

## [0.3.0] - 2026-10-13

### Added

- `hotspots` prop for interactive annotation markers that follow the model in
  presentation coordinates.
- `onHotspotClick` callback for marker activation with pointer, `Enter` or
  `Space`.
- `StudioHotspot` and `StudioHotspotProjection` types plus the
  `projectStudioHotspot` helper.
- Default marker styles and `--studio-hotspot-*` theme variables in
  `styles.css`.

## [0.2.0] - 2026-10-12

### Added

- `StudioViewerHandle` with `captureThumbnail` for imperative thumbnail export.
- `StudioCaptureOptions` with size, MIME type, quality and transparency options.
- Ref forwarding on `StudioViewer` so consumers can attach the handle.
