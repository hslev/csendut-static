/**
 * Scene colors. They mirror the page's design tokens (src/styles/tokens.css) because a scene
 * cannot import CSS. Keep the two in step when the palette changes.
 */
export const SCENE_COLORS = {
  /** --ground */
  background: 0x2a1e15,
  /** --ground-mid */
  dust: 0x4a3525,
  /** warm low light, like the poster's rays */
  sun: 0xffd9a6,
  /** soft sky fill */
  fillSky: 0xffe2b8,
  fillGround: 0x1a130d,
  /** candle-like accent */
  ember: 0xea9f4a,
} as const;

/** Straw colors from pale cut ends to deep amber shade, with a few dull, weathered stems. */
export const STRAW_TINTS = [
  0xfdf0c8, 0xfae6b4, 0xf3d9a0, 0xebcb8a, 0xe0b872, 0xd1a35c, 0xd4c194, 0xc49052,
] as const;
