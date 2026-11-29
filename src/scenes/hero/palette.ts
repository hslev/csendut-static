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
  /** low warm light from behind, a deeper amber than the sun */
  rim: 0xffb86b,
  /** candle-like accent */
  ember: 0xea9f4a,
} as const;

/**
 * Straw colors from pale cut ends to deep amber shade, with a few dull, weathered stems. They
 * tint the straw skin, which is already a pale gold, so they stay close to white.
 */
export const STRAW_TINTS = [
  0xffffff, 0xfff6de, 0xfbeac0, 0xf3dba6, 0xe9c88a, 0xdfb774, 0xd6cba8, 0xcfa468,
] as const;
