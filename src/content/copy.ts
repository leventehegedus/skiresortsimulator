// UI copy. Extend per feature; nothing user-facing belongs in components.
export const COPY = {
  mapSelect: {
    title: 'Choose your mountain',
    subtitle: 'Each mountain has its own terrain, climate and challenge.',
    start: 'Start building resort →',
  },
  game: {
    noWebgl:
      'This game needs WebGL 2, which your browser or device does not provide. Try a current version of Chrome, Firefox, Safari or Edge.',
    hint: 'Right-drag to orbit · Shift-drag to pan · wheel to zoom',
    changeMountain: 'Choose another mountain',
    confirmChange: 'Changing mountain clears this resort. Continue?',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetView: 'Reset view',
    fullscreen: 'Fullscreen',
  },
} as const;
