import { COPY } from '@/content/copy';
import { UTILITY_TOOLS, useGame, type Tool } from '@/store/game';

const ITEMS: { tool: Tool; label: string }[] = [
  { tool: 'select', label: COPY.tools.select.label },
  { tool: 'piste', label: COPY.tools.piste.label },
  { tool: 'lift', label: COPY.tools.lift.label },
  { tool: 'cannon', label: COPY.tools.cannon.label },
  { tool: 'service', label: COPY.tools.service.label },
  { tool: 'waterLine', label: COPY.tools.waterLine.label },
];

export function Rail({ onToggleDrawer }: { onToggleDrawer: () => void }) {
  const { tool, setTool } = useGame();
  return (
    <nav
      aria-label="Tools"
      className="flex w-[66px] shrink-0 flex-col items-stretch gap-1 border-r border-white/10 bg-panel py-2"
    >
      {ITEMS.map((it) => {
        const on = it.tool === 'waterLine' ? UTILITY_TOOLS.includes(tool) : tool === it.tool;
        return (
          <button
            key={it.tool}
            type="button"
            aria-pressed={on}
            onClick={() => {
              setTool(it.tool);
              onToggleDrawer();
            }}
            className={`mx-1 rounded-lg px-1 py-3 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice ${on ? 'bg-panel-3 text-ice' : 'text-muted hover:bg-panel-2'}`}
          >
            {it.label}
          </button>
        );
      })}
    </nav>
  );
}
