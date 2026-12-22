import { describe, expect, it } from 'vitest';
import { corners, measure } from '../../src/scene/geometry';
import { lightAt, poseAt, spreadAt } from '../../src/scene/pose';
import { Spring } from '../../src/scene/spring';

describe('Spring', () => {
  it('settles on its target without passing it', () => {
    const spring = new Spring(0.001);
    let steps = 1;
    while (spring.step(1, 4.2, 1 / 60)) {
      expect(spring.value).toBeLessThan(1);
      steps++;
    }
    expect(spring.value).toBe(1);
    expect(steps / 60).toBeLessThan(4);
  });

  it('lands in the same place at any frame rate', () => {
    const [fast, slow] = [new Spring(0), new Spring(0)];
    for (let i = 0; i < 60; i++) fast.step(1, 5, 1 / 120);
    for (let i = 0; i < 15; i++) slow.step(1, 5, 1 / 30);
    expect(fast.value).toBeCloseTo(slow.value, 10);
  });
});

describe('the hero opening', () => {
  it('starts on the poster and stays in the frame', () => {
    expect(spreadAt(0)).toEqual(poseAt(0));
    for (let s = 0; s <= 1; s += 0.1) {
      for (const layer of Object.values(measure(388, spreadAt(s)).layers)) expect(layer.clearance).toBeGreaterThan(40);
    }
  });
});

describe('lightAt', () => {
  it('leaves the posters alone and gives each step its plate', () => {
    expect(lightAt(0.3, 0).lead).toEqual([1, 1, 1]);
    [0.1, 0.5, 0.9].forEach((t, i) => {
      const { lead } = lightAt(t, 1);
      expect(lead.indexOf(Math.max(...lead))).toBe(i);
    });
  });
});

describe('corners', () => {
  it('sit on the right edge of each plate', () => {
    for (const t of [0, 0.3, 0.7, 1]) {
      const pose = poseAt(t);
      const { layers } = measure(600, pose), points = corners(600, pose);
      for (const name of ['graphite', 'engraving', 'glass'] as const) {
        expect(points[name][0]).toBeCloseTo(layers[name].bounds[2], 6);
      }
    }
  });

  it('slide without a jump while the stack turns', () => {
    let last = corners(600, { ...poseAt(0.5), theta: -40 }).glass;
    for (let theta = -39.5; theta <= 130; theta += 0.5) {
      const next = corners(600, { ...poseAt(0.5), theta }).glass;
      expect(Math.hypot(next[0] - last[0], next[1] - last[1])).toBeLessThan(10);
      last = next;
    }
  });
});
