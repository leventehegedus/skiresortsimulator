import type { ReactNode } from 'react';
import { COPY } from '@/content/copy';
import { UTILITY_TOOLS, useGame, type Modal, type Tool } from '@/store/game';

const Svg = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);
const ICONS = {
  select: (
    <Svg>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.5-4.5" />
    </Svg>
  ),
  piste: (
    <Svg>
      <path d="M4 20c4-1 5-5 8-7s5-3 8-9" />
      <path d="M4 4v4M2 6h4" />
    </Svg>
  ),
  lift: (
    <Svg>
      <path d="M3 5 21 9" />
      <path d="M12 7v4" />
      <rect x="8" y="11" width="8" height="6" rx="1" />
    </Svg>
  ),
  cannon: (
    <Svg>
      <path d="M12 3v18M5 7.5l14 9M5 16.5l14-9" />
    </Svg>
  ),
  service: (
    <Svg>
      <path d="M4 11 12 4l8 7" />
      <path d="M6 10v10h12V10" />
      <path d="M10 20v-5h4v5" />
    </Svg>
  ),
  waterLine: (
    <Svg>
      <path d="M13 3 5 14h5l-1 7 8-11h-5z" />
    </Svg>
  ),
  layers: (
    <Svg>
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 13 9 5 9-5" />
    </Svg>
  ),
  finance: (
    <Svg>
      <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
    </Svg>
  ),
  dev: (
    <Svg>
      <path d="M12 3v6M12 9l-6 4M12 9l6 4" />
      <circle cx="6" cy="16" r="2.5" />
      <circle cx="18" cy="16" r="2.5" />
      <circle cx="12" cy="4" r="1.5" />
    </Svg>
  ),
  resort: (
    <Svg>
      <path d="m2 20 7-13 4 7 2-3 7 9z" />
    </Svg>
  ),
} as const;

const ITEMS: { tool: Tool; label: string; icon: keyof typeof ICONS }[] = [
  { tool: 'select', label: COPY.tools.select.label, icon: 'select' },
  { tool: 'piste', label: COPY.tools.piste.label, icon: 'piste' },
  { tool: 'lift', label: COPY.tools.lift.label, icon: 'lift' },
  { tool: 'cannon', label: COPY.tools.cannon.label, icon: 'cannon' },
  { tool: 'service', label: COPY.tools.service.label, icon: 'service' },
  { tool: 'waterLine', label: COPY.tools.waterLine.label, icon: 'waterLine' },
  { tool: 'layers', label: COPY.tools.layers.label, icon: 'layers' },
];
const MODALS: { modal: Exclude<Modal, null>; label: string; icon: keyof typeof ICONS }[] = [
  { modal: 'finance', label: 'Finance', icon: 'finance' },
  { modal: 'dev', label: 'Develop', icon: 'dev' },
  { modal: 'resort', label: 'Resort', icon: 'resort' },
];

const base =
  'group relative mx-1.5 grid h-11 place-items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice';

/** Icon button; the name shows on hover or keyboard focus and is the accessible name. */
function RailButton(props: {
  label: string;
  icon: keyof typeof ICONS;
  on?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={props.label}
      aria-pressed={props.on}
      onClick={props.onClick}
      className={`${base} ${props.on ? 'bg-ink text-bg' : 'text-ink hover:bg-panel-3'}`}
    >
      {ICONS[props.icon]}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-full z-50 ml-2 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-semibold text-bg group-hover:block group-focus-visible:block"
      >
        {props.label}
      </span>
    </button>
  );
}

export function Rail({ onToggleDrawer }: { onToggleDrawer: () => void }) {
  const { tool, setTool, setModal } = useGame();
  return (
    <nav
      aria-label="Tools"
      className="relative z-40 flex w-14 shrink-0 flex-col items-stretch gap-1 border-r border-ink/20 bg-panel py-2"
    >
      {ITEMS.map((it) => (
        <RailButton
          key={it.tool}
          label={it.label}
          icon={it.icon}
          on={it.tool === 'waterLine' ? UTILITY_TOOLS.includes(tool) : tool === it.tool}
          onClick={() => {
            setTool(it.tool);
            onToggleDrawer();
          }}
        />
      ))}
      <div className="mt-auto flex flex-col gap-1">
        {MODALS.map((m) => (
          <RailButton
            key={m.modal}
            label={m.label}
            icon={m.icon}
            onClick={() => setModal(m.modal)}
          />
        ))}
      </div>
    </nav>
  );
}
