import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  TrendingDown,
  Zap,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TRAFFIC_PRESETS } from '../data/defaults';
import type {
  AbesRateCard,
  AutoScalePolicy,
  Currency,
  ScalingAction,
  TrafficPresetId,
} from '../types/cloudwise';
import { convertFromINR, formatCurrency, formatHour } from '../utils/formatters';
import { runAutoScaleSimulation } from '../utils/simulatorEngine';

interface AutoScalingModuleProps {
  rateCard: AbesRateCard;
  currency: Currency;
  isDark: boolean;
  policy: AutoScalePolicy;
  onChangePolicy: (next: AutoScalePolicy) => void;
  rollDigits: string;
}

const ACTION_BADGE: Record<
  ScalingAction,
  { label: string; cls: string }
> = {
  SCALE_OUT: {
    label: 'SCALE OUT',
    cls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  },
  SCALE_IN: {
    label: 'SCALE IN',
    cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  },
  COOLDOWN: {
    label: 'COOLDOWN',
    cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  },
  AT_MAX: {
    label: 'AT MAX',
    cls: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
  },
  AT_MIN: {
    label: 'MIN FLOOR',
    cls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
  },
  STEADY: {
    label: 'STEADY',
    cls: 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20',
  },
};

export function AutoScalingModule({
  rateCard,
  currency,
  isDark,
  policy,
  onChangePolicy,
  rollDigits,
}: AutoScalingModuleProps) {
  const [presetId, setPresetId] = useState<TrafficPresetId>('flash-sale');
  const preset = TRAFFIC_PRESETS.find((p) => p.id === presetId) ?? TRAFFIC_PRESETS[0];

  const [spikeHour, setSpikeHour] = useState(preset.defaultSpikeHour);
  const [spikeIntensity, setSpikeIntensity] = useState(preset.defaultSpikeIntensity);
  const [currentHour, setCurrentHour] = useState(23);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(2);
  const [metricView, setMetricView] = useState<'cpu' | 'requests'>('cpu');

  // Keep hourly instance cost synced with rate card unless user edited policy specifically
  const effectivePolicy = useMemo(
    () => ({ ...policy, instanceHourlyCostINR: rateCard.simInstanceHourlyINR }),
    [policy, rateCard.simInstanceHourlyINR]
  );

  const summary = useMemo(
    () => runAutoScaleSimulation(preset, effectivePolicy, spikeHour, spikeIntensity),
    [preset, effectivePolicy, spikeHour, spikeIntensity]
  );

  useEffect(() => {
    if (!isPlaying) return;
    const ms = speed === 4 ? 260 : speed === 2 ? 520 : 950;
    const timer = window.setInterval(() => {
      setCurrentHour((h) => {
        if (h >= 23) {
          setIsPlaying(false);
          return 23;
        }
        return h + 1;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed]);

  const handleSelectPreset = (id: TrafficPresetId) => {
    const nextPreset = TRAFFIC_PRESETS.find((p) => p.id === id) ?? TRAFFIC_PRESETS[0];
    setPresetId(id);
    setSpikeHour(nextPreset.defaultSpikeHour);
    setSpikeIntensity(nextPreset.defaultSpikeIntensity);
    setIsPlaying(false);
    setCurrentHour(23);
  };

  const handlePlayToggle = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentHour >= 23) setCurrentHour(0);
      setIsPlaying(true);
    }
  };

  const handleStep = () => {
    setIsPlaying(false);
    setCurrentHour((h) => (h >= 23 ? 0 : h + 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentHour(0);
  };

  const visibleTicks = summary.ticks.slice(0, currentHour + 1);
  const currentTick = summary.ticks[currentHour] ?? summary.ticks[23];
  const visibleEvents = summary.events.slice(0, currentHour + 1).reverse();

  const hourlyCostChart = visibleTicks.map((t) => ({
    timeLabel: t.timeLabel,
    AutoScaled: Number(convertFromINR(t.autoScaledCostINR, currency, rateCard.usdToInr).toFixed(2)),
    StaticPeak: Number(convertFromINR(t.staticPeakCostINR, currency, rateCard.usdToInr).toFixed(2)),
  }));

  const currentAutoTotal = currentTick?.cumulativeAutoCostINR ?? 0;
  const currentStaticTotal = currentTick?.cumulativeStaticCostINR ?? 0;
  const currentSaved = Math.max(0, currentStaticTotal - currentAutoTotal);
  const currentWastePct =
    currentStaticTotal > 0 ? ((currentSaved / currentStaticTotal) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Traffic Presets Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {TRAFFIC_PRESETS.map((p) => {
          const active = p.id === presetId;
          return (
            <button
              key={p.id}
              onClick={() => handleSelectPreset(p.id)}
              className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                active
                  ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-slate-900 dark:text-white">{p.name}</span>
                {active && <Zap className="h-3.5 w-3.5 text-blue-500 shrink-0" />}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {p.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Cloud Economics Savings KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Auto-Scaled Cost ({currentHour + 1}h)</span>
            <Activity className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(currentAutoTotal, currency, rateCard.usdToInr, { decimals: 0 })}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Full 24h: {formatCurrency(summary.autoScaledTotalINR, currency, rateCard.usdToInr, { decimals: 0 })} •{' '}
            {summary.totalInstanceHours} inst-hrs
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Static Peak Cost (Max × {currentHour + 1}h)</span>
            <ShieldAlert className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(currentStaticTotal, currency, rateCard.usdToInr, { decimals: 0 })}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Running {policy.maxInstances} nodes flat • {policy.maxInstances * 24} inst-hrs/day
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 mb-1 font-medium">
            <span>Money Saved</span>
            <TrendingDown className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatCurrency(currentSaved, currency, rateCard.usdToInr, { decimals: 0 })}
          </div>
          <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 mt-0.5 tabular-nums">
            Monthly proj.:{' '}
            {formatCurrency(summary.savingsINR * 30, currency, rateCard.usdToInr, { compact: true })}{' '}
            saved
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-cyan-700 dark:text-cyan-400 mb-1 font-medium">
            <span>Waste Eliminated</span>
            <Gauge className="h-4 w-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-cyan-600 dark:text-cyan-400 tabular-nums">
            {currentWastePct}%
          </div>
          <p className="text-[11px] text-cyan-700/80 dark:text-cyan-300/80 mt-0.5 tabular-nums">
            {summary.scaleOutCount} scale-out • {summary.scaleInCount} scale-in events
          </p>
        </div>
      </div>

      {/* Main Layout: Controls + Dual-Axis Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Policy Controls Sidebar */}
        <section className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Auto-Scaling Policy Controls
            </h3>
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-600 dark:text-cyan-400">
                Variant #{rollDigits}
              </span>
              <span className="rounded-md bg-blue-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                {formatCurrency(rateCard.simInstanceHourlyINR, currency, rateCard.usdToInr)}/inst/hr
              </span>
            </div>
          </div>

          {/* Custom Spike Controls */}
          <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-orange-600 dark:text-orange-400">
              <Flame className="h-3.5 w-3.5" />
              Custom Traffic Spike Injector
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-300">Spike Intensity</span>
                <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                  +{spikeIntensity}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                step={5}
                value={spikeIntensity}
                onChange={(e) => setSpikeIntensity(Number(e.target.value))}
                className="cw-slider w-full"
                style={{
                  background: `linear-gradient(to right, #f97316 0%, #ef4444 ${(spikeIntensity / 120) * 100}%, ${
                    isDark ? '#1e293b' : '#cbd5e1'
                  } ${(spikeIntensity / 120) * 100}%)`,
                }}
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-300">Peak Spike Hour</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {formatHour(spikeHour)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={23}
                step={1}
                value={spikeHour}
                onChange={(e) => setSpikeHour(Number(e.target.value))}
                className="cw-slider w-full"
                style={{
                  background: `linear-gradient(to right, #f97316 0%, #ef4444 ${(spikeHour / 23) * 100}%, ${
                    isDark ? '#1e293b' : '#cbd5e1'
                  } ${(spikeHour / 23) * 100}%)`,
                }}
              />
            </label>
          </div>

          {/* Min / Max / Thresholds / Cooldown */}
          <div className="space-y-3.5">
            <label className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Min Instances</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {policy.minInstances}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={Math.min(8, policy.maxInstances)}
                step={1}
                value={policy.minInstances}
                onChange={(e) =>
                  onChangePolicy({ ...policy, minInstances: Number(e.target.value) })
                }
                className="cw-slider w-full bg-slate-200 dark:bg-slate-800"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Max Instances</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {policy.maxInstances}
                </span>
              </div>
              <input
                type="range"
                min={Math.max(2, policy.minInstances)}
                max={20}
                step={1}
                value={policy.maxInstances}
                onChange={(e) =>
                  onChangePolicy({ ...policy, maxInstances: Number(e.target.value) })
                }
                className="cw-slider w-full bg-slate-200 dark:bg-slate-800"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Scale-Out CPU Threshold
                </span>
                <span className="font-mono font-bold text-rose-500">
                  {policy.scaleOutThreshold}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={95}
                step={1}
                value={policy.scaleOutThreshold}
                onChange={(e) =>
                  onChangePolicy({
                    ...policy,
                    scaleOutThreshold: Math.max(
                      policy.scaleInThreshold + 15,
                      Number(e.target.value)
                    ),
                  })
                }
                className="cw-slider w-full bg-slate-200 dark:bg-slate-800"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Scale-In CPU Threshold
                </span>
                <span className="font-mono font-bold text-emerald-500">
                  {policy.scaleInThreshold}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={55}
                step={1}
                value={policy.scaleInThreshold}
                onChange={(e) =>
                  onChangePolicy({
                    ...policy,
                    scaleInThreshold: Math.min(
                      policy.scaleOutThreshold - 15,
                      Number(e.target.value)
                    ),
                  })
                }
                className="cw-slider w-full bg-slate-200 dark:bg-slate-800"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Cooldown Period
                </span>
                <span className="font-mono font-bold text-amber-500">
                  {policy.cooldownHours} hr{policy.cooldownHours === 1 ? '' : 's'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={policy.cooldownHours}
                onChange={(e) =>
                  onChangePolicy({ ...policy, cooldownHours: Number(e.target.value) })
                }
                className="cw-slider w-full bg-slate-200 dark:bg-slate-800"
              />
            </label>
          </div>

          {/* Playback Controls */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-blue-500" />
                Simulation Clock
              </span>
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                {formatHour(currentHour)} / 23:00
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={23}
              step={1}
              value={currentHour}
              onChange={(e) => {
                setIsPlaying(false);
                setCurrentHour(Number(e.target.value));
              }}
              className="cw-slider w-full"
              style={{
                background: `linear-gradient(to right, #3b82f6 0%, #06b6d4 ${(currentHour / 23) * 100}%, ${
                  isDark ? '#1e293b' : '#cbd5e1'
                } ${(currentHour / 23) * 100}%)`,
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handlePlayToggle}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition cursor-pointer"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pause' : currentHour >= 23 ? 'Replay' : 'Play'}
              </button>
              <button
                onClick={handleStep}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Step +1 hour"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Step
              </button>
              <button
                onClick={handleReset}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Reset to 00:00"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
                {([1, 2, 4] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s)}
                    className={`rounded-md px-1.5 py-1 cursor-pointer ${
                      speed === s
                        ? 'bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right: Dual-Axis Composed Chart */}
        <section className="xl:col-span-8 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  24-Hour {metricView === 'cpu' ? 'CPU Utilization (%)' : 'Incoming Traffic (RPS)'} vs. Active Instances
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live tick: <strong className="font-mono text-slate-800 dark:text-slate-200">{currentTick.timeLabel}</strong> •{' '}
                  {currentTick.requests} RPS • {currentTick.cpuPct}% CPU •{' '}
                  {currentTick.activeInstances} active node{currentTick.activeInstances > 1 ? 's' : ''}
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-semibold">
                <button
                  onClick={() => setMetricView('cpu')}
                  className={`rounded-md px-2.5 py-1 cursor-pointer ${
                    metricView === 'cpu'
                      ? 'bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  CPU %
                </button>
                <button
                  onClick={() => setMetricView('requests')}
                  className={`rounded-md px-2.5 py-1 cursor-pointer ${
                    metricView === 'requests'
                      ? 'bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  RPS
                </button>
              </div>
            </div>

            <div className="h-76 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={summary.ticks} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cpuAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#1e293b' : '#e2e8f0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="timeLabel"
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={metricView === 'cpu' ? [0, 100] : [0, 'auto']}
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (metricView === 'cpu' ? `${v}%` : `${v}`)}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, Math.max(policy.maxInstances + 1, 6)]}
                    allowDecimals={false}
                    tick={{ fill: '#10b981', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}n`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />

                  {metricView === 'cpu' && (
                    <>
                      <ReferenceLine
                        yAxisId="left"
                        y={policy.scaleOutThreshold}
                        stroke="#ef4444"
                        strokeDasharray="4 4"
                        label={{
                          value: `Out ${policy.scaleOutThreshold}%`,
                          fill: '#ef4444',
                          fontSize: 10,
                          position: 'insideTopLeft',
                        }}
                      />
                      <ReferenceLine
                        yAxisId="left"
                        y={policy.scaleInThreshold}
                        stroke="#10b981"
                        strokeDasharray="4 4"
                        label={{
                          value: `In ${policy.scaleInThreshold}%`,
                          fill: '#10b981',
                          fontSize: 10,
                          position: 'insideBottomLeft',
                        }}
                      />
                    </>
                  )}

                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey={metricView === 'cpu' ? 'cpuPct' : 'requests'}
                    name={metricView === 'cpu' ? 'CPU Load (%)' : 'Incoming RPS'}
                    stroke="#3b82f6"
                    strokeWidth={2.2}
                    fill="url(#cpuAreaGrad)"
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="right"
                    type="stepAfter"
                    dataKey="activeInstances"
                    name="Active Instances"
                    stroke="#10b981"
                    strokeWidth={2.6}
                    dot={{ r: 2.5, fill: '#10b981' }}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                  />
                  <ReferenceLine
                    yAxisId="left"
                    x={currentTick.timeLabel}
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                  />
                  <ReferenceDot
                    yAxisId="right"
                    x={currentTick.timeLabel}
                    y={currentTick.activeInstances}
                    r={5.5}
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Hourly Spend Comparison Mini-Chart */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
              Hourly Cost Comparison: Auto-Scaled vs. Static Peak Provisioning
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Shaded gap illustrates reclaimed idle compute spend every hour
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyCostChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#1e293b' : '#e2e8f0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="timeLabel"
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="StaticPeak"
                    name="Static Peak (Max)"
                    fill={isDark ? '#334155' : '#cbd5e1'}
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="AutoScaled"
                    name="Auto-Scaled"
                    fill="#3b82f6"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      {/* Real-time Scaling Event Log */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Real-Time Scaling Event Log
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chronological policy decisions up to {formatHour(currentHour)} (newest first)
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 text-rose-500">
              <ArrowUpRight className="h-3.5 w-3.5" /> {summary.scaleOutCount} Scale-Out
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-500">
              <ArrowDownRight className="h-3.5 w-3.5" /> {summary.scaleInCount} Scale-In
            </span>
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800">
          {visibleEvents.map((ev) => {
            const badge = ACTION_BADGE[ev.action];
            return (
              <div
                key={ev.hour}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition ${
                  ev.hour === currentHour
                    ? 'bg-blue-500/8'
                    : ev.action === 'SCALE_OUT' || ev.action === 'SCALE_IN'
                    ? 'bg-slate-50/60 dark:bg-slate-950/40'
                    : ''
                }`}
              >
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 shrink-0">
                    {ev.timeLabel}
                  </span>
                  <span
                    className={`inline-flex shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">{ev.message}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  {ev.requests} RPS
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
