import { useMemo, useState } from 'react';
import {
  Award,
  BookmarkPlus,
  Building2,
  Check,
  Clock,
  Cpu,
  Download,
  FileJson,
  FileSpreadsheet,
  HardDrive,
  Hash,
  MemoryStick,
  Network,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SERVICE_MODEL_META } from '../data/defaults';
import type {
  AbesRateCard,
  CostInputs,
  Currency,
  RollVariantConfig,
  SavedScenario,
} from '../types/cloudwise';
import {
  buildCumulativeTcoSeries,
  calculateAllCosts,
  exportReportCSV,
  exportReportJSON,
} from '../utils/costEngine';
import { convertFromINR, formatCurrency } from '../utils/formatters';

interface CostComparatorModuleProps {
  inputs: CostInputs;
  onChangeInputs: (next: CostInputs) => void;
  rateCard: AbesRateCard;
  currency: Currency;
  isDark: boolean;
  rollVariant: RollVariantConfig;
  scenarios: SavedScenario[];
  onSaveScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (id: string) => void;
  onOpenRateCard: () => void;
}

function SliderControl({
  icon: Icon,
  label,
  value,
  min,
  max,
  step,
  unit,
  isDark,
  onChange,
}: {
  icon: typeof Cpu;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  isDark: boolean;
  onChange: (val: number) => void;
}) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return (
    <div className="space-y-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 text-blue-500 shrink-0" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
            {label}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (Number.isFinite(parsed)) {
                onChange(Math.min(max, Math.max(min, parsed)));
              }
            }}
            className="w-16 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-right font-mono text-xs font-bold text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
          />
          <span className="text-[11px] font-mono text-slate-400 w-9">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        className="cw-slider w-full"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, #3b82f6 0%, #06b6d4 ${pct}%, ${
            isDark ? '#1e293b' : '#cbd5e1'
          } ${pct}%)`,
        }}
      />
    </div>
  );
}

export function CostComparatorModule({
  inputs,
  onChangeInputs,
  rateCard,
  currency,
  isDark,
  rollVariant,
  scenarios,
  onSaveScenario,
  onDeleteScenario,
  onOpenRateCard,
}: CostComparatorModuleProps) {
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [includeOnPrem, setIncludeOnPrem] = useState(true);
  const [scenarioName, setScenarioName] = useState('');
  const [showSaveBox, setShowSaveBox] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const results = useMemo(() => calculateAllCosts(inputs, rateCard), [inputs, rateCard]);
  const multiplier = period === 'annual' ? 12 : 1;

  const modelKeys = includeOnPrem
    ? (['IaaS', 'PaaS', 'SaaS', 'On-Premises'] as const)
    : (['IaaS', 'PaaS', 'SaaS'] as const);

  const chartData = useMemo(() => {
    const conv = (v: number) =>
      Math.round(convertFromINR(v * multiplier, currency, rateCard.usdToInr));
    return modelKeys.map((key) => {
      const m = results[key];
      return {
        name: key,
        Compute: conv(m.computeINR),
        Storage: conv(m.storageINR),
        Network: conv(m.networkINR),
        'Mgmt / License': conv(m.overheadINR),
      };
    });
  }, [results, modelKeys, multiplier, currency, rateCard.usdToInr]);

  const tcoSeries = useMemo(() => {
    const raw = buildCumulativeTcoSeries(results, 36);
    const conv = (v: number) => Math.round(convertFromINR(v, currency, rateCard.usdToInr));
    return raw.map((p) => ({
      month: p.month,
      IaaS: conv(p.IaaS),
      PaaS: conv(p.PaaS),
      SaaS: conv(p.SaaS),
      'On-Prem': conv(p.OnPrem),
    }));
  }, [results, currency, rateCard.usdToInr]);

  const handleSave = () => {
    const label =
      scenarioName.trim() ||
      `Roll #${rollVariant.lastTwoDigits} • ${inputs.vcpus}vCPU/${inputs.ramGB}GB`;
    const next: SavedScenario = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: label,
      createdAt: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      inputs: { ...inputs },
      iaasMonthlyINR: results.IaaS.monthlyTotalINR,
      paasMonthlyINR: results.PaaS.monthlyTotalINR,
      saasMonthlyINR: results.SaaS.monthlyTotalINR,
      onPremMonthlyINR: results['On-Premises'].monthlyTotalINR,
      bestModel: results.bestCloudModel,
      rollTag: `#${rollVariant.lastTwoDigits}`,
    };
    onSaveScenario(next);
    setScenarioName('');
    setShowSaveBox(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const potentialSavingsINR =
    (results.highestCloudMonthlyINR - results.lowestCloudMonthlyINR) * multiplier;

  return (
    <div className="space-y-6">
      {/* Roll Number Variant Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-cyan-500/10 p-4 no-print">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white font-mono text-sm font-bold shadow-sm">
            #{rollVariant.lastTwoDigits}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {rollVariant.label}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                <Hash className="h-3 w-3" />
                ABES Cloud Rate Card
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 font-mono">
              {rollVariant.workload.vcpus} vCPUs • {rollVariant.workload.ramGB} GB RAM •{' '}
              {rollVariant.workload.storageGB} GB SSD • {rollVariant.workload.bandwidthGB} GB BW •{' '}
              {rollVariant.workload.activeUsers} users • {rollVariant.workload.monthlyHours} hrs
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => onChangeInputs({ ...rollVariant.workload })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load Variant
          </button>
          <button
            onClick={onOpenRateCard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Edit Rates
          </button>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {/* Billing Period */}
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 text-xs font-semibold">
            {(['monthly', 'annual'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-1.5 capitalize transition cursor-pointer ${
                  period === p
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* On-Premises Toggle */}
          <button
            onClick={() => setIncludeOnPrem((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              includeOnPrem
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            {includeOnPrem ? 'On-Prem CapEx: ON' : 'Compare On-Prem CapEx'}
          </button>
        </div>

        <div className="flex items-center gap-2 relative">
          <button
            onClick={() => setShowSaveBox((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition cursor-pointer shadow-xs"
          >
            {savedNotice ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Saved!
              </>
            ) : (
              <>
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save Scenario
              </>
            )}
          </button>

          <div className="relative">
            <button
              onClick={() => setExportOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export Report
            </button>
            {exportOpen && (
              <div
                className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xl z-20"
                onMouseLeave={() => setExportOpen(false)}
              >
                <button
                  onClick={() => {
                    exportReportJSON(
                      inputs,
                      rateCard,
                      results,
                      currency,
                      `roll-${rollVariant.lastTwoDigits}`,
                      scenarios
                    );
                    setExportOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileJson className="h-4 w-4 text-blue-500" />
                  Download JSON
                </button>
                <button
                  onClick={() => {
                    exportReportCSV(
                      inputs,
                      rateCard,
                      results,
                      currency,
                      `roll-${rollVariant.lastTwoDigits}`
                    );
                    setExportOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                  Download CSV
                </button>
                <button
                  onClick={() => {
                    setExportOpen(false);
                    setTimeout(() => window.print(), 100);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-violet-500" />
                  Print / Save PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Save Scenario Drawer */}
      {showSaveBox && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 no-print">
          <input
            type="text"
            placeholder={`Scenario name (e.g., Production Peak — Roll #${rollVariant.lastTwoDigits})`}
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          />
          <button
            onClick={handleSave}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
          >
            Save to Browser
          </button>
          <button
            onClick={() => setShowSaveBox(false)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Sliders Grid */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Workload Capacity Parameters
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Best value cloud model:{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {results.bestCloudModel}
            </strong>{' '}
            (saves {formatCurrency(potentialSavingsINR, currency, rateCard.usdToInr, { decimals: 0 })}/
            {period === 'annual' ? 'yr' : 'mo'} vs highest cloud tier)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          <SliderControl
            icon={Cpu}
            label="vCPU Cores"
            value={inputs.vcpus}
            min={1}
            max={64}
            step={1}
            unit="cores"
            isDark={isDark}
            onChange={(vcpus) => onChangeInputs({ ...inputs, vcpus })}
          />
          <SliderControl
            icon={MemoryStick}
            label="Memory (RAM)"
            value={inputs.ramGB}
            min={2}
            max={256}
            step={2}
            unit="GB"
            isDark={isDark}
            onChange={(ramGB) => onChangeInputs({ ...inputs, ramGB })}
          />
          <SliderControl
            icon={HardDrive}
            label="SSD Storage"
            value={inputs.storageGB}
            min={50}
            max={5000}
            step={50}
            unit="GB"
            isDark={isDark}
            onChange={(storageGB) => onChangeInputs({ ...inputs, storageGB })}
          />
          <SliderControl
            icon={Network}
            label="Monthly Bandwidth"
            value={inputs.bandwidthGB}
            min={50}
            max={10000}
            step={50}
            unit="GB"
            isDark={isDark}
            onChange={(bandwidthGB) => onChangeInputs({ ...inputs, bandwidthGB })}
          />
          <SliderControl
            icon={Users}
            label="Active Users"
            value={inputs.activeUsers}
            min={5}
            max={1000}
            step={5}
            unit="users"
            isDark={isDark}
            onChange={(activeUsers) => onChangeInputs({ ...inputs, activeUsers })}
          />
          <SliderControl
            icon={Clock}
            label="Monthly Operating Hours"
            value={inputs.monthlyHours}
            min={50}
            max={744}
            step={10}
            unit="hrs"
            isDark={isDark}
            onChange={(monthlyHours) => onChangeInputs({ ...inputs, monthlyHours })}
          />
        </div>
      </section>

      {/* Side-by-Side Comparison Cards */}
      <div
        className={`grid grid-cols-1 md:grid-cols-2 ${
          includeOnPrem ? '2xl:grid-cols-4' : 'xl:grid-cols-3'
        } gap-4`}
      >
        {modelKeys.map((key) => {
          const item = results[key];
          const isBest = key === results.bestCloudModel;
          const accentColor =
            key === 'On-Premises' ? '#f59e0b' : SERVICE_MODEL_META[key].color;
          const displayTotal = item.monthlyTotalINR * multiplier;

          return (
            <div
              key={key}
              className={`relative flex flex-col rounded-2xl border p-5 bg-white dark:bg-slate-900 shadow-xs transition-all print-card ${
                isBest
                  ? 'border-emerald-500/60 ring-1 ring-emerald-500/25'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {isBest && (
                <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                  <Award className="h-3 w-3" />
                  Best Value
                </span>
              )}

              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className="inline-flex h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="text-[11px] font-mono text-slate-400">
                  {period === 'annual' ? '12-month TCO' : `${inputs.monthlyHours}h billed`}
                </span>
              </div>

              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{key}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{item.tagline}</p>

              <div className="mb-4">
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums font-mono">
                  {formatCurrency(displayTotal, currency, rateCard.usdToInr, { decimals: 0 })}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {period === 'monthly'
                    ? `${formatCurrency(item.annualTotalINR, currency, rateCard.usdToInr, { compact: true })}/year`
                    : `${formatCurrency(item.monthlyTotalINR, currency, rateCard.usdToInr, { decimals: 0 })}/month`}{' '}
                  • {formatCurrency(item.perUserMonthlyINR, currency, rateCard.usdToInr, { decimals: 0 })}/user/mo
                </p>
                {item.capExUpfrontINR !== undefined && (
                  <p className="mt-1 inline-block rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                    Upfront CapEx: {formatCurrency(item.capExUpfrontINR, currency, rateCard.usdToInr, { compact: true })}
                  </p>
                )}
              </div>

              {/* Line-item breakdown */}
              <dl className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Compute</dt>
                  <dd className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(item.computeINR * multiplier, currency, rateCard.usdToInr, { decimals: 0 })}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Storage</dt>
                  <dd className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(item.storageINR * multiplier, currency, rateCard.usdToInr, { decimals: 0 })}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Network / Egress</dt>
                  <dd className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(item.networkINR * multiplier, currency, rateCard.usdToInr, { decimals: 0 })}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">
                    {key === 'SaaS' ? 'Seat Licensing' : 'Mgmt / Overhead'}
                  </dt>
                  <dd className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(item.overheadINR * multiplier, currency, rateCard.usdToInr, { decimals: 0 })}
                  </dd>
                </div>
              </dl>

              <ul className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
                {item.highlights.map((h, i) => (
                  <li key={i} className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-blue-500 shrink-0" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className={`grid grid-cols-1 ${includeOnPrem ? 'xl:grid-cols-12' : ''} gap-5`}>
        {/* Stacked Cost Breakdown Bar Chart */}
        <section
          className={`${
            includeOnPrem ? 'xl:col-span-7' : ''
          } rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card`}
        >
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Cost Breakdown by Layer ({period === 'annual' ? 'Annual' : 'Monthly'}, {currency})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Stacked comparison of Compute, Storage, Network Egress &amp; Management/License Overhead
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#1e293b' : '#e2e8f0'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    currency === 'INR'
                      ? v >= 100000
                        ? `₹${(v / 100000).toFixed(1)}L`
                        : `₹${(v / 1000).toFixed(0)}k`
                      : v >= 1000
                      ? `$${(v / 1000).toFixed(1)}k`
                      : `$${v}`
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [
                    currency === 'INR'
                      ? `₹${value.toLocaleString('en-IN')}`
                      : `$${value.toLocaleString('en-US')}`,
                    '',
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Compute" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Storage" stackId="a" fill="#06b6d4" />
                <Bar dataKey="Network" stackId="a" fill="#8b5cf6" />
                <Bar dataKey="Mgmt / License" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 36-Month Cumulative TCO (On-Prem CapEx vs Cloud OpEx) */}
        {includeOnPrem && (
          <section className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                36-Month Cumulative TCO Curve
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upfront On-Premises CapEx hardware spike vs. pay-as-you-go Cloud OpEx
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={tcoSeries} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#1e293b' : '#e2e8f0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      currency === 'INR'
                        ? `₹${(v / 100000).toFixed(0)}L`
                        : `$${(v / 1000).toFixed(0)}k`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => [
                      currency === 'INR'
                        ? `₹${value.toLocaleString('en-IN')}`
                        : `$${value.toLocaleString('en-US')}`,
                      '',
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="On-Prem"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fill="#f59e0b"
                    fillOpacity={0.14}
                  />
                  <Area
                    type="monotone"
                    dataKey="IaaS"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="#3b82f6"
                    fillOpacity={0.1}
                  />
                  <Area
                    type="monotone"
                    dataKey="PaaS"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    fill="#8b5cf6"
                    fillOpacity={0.08}
                  />
                  <Area
                    type="monotone"
                    dataKey="SaaS"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="#10b981"
                    fillOpacity={0.08}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}
      </div>

      {/* Saved Scenarios Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Saved Scenarios ({scenarios.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Persisted in browser localStorage for side-by-side reviews and viva demos
            </p>
          </div>
        </div>

        {scenarios.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 text-center">
            <BookmarkPlus className="mx-auto h-6 w-6 text-slate-400 mb-2" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              No saved scenarios yet. Click <strong>Save Scenario</strong> above to snapshot this configuration.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Scenario</th>
                  <th className="py-2.5 px-3">Specs</th>
                  <th className="py-2.5 px-3 text-right">IaaS / mo</th>
                  <th className="py-2.5 px-3 text-right">PaaS / mo</th>
                  <th className="py-2.5 px-3 text-right">SaaS / mo</th>
                  <th className="py-2.5 px-3">Best</th>
                  <th className="py-2.5 pl-3 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {scenarios.map((sc) => (
                  <tr key={sc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{sc.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {sc.rollTag} • {sc.createdAt}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {sc.inputs.vcpus}C / {sc.inputs.ramGB}G / {sc.inputs.storageGB}GB / {sc.inputs.activeUsers}u
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(sc.iaasMonthlyINR, currency, rateCard.usdToInr, { decimals: 0 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(sc.paasMonthlyINR, currency, rateCard.usdToInr, { decimals: 0 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(sc.saasMonthlyINR, currency, rateCard.usdToInr, { decimals: 0 })}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        {sc.bestModel}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap no-print">
                      <button
                        onClick={() => onChangeInputs({ ...sc.inputs })}
                        className="mr-1.5 inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-400 cursor-pointer"
                        title="Load scenario"
                      >
                        <Upload className="h-3 w-3" />
                        Load
                      </button>
                      <button
                        onClick={() => onDeleteScenario(sc.id)}
                        className="inline-flex items-center rounded-md border border-rose-200 dark:border-rose-900/50 p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                        title="Delete scenario"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
