export const GAME_CONFIG = Object.freeze({
  title: 'Calligraphy Archimedes',
  subtitle: 'A Parchment & Ink Physics Puzzle',
  logicalWidth: 1280,
  logicalHeight: 720,
  aspectRatio: 16 / 9,
  maxDeltaSeconds: 0.05,
});

export const PALETTE = Object.freeze({
  parchmentLight: '#f6edd9',
  parchmentMid: '#eadab9',
  parchmentShadow: '#cfb68a',
  inkDark: '#1b1714',
  inkSoft: '#4a3f35',
  vermilion: '#9e2a20',
  waterCool: '#2e6f8e',
  waterWarm: '#57a0b8',
  waterHighlight: '#b9e3f0',
  blotInk: '#120f12',
});

export const LEVELS_MANIFEST = Object.freeze([
  { id: 1, key: 'first-stroke', name: 'The First Stroke' },
  { id: 2, key: 'turning-manuscript', name: 'The Turning Manuscript' },
  { id: 3, key: 'thermal-calligraphy', name: 'Thermal Calligraphy' },
  { id: 4, key: 'blotted-passage', name: 'The Blotted Passage' },
  { id: 5, key: 'grand-cistern', name: 'The Grand Cistern' },
]);
