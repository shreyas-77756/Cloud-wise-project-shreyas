import { useEffect, useState } from 'react';
import { AdvisorModule } from './components/AdvisorModule';
import { AutoScalingModule } from './components/AutoScalingModule';
import { CostComparatorModule } from './components/CostComparatorModule';
import { Header } from './components/Header';
import { LearnReferenceModule } from './components/LearnReferenceModule';
import { RateCardDrawer } from './components/RateCardDrawer';
import { Sidebar } from './components/Sidebar';
import {
  DEFAULT_ABES_RATE_CARD,
  DEFAULT_ADVISOR_INPUTS,
  DEFAULT_AUTOSCALE_POLICY,
  DEFAULT_COST_INPUTS,
  DEFAULT_ROLL_VARIANT,
  STUDENT_INFO,
} from './data/defaults';
import { useLocalStorage } from './hooks/useLocalStorage';
import type {
  AbesRateCard,
  AdvisorInputs,
  AutoScalePolicy,
  CostInputs,
  Currency,
  NavTab,
  RollVariantConfig,
  SavedScenario,
} from './types/cloudwise';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('advisor');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [rateDrawerOpen, setRateDrawerOpen] = useState(false);

  const [isDark, setIsDark] = useLocalStorage<boolean>('cloudwise:theme-dark', true);
  const [currency, setCurrency] = useLocalStorage<Currency>('cloudwise:currency', 'INR');
  const [rateCard, setRateCard] = useLocalStorage<AbesRateCard>(
    'cloudwise:rate-card',
    DEFAULT_ABES_RATE_CARD
  );
  const [rollVariant, setRollVariant] = useLocalStorage<RollVariantConfig>(
    'cloudwise:roll-variant-v2',
    DEFAULT_ROLL_VARIANT
  );
  const [advisorInputs, setAdvisorInputs] = useLocalStorage<AdvisorInputs>(
    'cloudwise:advisor-inputs',
    DEFAULT_ADVISOR_INPUTS
  );
  const [costInputs, setCostInputs] = useLocalStorage<CostInputs>(
    'cloudwise:cost-inputs-v2',
    DEFAULT_COST_INPUTS
  );
  const [scenarios, setScenarios] = useLocalStorage<SavedScenario[]>('cloudwise:scenarios', []);
  const [scalePolicy, setScalePolicy] = useLocalStorage<AutoScalePolicy>(
    'cloudwise:scale-policy',
    DEFAULT_AUTOSCALE_POLICY
  );

  // Sync Tailwind dark mode class on root <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const handleSendToComparator = (workload: CostInputs) => {
    setCostInputs({ ...workload });
    setActiveTab('comparator');
  };

  const handleSaveScenario = (scenario: SavedScenario) => {
    setScenarios((prev) => [scenario, ...prev]);
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        rollDigits={rollVariant.lastTwoDigits || STUDENT_INFO.variantSeed}
        onOpenRateCard={() => setRateDrawerOpen(true)}
        savedCount={scenarios.length}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <Header
          activeTab={activeTab}
          currency={currency}
          onChangeCurrency={setCurrency}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenRateCard={() => setRateDrawerOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'advisor' && (
            <AdvisorModule
              inputs={advisorInputs}
              onChangeInputs={setAdvisorInputs}
              rateCard={rateCard}
              currency={currency}
              isDark={isDark}
              onSendToComparator={handleSendToComparator}
            />
          )}

          {activeTab === 'comparator' && (
            <CostComparatorModule
              inputs={costInputs}
              onChangeInputs={setCostInputs}
              rateCard={rateCard}
              currency={currency}
              isDark={isDark}
              rollVariant={rollVariant}
              scenarios={scenarios}
              onSaveScenario={handleSaveScenario}
              onDeleteScenario={handleDeleteScenario}
              onOpenRateCard={() => setRateDrawerOpen(true)}
            />
          )}

          {activeTab === 'simulator' && (
            <AutoScalingModule
              rateCard={rateCard}
              currency={currency}
              isDark={isDark}
              policy={scalePolicy}
              onChangePolicy={setScalePolicy}
              rollDigits={rollVariant.lastTwoDigits || STUDENT_INFO.variantSeed}
            />
          )}

          {activeTab === 'reference' && (
            <LearnReferenceModule
              rateCard={rateCard}
              currency={currency}
              onOpenRateCard={() => setRateDrawerOpen(true)}
            />
          )}
        </main>

        {/* Submission Footer Badge */}
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm px-4 sm:px-6 py-3.5 no-print">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="inline-flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 font-mono">
                Built by {STUDENT_INFO.name} | Roll No: {STUDENT_INFO.rollNumber} | Variant:{' '}
                {rollVariant.lastTwoDigits || STUDENT_INFO.variantSeed}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {STUDENT_INFO.college} • Zero-Cost Client-Side Build
            </span>
          </div>
        </footer>
      </div>

      <RateCardDrawer
        open={rateDrawerOpen}
        onClose={() => setRateDrawerOpen(false)}
        rateCard={rateCard}
        onChangeRateCard={setRateCard}
        rollVariant={rollVariant}
        onChangeRollVariant={setRollVariant}
        onApplyVariantToComparator={handleSendToComparator}
      />
    </div>
  );
}
