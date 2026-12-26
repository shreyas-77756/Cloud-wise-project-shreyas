import { useState } from 'react';
import {
  Check,
  Hash,
  RotateCcw,
  Server,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DEFAULT_ABES_RATE_CARD,
  DEFAULT_ROLL_VARIANT,
  STUDENT_INFO,
  generateVariantFromRoll,
} from '../data/defaults';
import type { AbesRateCard, CostInputs, RollVariantConfig } from '../types/cloudwise';

interface RateCardDrawerProps {
  open: boolean;
  onClose: () => void;
  rateCard: AbesRateCard;
  onChangeRateCard: (next: AbesRateCard) => void;
  rollVariant: RollVariantConfig;
  onChangeRollVariant: (next: RollVariantConfig) => void;
  onApplyVariantToComparator: (workload: CostInputs) => void;
}

interface FieldProps {
  label: string;
  unit: string;
  value: number;
  step?: number;
  min?: number;
  onChange: (val: number) => void;
}

function RateInput({ label, unit, value, step = 0.5, min = 0, onChange }: FieldProps) {
  return (
    <label className="block">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">{label}</span>
        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">{unit}</span>
      </div>
      <input
        type="number"
        step={step}
        min={min}
        value={value}
        onChange={(e) => {
          const parsed = parseFloat(e.target.value);
          onChange(Number.isFinite(parsed) && parsed >= min ? parsed : min);
        }}
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm font-mono text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      />
    </label>
  );
}

