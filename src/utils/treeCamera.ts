/**
 * Pure helpers for the tree viewport ("camera").
 *
 * The search tree of LeetCode 22 grows one level per bracket, so for n >= 4 it is
 * much taller and wider than the panel. Instead of squeezing the whole tree into
 * the viewport (which makes nodes unreadable), the UI keeps the camera on the
 * node the playback is currently visiting, and offers a "fit all" overview.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Viewport {
  width: number;
  height: number;
}

export interface CameraTransform {
  k: number;
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export const MIN_ZOOM = 0.12;
export const MAX_ZOOM = 1.6;
/** Overview ("fit all") needs to go below the interactive floor to show whole trees. */
export const MIN_FIT_ZOOM = 0.02;
export const NODE_PADDING = 36;

/**
 * Centers `point` in the viewport at the given scale.
 * `verticalAnchor` is the fraction of the viewport height where the point lands,
 * leaving room for ancestor nodes above the current node.
 */
export function computeFocusTransform(
  point: Point,
  viewport: Viewport,
  scale = 1,
  verticalAnchor = 0.36
): CameraTransform {
  const k = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale));
  return {
    k,
    x: viewport.width / 2 - point.x * k,
    y: viewport.height * verticalAnchor - point.y * k
  };
}

/**
 * Fits a bounding box of node centers plus padding into the viewport, never
 * zooming in past 1:1.
 */
export function computeFitTransform(
  bounds: Bounds,
  viewport: Viewport,
  padding = NODE_PADDING,
  maxScale = 1
): CameraTransform {
  const paddedWidth = Math.max(1, bounds.maxX - bounds.minX + padding * 2);
  const paddedHeight = Math.max(1, bounds.maxY - bounds.minY + padding * 2);
  const rawScale = Math.min(maxScale, viewport.width / paddedWidth, viewport.height / paddedHeight);
  const k = Math.max(MIN_FIT_ZOOM, Math.min(MAX_ZOOM, rawScale));
  return {
    k,
    x: viewport.width / 2 - ((bounds.minX + bounds.maxX) / 2) * k,
    y: viewport.height / 2 - ((bounds.minY + bounds.maxY) / 2) * k
  };
}
