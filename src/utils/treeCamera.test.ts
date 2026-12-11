import { describe, expect, it } from 'vitest';
import { computeFitTransform, computeFocusTransform, MAX_ZOOM, MIN_FIT_ZOOM, MIN_ZOOM } from './treeCamera';

const viewport = { width: 800, height: 600 };

describe('computeFocusTransform', () => {
  it('places the focused node at the horizontal center', () => {
    const t = computeFocusTransform({ x: 300, y: 120 }, viewport);
    expect(300 * t.k + t.x).toBeCloseTo(viewport.width / 2);
  });

  it('leaves vertical room above the focused node', () => {
    const t = computeFocusTransform({ x: 0, y: 400 }, viewport);
    expect(400 * t.k + t.y).toBeCloseTo(viewport.height * 0.36);
  });

  it('clamps the scale into the usable zoom range', () => {
    expect(computeFocusTransform({ x: 0, y: 0 }, viewport, 10).k).toBe(MAX_ZOOM);
    expect(computeFocusTransform({ x: 0, y: 0 }, viewport, -3).k).toBe(MIN_ZOOM);
  });
});

describe('computeFitTransform', () => {
  it('keeps the whole tree inside the viewport when it already fits', () => {
    const bounds = { minX: 0, minY: 0, maxX: 200, maxY: 300 };
    const t = computeFitTransform(bounds, viewport, 36);
    const left = bounds.minX * t.k + t.x;
    const right = bounds.maxX * t.k + t.x;
    const top = bounds.minY * t.k + t.y;
    const bottom = bounds.maxY * t.k + t.y;
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(viewport.width);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThanOrEqual(viewport.height);
    expect(t.k).toBe(1);
    expect((left + right) / 2).toBeCloseTo(viewport.width / 2);
    expect((top + bottom) / 2).toBeCloseTo(viewport.height / 2);
  });

  it('zooms out for a tall tree instead of overflowing', () => {
    const bounds = { minX: 0, minY: 0, maxX: 400, maxY: 3000 };
    const t = computeFitTransform(bounds, viewport, 36);
    expect(t.k).toBeLessThan(0.2);
    const bottom = bounds.maxY * t.k + t.y;
    expect(bottom).toBeLessThanOrEqual(viewport.height);
    expect(t.k).toBeGreaterThanOrEqual(MIN_FIT_ZOOM);
  });

  it('never zooms in beyond 1:1 for a tiny tree', () => {
    const t = computeFitTransform({ minX: 0, minY: 0, maxX: 20, maxY: 20 }, viewport, 36);
    expect(t.k).toBe(1);
  });
});
