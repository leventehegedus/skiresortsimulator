// Every game constant and table lives here. Copy lives in src/content/.

export type LiftKey =
  | 'chair'
  | 'drag'
  | 'surfaceConveyor'
  | 'fastChair'
  | 'gondola'
  | 'premiumGondola'
  | 'highspeedEight'
  | 'tricable';
export type CannonKey = 'fan' | 'lance' | 'tower';
export type ServiceKey =
  | 'skiSchool'
  | 'rental'
  | 'firstAid'
  | 'restaurant'
  | 'parking'
  | 'hotel'
  | 'grooming'
  | 'rescue'
  | 'viewpoint';
export type ParkKey = 'progression' | 'freestyle' | 'competition';
export type PlantKey = 'hydro' | 'solar' | 'wind' | 'biomass';
export type EventKey = 'race' | 'family' | 'night' | 'festival' | 'freestyle';
/** A preset id, or `custom-<seed>-<rugged>-<forest>` for a generated mountain. */
export type MapId = string;

const lift = (
  capacity: number,
  base: number,
  perKm: number,
  power: number,
  unlock: string | null,
) => ({ capacity, base, perKm, power, unlock });
const svc = (
  cost: number,
  radius: number,
  daily: number,
  boost: number,
  income: number,
  water: number,
  power: number,
  unlock: string,
) => ({ cost, radius, daily, boost, income, water, power, unlock });

