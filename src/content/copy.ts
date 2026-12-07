// UI copy. Extend per feature; nothing user-facing belongs in components.
export const COPY = {
  unsupported: {
    title: 'Tablet or larger screen needed',
    body: 'Alpine Architect is built for tablets, laptops and desktops. It does not run on phones. Open it on a larger screen, or enlarge this window.',
  },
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
    waterLine: {
      label: 'Utilities',
      hint: 'Draw a water pipe starting at a water intake, reservoir or a connected pipe. Finish the route to build it.',
    },
    powerLine: {
      label: 'Utilities',
      hint: 'Draw a power line starting at a grid connection, substation, plant or a connected line. Finish the route to build it.',
    },
    reservoir: { label: 'Utilities', hint: 'Place a mountain reservoir. It adds water capacity.' },
    substation: {
      label: 'Utilities',
      hint: 'Place an electrical substation. It adds grid capacity.',
    },
    plant: {
      label: 'Utilities',
      hint: 'Place a local power plant. It adds generation capacity and may have daily fuel costs.',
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
  utilities: {
    sourceNames: {
      reservoir: 'Mountain reservoir',
      substation: 'Electrical substation',
      hydro: 'Hydro power plant',
      solar: 'Solar farm',
      wind: 'Wind farm',
      biomass: 'Biomass power plant',
    },
    subtools: {
      waterLine: 'Water pipe',
      powerLine: 'Power line',
      reservoir: 'Reservoir',
      substation: 'Substation',
      plant: 'Power plant',
    },
    hints: {
      waterLine:
        'Draw a water pipe starting at a water intake, reservoir or a connected pipe. Finish the route to build it.',
      powerLine:
        'Draw a power line starting at a grid connection, substation, plant or a connected line. Finish the route to build it.',
      reservoir: 'Place a mountain reservoir. It adds water capacity.',
      substation: 'Place an electrical substation. It adds grid capacity.',
      plant:
        'Place a local power plant. It adds generation capacity and may have daily fuel costs.',
    },
  },
  finance: {
    title: 'Budget & pricing',
    sliders: {
      ticket: 'Ticket price (€)',
      lift: 'Lift operations (%)',
      piste: 'Piste preparation (%)',
      snow: 'Snowmaking (%)',
      staff: 'Staff (%)',
      services: 'Guest services (%)',
      marketing: 'Marketing (€/day)',
      park: 'Snowparks (%)',
      event: 'Events (%)',
      transport: 'Transport (%)',
      utility: 'Utilities (%)',
    },
    revenue: {
      tickets: 'Tickets',
      services: 'Guest services',
      bus: 'Ski bus fares',
      events: 'Events',
      parks: 'Snowparks',
    },
    costs: {
      lifts: 'Lifts',
      pistes: 'Pistes',
      snow: 'Snowmaking',
      staff: 'Staff',
      services: 'Services',
      marketing: 'Marketing',
      admin: 'Administration',
      water: 'Water',
      electricity: 'Electricity',
      generation: 'Power generation',
      utilityUpkeep: 'Utility upkeep',
      snowparks: 'Snowparks',
      events: 'Events',
      bus: 'Ski bus',
    },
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
