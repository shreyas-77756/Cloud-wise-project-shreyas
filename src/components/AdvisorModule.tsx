import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Globe2,
  LayoutGrid,
  ListChecks,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { DEPLOYMENT_MODEL_META, SERVICE_MODEL_META } from '../data/defaults';
import type {
  AbesRateCard,
  AdvisorInputs,
  ControlLevel,
  CostInputs,
  Currency,
  ExpertiseLevel,
  SensitivityLevel,
  TimeToMarket,
  TrafficPattern,
} from '../types/cloudwise';
import { evaluateArchitecture } from '../utils/advisorEngine';
import { convertFromINR, formatCurrency } from '../utils/formatters';

interface AdvisorModuleProps {
  inputs: AdvisorInputs;
  onChangeInputs: (next: AdvisorInputs) => void;
  rateCard: AbesRateCard;
  currency: Currency;
  isDark: boolean;
  onSendToComparator: (workload: CostInputs) => void;
}

function PillGroup<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  options: { value: T; desc?: string }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-2">
      <div>
        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{label}</h4>
        <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                active
                  ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-300 shadow-xs ring-1 ring-blue-500/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold">{opt.value}</span>
                {active && <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 shrink-0" />}
              </div>
              {opt.desc && (
                <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {opt.desc}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const EXPERTISE_OPTS: { value: ExpertiseLevel; desc: string }[] = [
  { value: 'Low', desc: 'Minimal DevOps / infra team' },
  { value: 'Medium', desc: 'Full-stack & CI/CD fluent' },
  { value: 'High', desc: 'Dedicated SRE & K8s team' },
];

const CONTROL_OPTS: { value: ControlLevel; desc: string }[] = [
  { value: 'Low', desc: 'Standard workflows are fine' },
  { value: 'Medium', desc: 'Custom code & app configs' },
  { value: 'High', desc: 'Root OS, kernel & VPC access' },
];

const SENSITIVITY_OPTS: { value: SensitivityLevel; desc: string }[] = [
  { value: 'Public', desc: 'Open web, marketing & catalogs' },
  { value: 'Internal', desc: 'Corporate apps & team data' },
  { value: 'Strict Regulated', desc: 'PII, FinTech, HIPAA, Gov' },
];

const TRAFFIC_OPTS: { value: TrafficPattern; desc: string }[] = [
  { value: 'Steady', desc: 'Predictable constant load' },
  { value: 'Seasonal', desc: 'Exam / quarter / holiday peaks' },
  { value: 'Unpredictable Spikes', desc: 'Viral bursts & flash sales' },
];

const TTM_OPTS: { value: TimeToMarket; desc: string }[] = [
  { value: 'Immediate', desc: 'Ship in days, zero setup' },
  { value: 'Moderate', desc: 'Launch in 2–6 weeks' },
  { value: 'Flexible', desc: 'Long-term platform build' },
];

export function AdvisorModule({
  inputs,
  onChangeInputs,
  rateCard,
  currency,
  isDark,
  onSendToComparator,
}: AdvisorModuleProps) {
  const [mode, setMode] = useState<'live' | 'wizard'>('live');
  const [step, setStep] = useState<number>(1);

  const result = useMemo(
    () => evaluateArchitecture(inputs, rateCard, currency),
    [inputs, rateCard, currency]
  );

  const serviceMeta = SERVICE_MODEL_META[result.recommendedService];
  const deployMeta = DEPLOYMENT_MODEL_META[result.recommendedDeployment];

  const radarData = result.nistScores.map((s) => ({
    metric: s.label.replace('On-Demand Self-Service', 'On-Demand')
      .replace('Broad Network Access', 'Broad Access')
      .replace('Resource Pooling', 'Pooling')
      .replace('Rapid Elasticity', 'Elasticity')
      .replace('Measured Service', 'Metering'),
    score: s.score,
    fullMark: 100,
  }));

  const budgetDisplay = Math.round(convertFromINR(inputs.monthlyBudgetINR, currency, rateCard.usdToInr));
  const budgetMinDisplay = currency === 'INR' ? 10000 : 120;
  const budgetMaxDisplay = currency === 'INR' ? 300000 : 3600;
  const budgetStepDisplay = currency === 'INR' ? 5000 : 50;

  const setBudgetFromDisplay = (val: number) => {
    const inr = currency === 'USD' ? val * rateCard.usdToInr : val;
    onChangeInputs({ ...inputs, monthlyBudgetINR: Math.round(inr) });
  };

  const budgetFillPct = Math.min(
    100,
    Math.max(0, ((budgetDisplay - budgetMinDisplay) / (budgetMaxDisplay - budgetMinDisplay)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Mode toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Sparkles className="h-4 w-4 text-blue-500" />
          <span>
            Configure workload profile to compute optimal <strong className="text-slate-700 dark:text-slate-200">Service Model</strong>,{' '}
            <strong className="text-slate-700 dark:text-slate-200">Deployment Model</strong> &amp;{' '}
            <strong className="text-slate-700 dark:text-slate-200">NIST Scorecard</strong>.
          </span>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 text-xs font-semibold">
          <button
            onClick={() => setMode('live')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
              mode === 'live'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Live Panel
          </button>
          <button
            onClick={() => setMode('wizard')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
              mode === 'wizard'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Step-by-Step Wizard
          </button>
        </div>
      </div>

      {/* Main 12-col Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input Panel / Wizard */}
        <section className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
          {mode === 'wizard' && (
            <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-blue-600 dark:text-blue-400">Step {step} of 3</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {step === 1
                    ? 'Team & Governance'
                    : step === 2
                    ? 'Traffic & Compliance'
                    : 'Delivery & Budget'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-300"
                  style={{ width: `${(step / 3) * 100}%` }}
                />
              </div>
            </div>
          )}

          {(mode === 'live' || step === 1) && (
            <div className="space-y-5">
              <PillGroup
                label="Team Technical Expertise"
                hint="How comfortable is your team managing OS, networking & Kubernetes?"
                options={EXPERTISE_OPTS}
                value={inputs.expertise}
                onChange={(expertise) => onChangeInputs({ ...inputs, expertise })}
              />
              <PillGroup
                label="Control & Customization Needed"
                hint="Depth of stack customization required for your workload."
                options={CONTROL_OPTS}
                value={inputs.control}
                onChange={(control) => onChangeInputs({ ...inputs, control })}
              />
            </div>
          )}

          {(mode === 'live' || step === 2) && (
            <div className="space-y-5">
              <PillGroup
                label="Data Sensitivity & Compliance"
                hint="Regulatory, residency, and privacy posture of your data."
                options={SENSITIVITY_OPTS}
                value={inputs.sensitivity}
                onChange={(sensitivity) => onChangeInputs({ ...inputs, sensitivity })}
              />
              <PillGroup
                label="Traffic Pattern"
                hint="Expected request concurrency and seasonal variability."
                options={TRAFFIC_OPTS}
                value={inputs.traffic}
                onChange={(traffic) => onChangeInputs({ ...inputs, traffic })}
              />
            </div>
          )}

          {(mode === 'live' || step === 3) && (
            <div className="space-y-5">
              <PillGroup
                label="Time-to-Market Priority"
                hint="How quickly must this workload reach production users?"
                options={TTM_OPTS}
                value={inputs.timeToMarket}
                onChange={(timeToMarket) => onChangeInputs({ ...inputs, timeToMarket })}
              />

              {/* Budget slider */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-emerald-500" />
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Monthly Budget Limit
                    </h4>
                  </div>
                  <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(inputs.monthlyBudgetINR, currency, rateCard.usdToInr, { decimals: 0 })}
                  </span>
                </div>
                <input
                  type="range"
                  className="cw-slider w-full"
                  min={budgetMinDisplay}
                  max={budgetMaxDisplay}
                  step={budgetStepDisplay}
                  value={Math.min(budgetMaxDisplay, Math.max(budgetMinDisplay, budgetDisplay))}
                  onChange={(e) => setBudgetFromDisplay(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, #3b82f6 0%, #06b6d4 ${budgetFillPct}%, ${
                      isDark ? '#1e293b' : '#cbd5e1'
                    } ${budgetFillPct}%)`,
                  }}
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>{formatCurrency(currency === 'USD' ? budgetMinDisplay * rateCard.usdToInr : budgetMinDisplay, currency, rateCard.usdToInr, { compact: true })}</span>
                  <span>{formatCurrency(currency === 'USD' ? budgetMaxDisplay * rateCard.usdToInr : budgetMaxDisplay, currency, rateCard.usdToInr, { compact: true })}</span>
                </div>
              </div>
            </div>
          )}

          {mode === 'wizard' && (
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                disabled={step === 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </button>
              {step < 3 ? (
                <button
                  onClick={() => setStep((s) => Math.min(3, s + 1))}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  Next Step
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={() => onSendToComparator(result.suggestedWorkload)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  Estimate Costs
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </section>

        {/* Right: Recommendations & NIST Scorecard */}
        <section className="xl:col-span-7 space-y-5">
          {/* Top Recommendation Hero Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Service Model Card */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
              <div
                className="absolute top-0 right-0 h-28 w-28 rounded-full blur-3xl opacity-20 pointer-events-none"
                style={{ backgroundColor: serviceMeta.color }}
              />
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    <Cpu className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Recommended Service Model
                    </p>
                    <h3 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {result.recommendedService}
                    </h3>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums ${serviceMeta.bgSoft}`}>
                  <TrendingUp className="h-3 w-3" />
                  {result.serviceConfidence}% match
                </span>
              </div>

              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-3">
                {serviceMeta.title} — {serviceMeta.subtitle}
              </p>

              {/* Score Distribution Bars */}
              <div className="space-y-2 mb-4">
                {result.serviceScores.map((entry) => (
                  <div key={entry.model} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {entry.model}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {entry.percentage}% share
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${entry.percentage}%`,
                          backgroundColor: SERVICE_MODEL_META[entry.model].color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <ul className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                {result.serviceReasoning.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Deployment Model Card */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
              <div
                className="absolute top-0 right-0 h-28 w-28 rounded-full blur-3xl opacity-20 pointer-events-none"
                style={{ backgroundColor: deployMeta.color }}
              />
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                    <Globe2 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Recommended Deployment
                    </p>
                    <h3 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {result.recommendedDeployment}
                    </h3>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2.5 py-1 text-xs font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                  {result.deploymentConfidence}% fit
                </span>
              </div>

              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-3">
                {deployMeta.subtitle}
              </p>

              {/* Deployment Score Bars */}
              <div className="space-y-2 mb-4">
                {result.deploymentScores.map((entry) => (
                  <div key={entry.model} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {entry.model}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {entry.percentage}% share
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${entry.percentage}%`,
                          backgroundColor: DEPLOYMENT_MODEL_META[entry.model].color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <ul className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                {result.deploymentReasoning.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-cyan-500 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Budget fit callout + handoff CTA */}
          <div
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 ${
              result.budgetFit === 'optimal'
                ? 'border-emerald-500/25 bg-emerald-500/5'
                : result.budgetFit === 'tight'
                ? 'border-amber-500/25 bg-amber-500/5'
                : 'border-rose-500/25 bg-rose-500/5'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.budgetFit === 'optimal' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    result.budgetFit === 'tight' ? 'text-amber-500' : 'text-rose-500'
                  }`}
                />
              )}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Budget Alignment:{' '}
                  {result.budgetFit === 'optimal'
                    ? 'Healthy Margin'
                    : result.budgetFit === 'tight'
                    ? 'Near Ceiling'
                    : 'Over Cap — Right-Size Recommended'}
                </h4>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {result.budgetNote}
                </p>
              </div>
            </div>
            <button
              onClick={() => onSendToComparator(result.suggestedWorkload)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 transition cursor-pointer"
            >
              Price in Comparator
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* NIST Cloud Characteristics Scorecard */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  NIST SP 800-145 Essential Characteristics Scorecard
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  How {result.recommendedService} on {result.recommendedDeployment} leverages the 5 pillars of cloud computing
                </p>
              </div>
              <span className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                Avg:{' '}
                {Math.round(
                  result.nistScores.reduce((acc, s) => acc + s.score, 0) / result.nistScores.length
                )}
                /100
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                    <PolarGrid stroke={isDark ? '#334155' : '#cbd5e1'} />
                    <PolarAngleAxis
                      dataKey="metric"
                      tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 600 }}
                    />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      name="NIST Score"
                      dataKey="score"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="#3b82f6"
                      fillOpacity={0.28}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="md:col-span-7 space-y-2.5">
                {result.nistScores.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            item.rating === 'High'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : item.rating === 'Moderate'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {item.rating}
                        </span>
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                          {item.score}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mb-1.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-500"
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {item.leverageNote}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