export const CONFIG = {
  world: {
    width: 7000,
    height: 4813,
    /** Metres per map unit. 4 makes the map 28 x 19 km, so a 2 km lift span is a sensible share of it and slopes grade red/black as well as blue. */
    metresPerUnit: 4,
    terrainScale: 4.375,
    authoredW: 1600,
    authoredH: 1100,
  },
  field: {
    nx: 210,
    ny: 145,
    rawWeight: 0.34,
    smoothWeight: 0.66,
    kernel: [1, 4, 6, 4, 1],
    slopeD: 22 * 4.375,
  },
  maps: {
    hochgrat: { floor: 1120, ceiling: 2840 },
    silver: { floor: 1320, ceiling: 3120 },
    waldtal: { floor: 820, ceiling: 2360 },
    glacier: { floor: 1780, ceiling: 3480 },
    drei: { floor: 1120, ceiling: 2840 },
  } as Record<string, { floor: number; ceiling: number } | undefined>,
  customMap: { floor: 1100, ceiling: 3000 },
  piste: {
    maxStep: 16,
    gradeWeight: 0.88,
    surfaceWeight: 0.12,
    blueMax: 20,
    redMax: 40,
    /** Steepest effective gradient (%) a single step may have; steeper routes cannot be built. */
    maxEffective: 50,
    /** Steepest climb (%) any step of a piste may have. Pistes run downhill from a lift. */
    maxUphill: 5,
    /** How close (map units) a piste end must be to a lift station or another piste to connect. */
    connectReach: 80,
    minCost: 18000,
    perKm: 72000,
    minPoints: 2,
    maxPoints: 100,
  },
  utilityLine: { maxPoints: 32, minCost: 9000, perKmWater: 52000, perKmPower: 67000 },
  /** Lift towers: the longest span (m) between two towers, tower height, and cable sag as a fraction of the span. */
  liftSpan: { maxM: 2000, maxPoints: 50, towerM: 60, sagFrac: 0.03, clearanceM: 4 },
  /** Editing the points of a lift or piste: how near (map units) a click picks a point, or adds one on the line. */
  routeEdit: { pickReach: 60, insertReach: 120, sharedReach: 20 },
  lifts: {
    chair: lift(1800, 360000, 230000, 390, null),
    drag: lift(1100, 180000, 95000, 190, null),
    surfaceConveyor: lift(900, 120000, 50000, 70, 'park_design'),
    fastChair: lift(3600, 920000, 480000, 690, 'fast_lifts'),
    gondola: lift(4200, 1050000, 560000, 860, 'gondola'),
    premiumGondola: lift(6000, 1600000, 760000, 1080, 'premium_lifts'),
    highspeedEight: lift(4800, 1380000, 650000, 820, 'premium_lifts'),
    tricable: lift(5600, 2250000, 910000, 950, 'premium_lifts'),
  } as Record<LiftKey, ReturnType<typeof lift>>,
  cannons: {
    fan: { cost: 85000, radius: 100 },
    lance: { cost: 62000, radius: 88 },
    tower: { cost: 118000, radius: 132 },
    water: 75,
    power: 85,
    radiusMult: { snowmaking_2: 1.18, snowmaking_3: 1.38 },
    // Buying a snowmaking node resets every existing cannon to this radius.
    nodeRadius: { snowmaking_2: 140, snowmaking_3: 190, snowmaking_automation: 240 },
    tempMax: -0.5,
  },
  services: {
    skiSchool: svc(120000, 170, 420, 0.07, 3.5, 7, 32, 'services_basic'),
    rental: svc(160000, 160, 520, 0.08, 5.5, 5, 38, 'services_basic'),
    firstAid: svc(180000, 240, 460, 0.03, 0, 3, 20, 'services_basic'),
    restaurant: svc(250000, 220, 900, 0.13, 7.5, 95, 210, 'mountain_dining'),
    parking: svc(220000, 300, 700, 0.09, 3.0, 0, 54, 'base_village'),
    hotel: svc(500000, 300, 1450, 0.16, 6.5, 145, 280, 'base_village'),
    grooming: svc(200000, 180, 650, 0.04, 0, 0, 85, 'grooming'),
    rescue: svc(220000, 240, 620, 0.04, 0, 6, 75, 'mountain_safety'),
    viewpoint: svc(125000, 190, 260, 0.08, 1.5, 0, 25, 'viewpoint'),
  } as Record<ServiceKey, ReturnType<typeof svc>>,
  waterServices: [
    'skiSchool',
    'rental',
    'firstAid',
    'restaurant',
    'hotel',
    'rescue',
  ] as ServiceKey[],
  parks: {
    progression: { cost: 165000, daily: 1100, quality: 4, radius: 48, unlock: 'park_design' },
    freestyle: { cost: 285000, daily: 2100, quality: 8, radius: 67, unlock: 'park_freestyle' },
    competition: { cost: 490000, daily: 3900, quality: 12, radius: 88, unlock: 'park_competition' },
  } as Record<
    ParkKey,
    { cost: number; daily: number; quality: number; radius: number; unlock: string }
  >,
  utilities: {
    builtIn: { water: 360, power: 1050 },
    reservoir: { capacity: 2600, cost: 290000 },
    substation: { capacity: 6000, cost: 390000 },
    plants: {
      hydro: {
        capacity: 8000,
        cost: 1350000,
        daily: 2100,
        fuel: 0,
        unlock: 'renewable_generation',
      },
      solar: { capacity: 2600, cost: 560000, daily: 850, fuel: 0, unlock: 'renewable_generation' },
      wind: { capacity: 4800, cost: 920000, daily: 1550, fuel: 0, unlock: 'wind_generation' },
      biomass: { capacity: 10500, cost: 1750000, daily: 3900, fuel: 5200, unlock: 'smart_grid' },
    } as Record<
      PlantKey,
      { capacity: number; cost: number; daily: number; fuel: number; unlock: string }
    >,
    reach: { builtIn: 112, built: 78, lift: 56, service: 52, cannon: 45, lineStart: 46 },
    upkeep: { waterSource: 65, powerSource: 85, waterLineKm: 8, powerLineKm: 10 },
  },
  eventTypes: {
    race: { cost: 42000, attraction: 0.13, income: 4.5, mood: 2 },
    family: { cost: 18000, attraction: 0.1, income: 2.5, mood: 3 },
    night: { cost: 36000, attraction: 0.12, income: 5.5, mood: 1 },
    festival: { cost: 68000, attraction: 0.18, income: 8, mood: 1 },
    freestyle: { cost: 54000, attraction: 0.16, income: 6.5, mood: 2 },
  } as Record<EventKey, { cost: number; attraction: number; income: number; mood: number }>,
  eventRules: { startOptions: [1, 2, 3, 7, 14], minDuration: 1, maxDuration: 3 },
  bus: {
    fleet: [1, 2, 3, 4, 6],
    interval: [10, 15, 20, 30, 45],
    fareMin: 0,
    fareMax: 10,
    defaults: { buses: 2, interval: 20, fare: 4 },
    paxPerTrip: 55,
    tripsBase: 30,
  },
  start: { funds: 15_000_000, day: 1, satisfaction: 64, snowCm: 78, condition: 0.92, temp: -5 },
  budgets: {
    defaults: {
      ticket: 62,
      lift: 85,
      piste: 85,
      snow: 70,
      staff: 85,
      services: 80,
      marketing: 1000,
      park: 75,
      event: 75,
      transport: 80,
      utility: 80,
    },
    ranges: {
      ticket: [25, 130],
      lift: [50, 160],
      piste: [50, 160],
      snow: [0, 200],
      staff: [50, 160],
      services: [50, 160],
      marketing: [0, 25000],
      park: [0, 160],
      event: [0, 160],
      transport: [0, 160],
      utility: [0, 160],
    } as Record<string, [number, number]>,
    marketingStep: 250,
    pctMax: 1.6,
  },
  demand: {
    liftHourToDay: 4.5,
    kmCapacity: 1550,
    baseFactor: 0.96,
    reliability: { base: 0.88, perPct: 0.0012, min: 0.88, max: 1.04 },
    pisteEff: { base: 0.86, perPct: 0.0011, min: 0.82, max: 1.05 },
    condition: { base: 0.8, mult: 0.22, min: 0.9, max: 1.02 },
    snow: { base: 0.42, divisor: 220, span: 0.58, min: 0.42, max: 1 },
    price: { ref: 62, k: 0.0068, min: 0.72, max: 1.18 },
    service: { cap: 0.24, mult: 0.28 },
    park: { cap: 0.13, mult: 0.012 },
    marketing: { cap: 0.1, div: 120000 },
    sat: { base: 0.9, div: 520, min: 0.92, max: 1.08 },
    season: {
      length: 160,
      phases: [
        [42, 1],
        [104, 0.98],
        [137, 0.91],
      ] as [number, number][],
      last: 0.84,
    },
    parkVisitors: 18,
    eventShare: 0.24,
    queue: { offset: 0.74, mult: 68, max: 42 },
    attraction: 0.24,
  },
  revenue: {
    servicesCap: 24,
    servicesPct: [0.25, 1.18] as [number, number],
    satBase: 0.72,
    satDiv: 360,
    bus: 0.16,
    event: 0.32,
    parkPer: 0.75,
    parkCap: 2,
  },
  costs: {
    liftPowered: 820,
    liftUnpowered: 180,
    liftKmPowered: 520,
    liftKmUnpowered: 140,
    pisteBase: 350,
    pisteKm: 420,
    snowStandby: 14,
    snowActiveCold: 185,
    snowActiveWarm: 38,
    staffBase: 900,
    staffLift: 360,
    staffService: 95,
    staffCannon: 22,
    serviceShare: 0.24,
    marketing: 0.12,
    admin: { base: 350, piste: 35, lift: 50, service: 25, cannon: 10 },
    water: 0.12,
    electricity: 0.025,
    genDaily: 0.32,
    genFuel: 0.3,
    park: 0.18,
    event: 0.075,
    bus: { perBus: 520, perTrip: 85 },
    flex: { base: 0.28, span: 0.72, useDiv: 0.58, useMin: 0.12 },
    // Balance: the spec formulas alone leave costs near 3% of revenue, so operating costs are scaled.
    scale: 12,
    stabiliser: { fundsBelow: 5_000_000, costShare: 0.8 },
  },
  credit: {
    limit: 120_000_000,
    manualFloor: 5_000_000,
    autoTrigger: 1_500_000,
    autoTarget: 3_000_000,
    purchaseBuffer: 2_000_000,
    repayShare: 0.08,
  },
  weather: {
    tempBase: -9.5,
    tempSpan: 12.2,
    stormP: 0.105,
    stormLate: 0.06,
    stormLateDay: 122,
    swingStorm: 7.2,
    swingCalm: 4.6,
    stormBias: 1.1,
    wind: { storm: [28, 71], calm: [4, 29] },
    vis: { storm: [350, 1300], calm: [1800, 7000] },
    snowfallTemp: 1,
    snowP: { storm: 0.86, calm: 0.29 },
    snowCm: { storm: [3, 19], calm: [1, 7] },
    snowPerCannon: 0.3,
    automation: 1.35,
    meltWarm: 0.48,
    meltCold: 0.06,
    snowMax: 220,
  },
  condition: {
    base: 75,
    div: 1800,
    groom: 0.014,
    advGroom: 0.018,
    decay: 0.012,
    crowdOver: 0.48,
    crowdMult: 0.018,
    min: 0.32,
    max: 1,
  },
  satisfaction: { base: 68, min: 15, max: 98, liftControl: 1.12 },
  /** Simulated hours that pass per real second at 1x; the clock ticks every tickMs. */
  speeds: { hoursPerSecond: 1, tickMs: 250, options: [1, 2, 4] },
  /** Day 1 is this date (month is 1-12); the game starts at startHour. */
  calendar: { year: 2026, month: 10, day: 30, startHour: 6 },
  /** Opening hours and the conditions the lifts and skiers need. Close = sunset minus closeBeforeSunset unless set. */
  operation: {
    openHour: 7,
    closeBeforeSunset: 1,
    minSnowCm: 25,
    maxTemp: 8,
    maxWind: 75,
    /** Longer opening hours than the default bring at most this many times the guests; shorter bring fewer. */
    maxHoursFactor: 1.15,
    /** Daylight: latitude-like swing of the day length (h) around 12 h, and the twilight length (h). */
    daylenSwing: 3.6,
    twilightH: 1,
  },
  /** Animated skiers and chairs. */
  anim: { chairSpeed: 0.045, skierSpeed: 0.03, guestsPerSkier: 60, maxSkiers: 90, minSkiers: 6 },
  // Phones are not supported. Tablets (short side >= 600 css px) are. 560 leaves room for narrow desktop windows.
  minShortSide: 560,
  layers: { liftHalo: 90 },
  /** Snow quality layer: elevation factor on the mountain's snow, cannon boost, and the colour break points (cm). */
  snowQuality: {
    lowFactor: 0.6,
    highFactor: 1.4,
    cannonCm: 40,
    maxCm: 220,
    thinCm: 30,
    goodCm: 80,
    deepCm: 150,
  },
  toastMs: 2600,
  history: 90,
  feed: { keep: 72, show: 16, seedPerTopic: 3, perDay: 4 },
  milestones: {
    visitors: 5000,
    bigVisitors: 20000,
    profit: 500000,
    coverage: 60,
    satisfaction: 80,
    satDays: 3,
    profitDays: 3,
    busDays: 3,
    threeKm: 3000,
    fiveKm: 5000,
    lifts: 3,
    powered: 3,
    cannons: 3,
  },
  upgrades: {
    resiliencePower: 1.18,
    shuttleBus: 1.25,
    parkMaintenance: 0.8,
    stationAppeal: 1.08,
    groomingCapacity: 1.15,
  },
  milestonePointsMult: 2,
  /** Prototype switch: everything the player builds costs 0. Set false to restore prices. */
  freeBuilding: true,
  render: {
    sceneX: 175,
    sceneZ: 120.3,
    heightScale: 0.0145,
    /** Terrain render grid vs gameplay field, per axis (1.3 = 30% finer). */
    meshDetail: 1.3,
    /** Segments of round 3D parts (towers, cannons, huts), 1.3x the original 6/8. */
    roundDetail: 1.3,
    /** 3D buildings are drawn at this fraction of their old size, so they are not km-wide next to the scale bar. */
    objectScale: 0.4,
    trees: { step: 60, height: 0.9, radius: 0.3, clearance: 45, snowlineGap: 200 },
    camera: {
      yaw: 0.22,
      pitch: 0.5,
      resetPitch: 0.58,
      distance: 267.5,
      target: [0, 10, 0] as [number, number, number],
      fovDeg: 42,
      near: 0.1,
      far: 900,
      pitchMin: 0.16,
      pitchMax: 1.28,
      zoomMin: 0.56,
      zoomMax: 40,
      defaultZoom: 1.3,
    },
    pick: { point: 24, line: 17, step: 0.42, maxDist: 430, bisect: 15 },
    fog: { startRel: 0.285, spanRel: 0.56, max: 0.46 },
  },
  save: {
    version: 1,
    key: 'alpine-architect-save',
    indexKey: 'alpine-architect-resorts',
    resortPrefix: 'alpine-architect-resort:',
  },
} as const;

export type Config = typeof CONFIG;
