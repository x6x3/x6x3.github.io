export type Lens = {
  /** Width of the curved rim, in CSS pixels. */
  bevel: number;
  /** How far the very edge reaches back towards the middle. */
  depth: number;
};

export const BODY: Lens = { bevel: 21, depth: 23 };
export const FRAME: Lens = { bevel: 26, depth: 34 };

/** The drop's rim stays inside the padding of the control it rests on, so it only bends a label on its way past. */
export const drop = (group: Element): Lens => {
  const label = group.querySelector('.press');
  const room = (label ? parseFloat(getComputedStyle(label).paddingLeft) : 16) - 1;
  return { bevel: Math.min(15, room), depth: Math.min(13, room) };
};

/** Light behind the glass is compressed so white text over white text keeps its contrast; darks pass almost untouched. */
export const TONE = { low: 0.022, high: 0.31, bend: 2.1 };
export const tone = (v: number) =>
  TONE.low + ((TONE.high - TONE.low) * (1 - Math.exp(-TONE.bend * v))) / (1 - Math.exp(-TONE.bend));

/** Whether this engine bends the live page through an SVG filter. Only Chromium does; the others accept the syntax and ignore it. */
export const native = () => {
  const brands = (navigator as { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  return !!brands?.some(({ brand }) => brand === 'Chromium');
};
