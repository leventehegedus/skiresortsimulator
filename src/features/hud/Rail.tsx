import { COPY } from '@/content/copy';
import { useGame, type Tool } from '@/store/game';

const TOOLS: Tool[] = ['select', 'piste', 'lift', 'cannon', 'service'];

export function Rail({ onToggleDrawer }: { onToggleDrawer: () => void }) {
  const { tool, setTool } = useGame();
  return (
    <nav
      aria-label="Tools"
      className="flex w-[66px] shrink-0 flex-col items-stretch gap-1 border-r border-white/10 bg-panel py-2"
    >
      {TOOLS.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={tool === t}
          onClick={() => {
            setTool(t);
            onToggleDrawer();
          }}
          className={`mx-1 rounded-lg px-1 py-3 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice ${tool === t ? 'bg-panel-3 text-ice' : 'text-muted hover:bg-panel-2'}`}
        >
          {COPY.tools[t].label}
        </button>
      ))}
    </nav>
  );
}