export function RateCardDrawer({
  open,
  onClose,
  rateCard,
  onChangeRateCard,
  rollVariant,
  onChangeRollVariant,
  onApplyVariantToComparator,
}: RateCardDrawerProps) {
  const [section, setSection] = useState<'rates' | 'variant'>('rates');
  const [appliedToast, setAppliedToast] = useState(false);

  if (!open) return null;

  const updateRate = <K extends keyof AbesRateCard>(key: K, val: number) => {
    onChangeRateCard({ ...rateCard, [key]: val });
  };

  const updateVariantField = <K extends keyof CostInputs>(key: K, val: number) => {
    onChangeRollVariant({
      ...rollVariant,
      workload: { ...rollVariant.workload, [key]: val },
    });
  };

  const handleApplyVariant = () => {
    onApplyVariantToComparator(rollVariant.workload);
    setAppliedToast(true);
    setTimeout(() => setAppliedToast(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />
      <div className="relative flex h-full w-full max-w-md flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <SlidersHorizontal className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                ABES Cloud Rate Card &amp; Variant
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Live edits recalculate all charts &amp; persist locally
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close rate card drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Switcher tabs */}
        <div className="px-5 pt-3 shrink-0">
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
            <button
              onClick={() => setSection('rates')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition cursor-pointer ${
                section === 'rates'
                  ? 'bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Server className="h-3.5 w-3.5" />
              Rate Card (INR)
            </button>
            <button
              onClick={() => setSection('variant')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition cursor-pointer ${
                section === 'variant'
                  ? 'bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
              Roll Variant #{rollVariant.lastTwoDigits}
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {section === 'rates' ? (
            <>
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">
                Base rates are entered in <strong>INR (₹)</strong> and auto-converted when you switch the header toggle to <strong>USD ($)</strong>. Paste your official ABES Cloud lab rate card values below.
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Core Infrastructure (IaaS)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <RateInput
                    label="vCPU Compute"
                    unit="₹/vCPU/hr"
                    step={0.1}
                    value={rateCard.vcpuPerHourINR}
                    onChange={(v) => updateRate('vcpuPerHourINR', v)}
                  />
                  <RateInput
                    label="Memory (RAM)"
                    unit="₹/GB/hr"
                    step={0.05}
                    value={rateCard.ramPerGBHourINR}
                    onChange={(v) => updateRate('ramPerGBHourINR', v)}
                  />
                  <RateInput
                    label="Block SSD Storage"
                    unit="₹/GB/mo"
                    step={0.5}
                    value={rateCard.storagePerGBMonthINR}
                    onChange={(v) => updateRate('storagePerGBMonthINR', v)}
                  />
                  <RateInput
                    label="Outbound Egress"
                    unit="₹/GB/mo"
                    step={0.5}
                    value={rateCard.bandwidthPerGBINR}
                    onChange={(v) => updateRate('bandwidthPerGBINR', v)}
                  />
                  <RateInput
                    label="Free Egress Tier"
                    unit="GB/mo"
                    step={10}
                    value={rateCard.freeBandwidthGB}
                    onChange={(v) => updateRate('freeBandwidthGB', v)}
                  />
                  <RateInput
                    label="IaaS Ops Overhead"
                    unit="% of infra"
                    step={1}
                    value={rateCard.iaasManagementPct}
                    onChange={(v) => updateRate('iaasManagementPct', v)}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Platform (PaaS) &amp; Software (SaaS)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <RateInput
                    label="PaaS Markup"
                    unit="% compute"
                    step={1}
                    value={rateCard.paasPlatformMarkupPct}
                    onChange={(v) => updateRate('paasPlatformMarkupPct', v)}
                  />
                  <RateInput
                    label="PaaS Managed DB/Disk"
                    unit="₹/GB/mo"
                    step={0.5}
                    value={rateCard.paasManagedStorageINRPerGB}
                    onChange={(v) => updateRate('paasManagedStorageINRPerGB', v)}
                  />
                  <RateInput
                    label="SaaS Seat License"
                    unit="₹/user/mo"
                    step={10}
                    value={rateCard.saasPerUserMonthINR}
                    onChange={(v) => updateRate('saasPerUserMonthINR', v)}
                  />
                  <RateInput
                    label="SaaS Storage Overage"
                    unit="₹/GB/mo"
                    step={1}
                    value={rateCard.saasStorageOveragePerGBINR}
                    onChange={(v) => updateRate('saasStorageOveragePerGBINR', v)}
                  />
                  <RateInput
                    label="SaaS Egress Fee"
                    unit="₹/GB/mo"
                    step={0.5}
                    value={rateCard.saasBandwidthPerGBINR}
                    onChange={(v) => updateRate('saasBandwidthPerGBINR', v)}
                  />
                  <RateInput
                    label="Sim Instance Rate"
                    unit="₹/inst/hr"
                    step={0.5}
                    value={rateCard.simInstanceHourlyINR}
                    onChange={(v) => updateRate('simInstanceHourlyINR', v)}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  On-Premises CapEx &amp; FX Rate
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <RateInput
                    label="Server CapEx / vCPU"
                    unit="₹ upfront"
                    step={1000}
                    value={rateCard.onPremCapExPerVcpuINR}
                    onChange={(v) => updateRate('onPremCapExPerVcpuINR', v)}
                  />
                  <RateInput
                    label="RAM CapEx / GB"
                    unit="₹ upfront"
                    step={250}
                    value={rateCard.onPremCapExPerRamGBINR}
                    onChange={(v) => updateRate('onPremCapExPerRamGBINR', v)}
                  />
                  <RateInput
                    label="Storage CapEx / GB"
                    unit="₹ upfront"
                    step={1}
                    value={rateCard.onPremCapExPerStorageGBINR}
                    onChange={(v) => updateRate('onPremCapExPerStorageGBINR', v)}
                  />
                  <RateInput
                    label="Amortization"
                    unit="months"
                    step={6}
                    min={12}
                    value={rateCard.onPremAmortMonths}
                    onChange={(v) => updateRate('onPremAmortMonths', v)}
                  />
                  <RateInput
                    label="Power &amp; Cooling"
                    unit="% CapEx"
                    step={1}
                    value={rateCard.onPremPowerCoolingPct}
                    onChange={(v) => updateRate('onPremPowerCoolingPct', v)}
                  />
                  <RateInput
                    label="SysAdmin Base OpEx"
                    unit="₹/mo"
                    step={2500}
                    value={rateCard.onPremAdminBaseINR}
                    onChange={(v) => updateRate('onPremAdminBaseINR', v)}
                  />
                  <RateInput
                    label="On-Prem Bandwidth"
                    unit="₹/GB/mo"
                    step={0.5}
                    value={rateCard.onPremBandwidthPerGBINR}
                    onChange={(v) => updateRate('onPremBandwidthPerGBINR', v)}
                  />
                  <RateInput
                    label="USD Exchange Rate"
                    unit="₹ per $1"
                    step={0.5}
                    min={1}
                    value={rateCard.usdToInr}
                    onChange={(v) => updateRate('usdToInr', v)}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 text-[11px] text-cyan-800 dark:text-cyan-300 leading-relaxed">
                <div className="font-bold text-slate-900 dark:text-white mb-0.5">
                  {STUDENT_INFO.name} • Roll No: {STUDENT_INFO.rollNumber}
                </div>
                {STUDENT_INFO.college}. Default variant seed is{' '}
                <strong className="font-mono">{STUDENT_INFO.variantSeed}</strong> (last 2 digits) — regenerate or customize values below.
              </div>

              <div className="flex items-end gap-2">
                <label className="flex-1">
                  <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Roll Number (Last 2 Digits)
                  </span>
                  <input
                    type="text"
                    maxLength={2}
                    value={rollVariant.lastTwoDigits}
                    onChange={(e) =>
                      onChangeRollVariant({
                        ...rollVariant,
                        lastTwoDigits: e.target.value.replace(/\D/g, '').slice(0, 2),
                      })
                    }
                    placeholder="e.g. 26"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-base font-mono font-bold tracking-widest text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </label>
                <button
                  onClick={() => onChangeRollVariant(generateVariantFromRoll(rollVariant.lastTwoDigits))}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Auto-Fill Variant
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <RateInput
                  label="vCPUs"
                  unit="cores"
                  step={1}
                  min={1}
                  value={rollVariant.workload.vcpus}
                  onChange={(v) => updateVariantField('vcpus', v)}
                />
                <RateInput
                  label="RAM"
                  unit="GB"
                  step={2}
                  min={1}
                  value={rollVariant.workload.ramGB}
                  onChange={(v) => updateVariantField('ramGB', v)}
                />
                <RateInput
                  label="Storage"
                  unit="GB"
                  step={50}
                  min={10}
                  value={rollVariant.workload.storageGB}
                  onChange={(v) => updateVariantField('storageGB', v)}
                />
                <RateInput
                  label="Monthly Bandwidth"
                  unit="GB"
                  step={50}
                  min={0}
                  value={rollVariant.workload.bandwidthGB}
                  onChange={(v) => updateVariantField('bandwidthGB', v)}
                />
                <RateInput
                  label="Active Users"
                  unit="seats"
                  step={5}
                  min={1}
                  value={rollVariant.workload.activeUsers}
                  onChange={(v) => updateVariantField('activeUsers', v)}
                />
                <RateInput
                  label="Operating Hours"
                  unit="hrs/mo"
                  step={10}
                  min={1}
                  value={rollVariant.workload.monthlyHours}
                  onChange={(v) => updateVariantField('monthlyHours', Math.min(744, v))}
                />
              </div>

              <button
                onClick={handleApplyVariant}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition cursor-pointer shadow-sm"
              >
                {appliedToast ? (
                  <>
                    <Check className="h-4 w-4" />
                    Applied to Cost Comparator!
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Apply Variant #{rollVariant.lastTwoDigits || STUDENT_INFO.variantSeed} to Comparator
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 px-5 py-3.5 shrink-0 bg-slate-50 dark:bg-slate-950/50">
          <button
            onClick={() => {
              if (section === 'rates') {
                onChangeRateCard(DEFAULT_ABES_RATE_CARD);
              } else {
                onChangeRollVariant(DEFAULT_ROLL_VARIANT);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-900 dark:bg-white px-4 py-1.5 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
