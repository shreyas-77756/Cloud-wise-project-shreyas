import {
  Activity,
  BookOpen,
  Calculator,
  Cloud,
  Compass,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type { NavTab } from '../types/cloudwise';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  rollDigits: string;
  onOpenRateCard: () => void;
  savedCount: number;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  subtitle: string;
  icon: typeof Compass;
}[] = [
  {
    id: 'advisor',
    label: 'Model Advisor',
    subtitle: 'Service & deployment wizard',
    icon: Compass,
  },
  {
    id: 'comparator',
    label: 'Cost Comparator',
    subtitle: 'ABES Cloud TCO estimator',
    icon: Calculator,
  },
  {
    id: 'simulator',
    label: 'Auto-Scaling Sim',
    subtitle: '24-hour elasticity engine',
    icon: Activity,
  },
  {
    id: 'reference',
    label: 'Learn & Rate Card',
    subtitle: 'Matrices & shared model',
    icon: BookOpen,
  },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  rollDigits,
  onOpenRateCard,
  savedCount,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-cyan-500 text-white shadow-md shadow-blue-500/25">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white">
                CloudWise
              </span>
              <span className="inline-flex items-center rounded-full bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                v2
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none mt-0.5">
              ABES Cloud Architect
            </p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Workspace Modules
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/10 to-cyan-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 border border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-sm font-semibold">{item.label}</span>
                  {item.id === 'comparator' && savedCount > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {savedCount}
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Active Roll Variant & Rate Card quick button */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
              Active Variant
            </span>
            <span className="rounded-md bg-blue-500/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
              #{rollDigits}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mb-2.5">
            ABES Engineering College • Customize rate card values or Roll #{rollDigits} variant defaults.
          </p>
          <button
            onClick={() => {
              onOpenRateCard();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-white px-3 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 transition cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Edit Rate Card &amp; Variant
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 font-mono">
          Shreyas Yadav • 2503201001126
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col no-print">
        {content}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative flex w-72 max-w-[82vw] flex-col shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
