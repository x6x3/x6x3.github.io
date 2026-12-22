import { describe, expect, it } from 'vitest';
import { measure } from '../../src/scene/geometry';
import { ease, poseAt } from '../../src/scene/pose';

const steps = Array.from({ length: 101 }, (_, i) => i / 100);

describe('poseAt', () => {
  it('eases between its limits', () => {
    expect([-1, 0.2, 0.5, 0.8, 3].map(t => ease(0.2, 0.8, t))).toEqual([0, 0, expect.closeTo(0.5), 1, 1]);
  });

  it('starts closed, opens in the middle and closes again', () => {
    expect(poseAt(0)).toEqual({ theta: 31, phi: 32, gap: 0.105, scale: 0.268 });
    expect(poseAt(0.5).gap).toBeCloseTo(0.62);
    const end = poseAt(1);
    expect(end.theta).toBeCloseTo(37);
    expect(end.phi).toBeCloseTo(35);
    expect(end.gap).toBeCloseTo(0.105);
    expect(end.scale).toBeCloseTo(0.265);
  });

  it('is the same scrolling down and back up', () => {
    const down = steps.map(poseAt);
    const up = steps.toReversed().map(poseAt).reverse();
    expect(up).toEqual(down);
  });

  it('stays put past either end', () => {
    expect(poseAt(-0.4)).toEqual(poseAt(0));
    expect(poseAt(1.4)).toEqual(poseAt(1));
  });

  it('moves without jumps', () => {
    for (let i = 1; i < steps.length; i++) {
      const a = poseAt(steps[i - 1]), b = poseAt(steps[i]);
      expect(Math.abs(b.theta - a.theta)).toBeLessThan(1);
      expect(Math.abs(b.phi - a.phi)).toBeLessThan(1);
      expect(Math.abs(b.gap - a.gap)).toBeLessThan(0.03);
    }
  });
});

describe('measure', () => {
  it.each([320, 660])('keeps the plates in order and inside a %ipx frame', side => {
    for (const t of steps) {
      const { lift, layers } = measure(side, poseAt(t));
      const { graphite, engraving, glass } = layers;
      expect(graphite.center[1] - engraving.center[1]).toBeCloseTo(lift, 4);
      expect(engraving.center[1] - glass.center[1]).toBeCloseTo(lift, 4);
      for (const layer of [graphite, engraving, glass]) {
        expect(layer.center[0]).toBeCloseTo(side / 2, 4);
        expect(layer.clearance).toBeGreaterThan(0);
      }
    }
  });

  it.each([
    [0, 'glass', { center: [330, 309.37], west: [178.38, 261.1], north: [421.1, 229.03], east: [481.62, 357.65], south: [238.9, 389.72] }],
    [0.45, 'graphite', { center: [330, 402.94], west: [222.62, 323.45], north: [452.65, 333.35], east: [437.38, 482.43], south: [207.35, 472.53] }],
    [0.725, 'engraving', { center: [330, 325.24], west: [215.13, 274.51], north: [445.69, 274.87], east: [444.87, 375.97], south: [214.31, 375.61] }],
  ] as const)('places the face at %d on the %s plate', (t, name, points) => {
    const layer = measure(660, poseAt(t)).layers[name];
    for (const [key, [x, y]] of Object.entries(points)) {
      const [gotX, gotY] = layer[key as keyof typeof points];
      expect(gotX).toBeCloseTo(x, 1);
      expect(gotY).toBeCloseTo(y, 1);
    }
  });

  it('scales with the frame', () => {
    const small = measure(300, poseAt(0.4)), large = measure(600, poseAt(0.4));
    expect(large.lift).toBeCloseTo(small.lift * 2);
    expect(large.layers.glass.north[0]).toBeCloseTo(small.layers.glass.north[0] * 2);
  });
});
