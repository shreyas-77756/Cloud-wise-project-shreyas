import type {
  AbesRateCard,
  CostInputs,
  Currency,
  ModelCostBreakdown,
  SavedScenario,
  ServiceModel,
} from '../types/cloudwise';
import { convertFromINR } from './formatters';

export interface AllCostResults {
  IaaS: ModelCostBreakdown;
  PaaS: ModelCostBreakdown;
  SaaS: ModelCostBreakdown;
  'On-Premises': ModelCostBreakdown;
  bestCloudModel: ServiceModel;
  lowestCloudMonthlyINR: number;
  highestCloudMonthlyINR: number;
}

export function calculateAllCosts(inputs: CostInputs, rates: AbesRateCard): AllCostResults {
  const { vcpus, ramGB, storageGB, bandwidthGB, activeUsers, monthlyHours } = inputs;
  const billableBW = Math.max(0, bandwidthGB - rates.freeBandwidthGB);
  const safeUsers = Math.max(1, activeUsers);

  // 1. IaaS
  const iaasCompute = (vcpus * rates.vcpuPerHourINR + ramGB * rates.ramPerGBHourINR) * monthlyHours;
  const iaasStorage = storageGB * rates.storagePerGBMonthINR;
  const iaasNetwork = billableBW * rates.bandwidthPerGBINR;
  const iaasOverhead = (iaasCompute + iaasStorage) * (rates.iaasManagementPct / 100);
  const iaasTotal = iaasCompute + iaasStorage + iaasNetwork + iaasOverhead;

  // 2. PaaS
  const paasBaseCompute =
    (vcpus * rates.vcpuPerHourINR + ramGB * rates.ramPerGBHourINR) * monthlyHours;
  const paasPlatformFee = paasBaseCompute * (rates.paasPlatformMarkupPct / 100);
  const paasStorage = storageGB * rates.paasManagedStorageINRPerGB;
  const paasNetwork = billableBW * rates.bandwidthPerGBINR;
  const paasTotal = paasBaseCompute + paasPlatformFee + paasStorage + paasNetwork;

  // 3. SaaS
  const includedStorageGB = safeUsers * 5;
  const overageStorageGB = Math.max(0, storageGB - includedStorageGB);
  const saasSeatLicense = safeUsers * rates.saasPerUserMonthINR;
  const saasStorage = overageStorageGB * rates.saasStorageOveragePerGBINR;
  const saasNetwork = billableBW * rates.saasBandwidthPerGBINR;
  // Base compute is abstracted inside seat fee
  const saasTotal = saasSeatLicense + saasStorage + saasNetwork;

  // 4. On-Premises (Amortized CapEx + Monthly OpEx)
  const capExHardware =
    vcpus * rates.onPremCapExPerVcpuINR +
    ramGB * rates.onPremCapExPerRamGBINR +
    storageGB * rates.onPremCapExPerStorageGBINR;
  const amortMonths = Math.max(12, rates.onPremAmortMonths);
  const monthlyAmortHardware = capExHardware / amortMonths;
  // Split amortized hardware proportionally between compute and storage for charting
  const storageCapExShare =
    capExHardware > 0 ? (storageGB * rates.onPremCapExPerStorageGBINR) / capExHardware : 0.2;
  const onPremCompute = monthlyAmortHardware * (1 - storageCapExShare);
  const onPremStorage = monthlyAmortHardware * storageCapExShare;
  const onPremNetwork = bandwidthGB * rates.onPremBandwidthPerGBINR;
  const onPremOverhead =
    monthlyAmortHardware * (rates.onPremPowerCoolingPct / 100) + rates.onPremAdminBaseINR;
  const onPremTotal = onPremCompute + onPremStorage + onPremNetwork + onPremOverhead;

  const IaaS: ModelCostBreakdown = {
    model: 'IaaS',
    computeINR: iaasCompute,
    storageINR: iaasStorage,
    networkINR: iaasNetwork,
    overheadINR: iaasOverhead,
    monthlyTotalINR: iaasTotal,
    annualTotalINR: iaasTotal * 12,
    perUserMonthlyINR: iaasTotal / safeUsers,
    tagline: 'Raw compute, storage & VPC metering',
    highlights: [
      `${rates.freeBandwidthGB} GB free monthly egress`,
      `${rates.iaasManagementPct}% ops & monitoring overhead`,
      'Full OS / container control',
    ],
  };

  const PaaS: ModelCostBreakdown = {
    model: 'PaaS',
    computeINR: paasBaseCompute,
    storageINR: paasStorage,
    networkINR: paasNetwork,
    overheadINR: paasPlatformFee,
    monthlyTotalINR: paasTotal,
    annualTotalINR: paasTotal * 12,
    perUserMonthlyINR: paasTotal / safeUsers,
    tagline: 'Managed runtime + built-in scaling',
    highlights: [
      `+${rates.paasPlatformMarkupPct}% platform orchestration fee`,
      'Automated patching & CI/CD deploys',
      'Zero OS maintenance burden',
    ],
  };

  const SaaS: ModelCostBreakdown = {
    model: 'SaaS',
    computeINR: 0,
    storageINR: saasStorage,
    networkINR: saasNetwork,
    overheadINR: saasSeatLicense,
    monthlyTotalINR: saasTotal,
    annualTotalINR: saasTotal * 12,
    perUserMonthlyINR: saasTotal / safeUsers,
    tagline: 'Turnkey per-seat subscription',
    highlights: [
      `Includes 5 GB/user (${includedStorageGB} GB total)`,
      'Instant go-live, zero infra team',
      'Predictable per-user budgeting',
    ],
  };

  const OnPrem: ModelCostBreakdown = {
    model: 'On-Premises',
    computeINR: onPremCompute,
    storageINR: onPremStorage,
    networkINR: onPremNetwork,
    overheadINR: onPremOverhead,
    monthlyTotalINR: onPremTotal,
    annualTotalINR: onPremTotal * 12,
    perUserMonthlyINR: onPremTotal / safeUsers,
    capExUpfrontINR: capExHardware,
    tagline: `Upfront CapEx amortized over ${amortMonths} mos`,
    highlights: [
      `${rates.onPremPowerCoolingPct}% power, cooling & rack OpEx`,
      'Dedicated sysadmin overhead included',
      'Single-tenant physical ownership',
    ],
  };

  const cloudList = [IaaS, PaaS, SaaS].sort((a, b) => a.monthlyTotalINR - b.monthlyTotalINR);

  return {
    IaaS,
    PaaS,
    SaaS,
    'On-Premises': OnPrem,
    bestCloudModel: cloudList[0].model as ServiceModel,
    lowestCloudMonthlyINR: cloudList[0].monthlyTotalINR,
    highestCloudMonthlyINR: cloudList[2].monthlyTotalINR,
  };
}

