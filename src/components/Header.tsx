import { Menu, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import type { Currency, NavTab } from '../types/cloudwise';

interface HeaderProps {
  activeTab: NavTab;
  currency: Currency;
  onChangeCurrency: (c: Currency) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenRateCard: () => void;
}

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  advisor: {
    title: 'Service & Deployment Model Advisor',
    subtitle: 'Interactive NIST-aligned architecture recommender for workload governance',
  },
  comparator: {
    title: 'ABES Cloud Monthly Cost Comparator',
    subtitle: 'Compare IaaS, PaaS, SaaS & On-Premises CapEx vs. OpEx TCO in real time',
  },
  simulator: {
    title: '24-Hour Auto-Scaling Simulator',
    subtitle: 'Stress-test scaling policies, cooldown rules & waste elimination economics',
  },
  reference: {
    title: 'Learn & Rate Card Reference',
    subtitle: 'Full ABES Cloud pricing table, Shared Responsibility Model & matrices',
  },
};

export function Header({
  activeTab,
  currency,
  onChangeCurrency,
  isDark,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenRateCard,
}: HeaderProps) {
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md px-4 sm:px-6 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            {meta.title}
          </h1>
          <p className="hidden sm:block truncate text-xs text-slate-500 dark:text-slate-400">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Currency Switcher */}
        <div
          className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-semibold"
          role="group"
          aria-label="Currency selector"
        >
          {(['INR', 'USD'] as const).map((c) => (
            <button
              key={c}
              onClick={() => onChangeCurrency(c)}
              className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                currency === c
                  ? 'bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {c === 'INR' ? '₹ INR' : '$ USD'}
            </button>
          ))}
        </div>

        {/* Rate Card Drawer Trigger */}
        <button
          onClick={onOpenRateCard}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Rate Card
        </button>

        {/* Dark / Light mode toggle */}
        <button
          onClick={onToggleTheme}
          className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
