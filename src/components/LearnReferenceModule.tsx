import {
  Cloud,
  Globe2,
  Layers,
  Lock,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  DEPLOYMENT_MODEL_META,
  SERVICE_COMPARISON_MATRIX,
  SHARED_RESPONSIBILITY_LAYERS,
  type ResponsibilityOwner,
} from '../data/defaults';
import type { AbesRateCard, Currency } from '../types/cloudwise';
import { formatCurrency } from '../utils/formatters';

interface LearnReferenceModuleProps {
  rateCard: AbesRateCard;
  currency: Currency;
  onOpenRateCard: () => void;
}

function ownerStyle(owner: ResponsibilityOwner) {
  if (owner === 'customer') {
    return {
      label: 'You Manage',
      cls: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/25',
    };
  }
  if (owner === 'shared') {
    return {
      label: 'Shared',
      cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
    };
  }
  return {
    label: 'Provider',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  };
}

const DEPLOY_ICONS = {
  'Public Cloud': Globe2,
  'Private Cloud': Lock,
  'Hybrid Cloud': Network,
  'Community Cloud': Users,
};

export function LearnReferenceModule({
  rateCard,
  currency,
  onOpenRateCard,
}: LearnReferenceModuleProps) {
  const rateRows = [
    {
      category: 'IaaS Compute',
      item: 'Virtual CPU (vCPU)',
      value: formatCurrency(rateCard.vcpuPerHourINR, currency, rateCard.usdToInr, { decimals: 3 }),
      unit: 'per vCPU / hour',
      notes: 'Linear hourly metering billed on operating hours',
    },
    {
      category: 'IaaS Compute',
      item: 'Memory (RAM)',
      value: formatCurrency(rateCard.ramPerGBHourINR, currency, rateCard.usdToInr, { decimals: 3 }),
      unit: 'per GB / hour',
      notes: 'High-bandwidth DDR5 ECC memory pool',
    },
    {
      category: 'Storage',
      item: 'Block SSD Storage (IaaS)',
      value: formatCurrency(rateCard.storagePerGBMonthINR, currency, rateCard.usdToInr, { decimals: 2 }),
      unit: 'per GB / month',
      notes: 'Triple-replicated NVMe SSD tier',
    },
    {
      category: 'Network',
      item: 'Outbound Egress Bandwidth',
      value: formatCurrency(rateCard.bandwidthPerGBINR, currency, rateCard.usdToInr, { decimals: 2 }),
      unit: 'per GB / month',
      notes: `First ${rateCard.freeBandwidthGB} GB/month free tier included`,
    },
    {
      category: 'IaaS Overhead',
      item: 'Management, Monitoring & Backups',
      value: `${rateCard.iaasManagementPct}%`,
      unit: 'of compute + storage',
      notes: 'Ops tooling, snapshot orchestration & SRE alerts',
    },
    {
      category: 'PaaS Platform',
      item: 'Managed Runtime Markup',
      value: `+${rateCard.paasPlatformMarkupPct}%`,
      unit: 'over base compute',
      notes: 'CI/CD pipelines, auto-patching & managed SSL/LB',
    },
    {
      category: 'PaaS Storage',
      item: 'Managed DB / Persistent Disk',
      value: formatCurrency(rateCard.paasManagedStorageINRPerGB, currency, rateCard.usdToInr, { decimals: 2 }),
      unit: 'per GB / month',
      notes: 'Point-in-time recovery & automated failover',
    },
    {
      category: 'SaaS Suite',
      item: 'Active User Seat License',
      value: formatCurrency(rateCard.saasPerUserMonthINR, currency, rateCard.usdToInr, { decimals: 2 }),
      unit: 'per user / month',
      notes: 'Includes 5 GB storage per active user',
    },
    {
      category: 'SaaS Overage',
      item: 'Extra Storage Above 5 GB/user',
      value: formatCurrency(rateCard.saasStorageOveragePerGBINR, currency, rateCard.usdToInr, { decimals: 2 }),
      unit: 'per GB / month',
      notes: 'Metered only on overage capacity',
    },
    {
      category: 'Simulator',
      item: 'Elastic Compute Instance',
      value: formatCurrency(rateCard.simInstanceHourlyINR, currency, rateCard.usdToInr, { decimals: 2 }),
      unit: 'per instance / hour',
      notes: 'Standardized node used by the 24h Auto-Scaling Simulator',
    },
    {
      category: 'On-Premises',
      item: 'Hardware CapEx (vCPU / RAM / Disk)',
      value: `${formatCurrency(rateCard.onPremCapExPerVcpuINR, currency, rateCard.usdToInr, { compact: true })} / ${formatCurrency(rateCard.onPremCapExPerRamGBINR, currency, rateCard.usdToInr, { compact: true })} / ${formatCurrency(rateCard.onPremCapExPerStorageGBINR, currency, rateCard.usdToInr, { decimals: 1 })}`,
      unit: `amortized ${rateCard.onPremAmortMonths} mos`,
      notes: `+${rateCard.onPremPowerCoolingPct}% power/cooling & ${formatCurrency(rateCard.onPremAdminBaseINR, currency, rateCard.usdToInr, { compact: true })}/mo admin`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Full ABES Cloud Rate Card Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                ABES Cloud Official Rate Card ({currency})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current FX conversion: 1 USD = ₹{rateCard.usdToInr.toFixed(2)} • Editable live in the Rate Card Drawer
              </p>
            </div>
          </div>
          <button
            onClick={onOpenRateCard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition cursor-pointer no-print"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Edit Rate Card
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-3">Category</th>
                <th className="py-2.5 px-3">Resource Line Item</th>
                <th className="py-2.5 px-3 text-right">Unit Rate</th>
                <th className="py-2.5 px-3">Billing Unit</th>
                <th className="py-2.5 pl-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rateRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-3">
                    <span className="inline-flex rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      {row.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                    {row.item}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums whitespace-nowrap">
                    {row.value}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {row.unit}
                  </td>
                  <td className="py-2.5 pl-3 text-slate-500 dark:text-slate-400">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Shared Responsibility Model Visual */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Shared Responsibility Model
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Who manages each cloud stack layer across On-Premises, IaaS, PaaS &amp; SaaS
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-500/25 bg-blue-500/15 px-2 py-0.5 text-blue-700 dark:text-blue-300">
              You Manage
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/25 bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300">
              Shared
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
              Cloud Provider
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px] space-y-2">
            {/* Header row */}
            <div className="grid grid-cols-12 gap-2 px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <div className="col-span-4">Cloud Stack Layer</div>
              <div className="col-span-2 text-center">On-Premises</div>
              <div className="col-span-2 text-center">IaaS</div>
              <div className="col-span-2 text-center">PaaS</div>
              <div className="col-span-2 text-center">SaaS</div>
            </div>

            {SHARED_RESPONSIBILITY_LAYERS.map((row) => (
              <div
                key={row.layer}
                className="grid grid-cols-12 gap-2 items-center rounded-xl bg-slate-50/70 dark:bg-slate-950/50 p-2 border border-slate-100 dark:border-slate-800/80"
              >
                <div className="col-span-4 pr-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{row.layer}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                    {row.description}
                  </div>
                </div>
                {(['onPrem', 'iaas', 'paas', 'saas'] as const).map((col) => {
                  const st = ownerStyle(row[col]);
                  return (
                    <div key={col} className="col-span-2">
                      <div
                        className={`rounded-lg border py-2 text-center text-[11px] font-bold ${st.cls}`}
                      >
                        {st.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IaaS vs PaaS vs SaaS Comparison Matrix */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs print-card">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              IaaS vs. PaaS vs. SaaS Quick Comparison Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Architectural trade-offs across control, cost, effort, and lock-in risk
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider">
                <th className="py-2.5 pr-3 text-slate-400">Dimension</th>
                <th className="py-2.5 px-3 text-blue-600 dark:text-blue-400">IaaS</th>
                <th className="py-2.5 px-3 text-violet-600 dark:text-violet-400">PaaS</th>
                <th className="py-2.5 pl-3 text-emerald-600 dark:text-emerald-400">SaaS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {SERVICE_COMPARISON_MATRIX.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    {row.feature}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{row.iaas}</td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{row.paas}</td>
                  <td className="py-3 pl-3 text-slate-600 dark:text-slate-300">{row.saas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Models Quick Guide */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {(Object.keys(DEPLOYMENT_MODEL_META) as (keyof typeof DEPLOYMENT_MODEL_META)[]).map(
          (model) => {
            const meta = DEPLOYMENT_MODEL_META[model];
            const Icon = DEPLOY_ICONS[model];
            return (
              <div
                key={model}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs print-card"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: meta.color }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{model}</h4>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">{meta.subtitle}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-200">Best for:</strong>{' '}
                  {meta.bestFor}
                </p>
              </div>
            );
          }
        )}
      </section>
    </div>
  );
}
