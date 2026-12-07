// Guest post templates. Each pool entry is chosen by the simulation state in `SocialCtx`.
export const SOCIAL_TOPICS = [
  'All',
  'Pistes',
  'Lifts',
  'Snow',
  'Services',
  'Prices',
  'Queues',
  'Utilities',
  'Safety',
  'General',
] as const;
export type SocialTopic = (typeof SOCIAL_TOPICS)[number];

export interface SocialCtx {
  pisteCount: number;
  pisteKm: number;
  condition: number;
  lastLiftLabel: string | null;
  snowCm: number;
  temp: number;
  lastServiceLabel: string | null;
  ticket: number;
  queueMin: number;
  hasUtilities: boolean;
}
type Tpl = (c: SocialCtx) => string;

export const SOCIAL_AUTHORS: [name: string, handle: string, initials: string][] = [
  ['Lena M.', '@lenamoves', 'LM'],
  ['Jonas K.', '@powderjonas', 'JK'],
  ['Mia R.', '@mountainmia', 'MR'],
  ['Felix W.', '@skiwithfelix', 'FW'],
  ['Nora S.', '@noraoutside', 'NS'],
  ['Alex P.', '@alpinealex', 'AP'],
  ['Emil T.', '@emilturns', 'ET'],
];

export const SOCIAL_POOLS: Record<Exclude<SocialTopic, 'All'>, Tpl[]> = {
  Pistes: [
    (c) =>
      `The grooming on the ${c.pisteCount ? 'upper' : 'empty'} mountain is ${c.condition > 0.82 ? 'looking really smooth' : 'a little rough today'}. ${c.pisteCount ? 'Those turns are calling.' : 'Waiting for the first runs to open!'} #SkiDay`,
    (c) =>
      `Found a quiet line with a brilliant view. ${c.pisteCount ? `${c.pisteKm.toFixed(1)} km of pistes on the map so far.` : 'The mountain has so much potential.'}`,
    () => 'Could the resort mark a few more easy runs? Not everyone wants steep terrain.',
    () => 'Fresh corduroy on the slopes makes the early start worth it.',
    () => 'A few pistes are getting busy. More grooming and a better spread of runs would help.',
  ],
  Lifts: [
    (c) =>
      c.lastLiftLabel
        ? `The ${c.lastLiftLabel} is a great addition to the mountain.`
        : 'Still waiting for the first lift connection — the views are nice, though.',
    () => 'The lift ride is part of the day out. Comfortable cabins and short queues matter.',
    () => 'The lower station is getting busy. A second connection might be worth it.',
    () => 'I love seeing the chairs moving across the valley. Proper alpine atmosphere!',
  ],
  Snow: [
    (c) =>
      `The mountain has about ${Math.round(c.snowCm)} cm of snow right now. ${c.snowCm > 100 ? 'Powder conditions!' : c.snowCm > 55 ? 'Good coverage on the upper slopes.' : 'Some lower runs look thin.'}`,
    (c) =>
      c.temp < -0.5
        ? 'Cold enough for snowmaking. Hope the cannons are connected and running!'
        : 'A mild spell is not ideal for the snowpack. Fingers crossed for colder weather.',
    () => 'Fresh snowfall would make the whole place feel different.',
    (c) =>
      `Snow coverage looks ${c.snowCm > 90 ? 'reassuring' : 'a little patchy'} from the valley today.`,
  ],
  Services: [
    (c) =>
      c.lastServiceLabel
        ? `The ${c.lastServiceLabel} is a welcome addition. Nice to have services on the mountain.`
        : 'A proper café and rental shop would make this place much easier for families.',
    () => 'Hot chocolate with a mountain view is a non-negotiable part of skiing.',
    () => 'Quick rental service and helpful staff can make or break the morning.',
    () => 'Would love to see more places to stop without taking off the skis.',
  ],
  Prices: [
    (c) =>
      `A day ticket at €${c.ticket} ${c.ticket > 75 ? 'feels expensive — the experience needs to match.' : c.ticket < 45 ? 'is good value for a day in the mountains.' : 'seems fair if the lifts keep moving.'}`,
    () =>
      'Price matters, but I would pay a little more for reliable lifts and well-groomed slopes.',
    () => 'Family tickets or multi-day deals would be a nice touch.',
    () => 'Value for money is about the whole day, not just the ticket.',
  ],
  Queues: [
    (c) =>
      `Lift queues are around ${Math.round(c.queueMin)} minutes today. ${c.queueMin < 8 ? 'Straight onto the chair!' : c.queueMin < 20 ? 'Not too bad, but it could be smoother.' : 'That is too long for a ski day.'}`,
    () => 'Crowded pistes make it harder to enjoy the runs.',
    () => 'A second lift or better capacity would spread people around the mountain.',
    () => 'Quiet slopes are one of the best things a smaller resort can offer.',
  ],
  Utilities: [
    (c) =>
      `Utility coverage is an important part of resort expansion. ${c.hasUtilities ? 'New pipes and cables are appearing across the mountain.' : 'I wonder how the resort will supply the upper mountain.'}`,
    () =>
      'Snow cannons need both water and power. Infrastructure planning is more important than it looks.',
    () => 'A reliable power network keeps the lifts and facilities running.',
    () => 'Good to see the resort investing in water storage and distribution.',
  ],
  Safety: [
    () => 'Mountain safety should come before opening every last run.',
    () => 'Well-staffed patrols and clear piste markings make the day more relaxing.',
    () => 'The weather can change quickly up here. Good information and rescue access matter.',
    () => 'I hope the resort keeps emergency access routes clear.',
  ],
  General: [
    () => 'This mountain has real potential. Curious to see how the resort develops.',
    () => 'The views are incredible. Hope the guest experience keeps improving.',
    () => 'A great ski day is a mix of snow, friendly people and lifts that just work.',
    () => 'Watching the resort grow is almost as fun as skiing here.',
  ],
};
export const LOW_SAT_POST =
  'The resort has potential, but a few things need attention before I come back.';
export const HIGH_SAT_POST = 'One of my favourite ski days this season. Everything just clicked!';