export function buildCumulativeTcoSeries(
  results: AllCostResults,
  months = 36
): { month: string; IaaS: number; PaaS: number; SaaS: number; OnPrem: number }[] {
  const upfrontCapEx = results['On-Premises'].capExUpfrontINR ?? 0;
  const onPremMonthlyOpEx =
    results['On-Premises'].overheadINR + results['On-Premises'].networkINR;

  const series = [];
  for (let m = 0; m <= months; m += 3) {
    series.push({
      month: `M${m}`,
      IaaS: Math.round(results.IaaS.monthlyTotalINR * m),
      PaaS: Math.round(results.PaaS.monthlyTotalINR * m),
      SaaS: Math.round(results.SaaS.monthlyTotalINR * m),
      OnPrem: Math.round(upfrontCapEx + onPremMonthlyOpEx * m),
    });
  }
  return series;
}

export function exportReportJSON(
  inputs: CostInputs,
  rates: AbesRateCard,
  results: AllCostResults,
  currency: Currency,
  rollTag: string,
  scenarios: SavedScenario[]
) {
  const payload = {
    generatedAt: new Date().toISOString(),
    tool: 'CloudWise — ABES Cloud Cost Comparator',
    rollVariant: rollTag,
    currency,
    usdToInr: rates.usdToInr,
    workload: inputs,
    rateCard: rates,
    comparisonMonthly: {
      IaaS: convertFromINR(results.IaaS.monthlyTotalINR, currency, rates.usdToInr),
      PaaS: convertFromINR(results.PaaS.monthlyTotalINR, currency, rates.usdToInr),
      SaaS: convertFromINR(results.SaaS.monthlyTotalINR, currency, rates.usdToInr),
      OnPremises: convertFromINR(results['On-Premises'].monthlyTotalINR, currency, rates.usdToInr),
      bestCloudModel: results.bestCloudModel,
    },
    savedScenarios: scenarios,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cloudwise-report-${rollTag.replace(/\s+/g, '-').toLowerCase()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportReportCSV(
  inputs: CostInputs,
  rates: AbesRateCard,
  results: AllCostResults,
  currency: Currency,
  rollTag: string
) {
  const c = (v: number) => convertFromINR(v, currency, rates.usdToInr).toFixed(2);
  const rows = [
    ['CloudWise Cost Comparison Report', rollTag, new Date().toISOString()],
    ['Currency', currency, `1 USD = ${rates.usdToInr} INR`],
    ['Workload', `vCPUs: ${inputs.vcpus}`, `RAM: ${inputs.ramGB} GB`, `Storage: ${inputs.storageGB} GB`, `BW: ${inputs.bandwidthGB} GB`, `Users: ${inputs.activeUsers}`, `Hours: ${inputs.monthlyHours}`],
    [],
    ['Model', 'Compute', 'Storage', 'Network', 'Management/License Overhead', 'Monthly Total', 'Annual Total', 'Cost/User/Month'],
    ...(['IaaS', 'PaaS', 'SaaS', 'On-Premises'] as const).map((key) => {
      const m = results[key];
      return [
        m.model,
        c(m.computeINR),
        c(m.storageINR),
        c(m.networkINR),
        c(m.overheadINR),
        c(m.monthlyTotalINR),
        c(m.annualTotalINR),
        c(m.perUserMonthlyINR),
      ];
    }),
  ];

  const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cloudwise-cost-${rollTag.replace(/\s+/g, '-').toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
