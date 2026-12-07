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
  tools: {
    select: {
      label: 'Inspect',
      hint: 'Select infrastructure to inspect it. Left-drag orbits; wheel zooms; Shift-drag pans.',
    },
    piste: {
      label: 'Pistes',
      hint: 'Draw one continuous ski route. The game classifies each section automatically from the terrain steepness.',
    },
    lift: {
      label: 'Lifts',
      hint: 'Click to add lift route points. The first and last points become stations.',
    },
    cannon: {
      label: 'Snow',
      hint: 'Click to place a snow cannon. It needs water and power to work.',
    },
    service: {
      label: 'Services',
      hint: 'Choose an unlocked service, then place it on the mountain.',
    },
  },
  toast: {
    noFunds: 'Not enough funds, even with the recovery credit.',
    built: (name: string, cost: string) => `${name} constructed · ${cost}`,
    removed: (name: string) => `${name} removed. No construction refund.`,
    credit: (amount: string) => `Recovery credit drawn: ${amount}`,
    needPoints: 'Add at least 2 points first.',
    locked: 'Unlock this in the development tree first.',
  },
  hud: {
    funds: 'Funds',
    pisteKm: 'Piste',
    lifts: 'Lifts',
    dp: 'DP',
    day: 'Day',
    rating: 'Guest rating',
  },
  inspector: {
    title: 'Resort intelligence',
    none: 'Nothing selected. Use Inspect and click an object.',
    rename: 'Name',
    demolish: 'Demolish',
    demolishNote: 'Demolishing gives no refund.',
    offline: 'Offline: needs a power connection',
  },
  draft: { undo: 'Undo point', finish: 'Finish', cancel: 'Cancel' },
} as const;
