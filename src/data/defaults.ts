import type {
  AbesRateCard,
  AdvisorInputs,
  AutoScalePolicy,
  CostInputs,
  DeploymentModel,
  RollVariantConfig,
  ServiceModel,
  TrafficPreset,
} from '../types/cloudwise';

export const DEFAULT_ABES_RATE_CARD: AbesRateCard = {
  vcpuPerHourINR: 3.2,
  ramPerGBHourINR: 1.45,
  storagePerGBMonthINR: 8.5,
  bandwidthPerGBINR: 6.5,
  freeBandwidthGB: 100,
  iaasManagementPct: 12,
  paasPlatformMarkupPct: 38,
  paasManagedStorageINRPerGB: 12.0,
  saasPerUserMonthINR: 499,
  saasStorageOveragePerGBINR: 15.0,
  saasBandwidthPerGBINR: 2.5,
  onPremCapExPerVcpuINR: 42000,
  onPremCapExPerRamGBINR: 6500,
  onPremCapExPerStorageGBINR: 28,
  onPremAmortMonths: 36,
  onPremPowerCoolingPct: 24,
  onPremAdminBaseINR: 45000,
  onPremBandwidthPerGBINR: 9.0,
  simInstanceHourlyINR: 18.5,
  usdToInr: 84.0,
};

export const DEFAULT_ADVISOR_INPUTS: AdvisorInputs = {
  expertise: 'Medium',
  control: 'Medium',
  sensitivity: 'Internal',
  traffic: 'Seasonal',
  timeToMarket: 'Moderate',
  monthlyBudgetINR: 85000,
};

export const STUDENT_INFO = {
  name: 'Shreyas Yadav',
  rollNumber: '2503201001126',
  variantSeed: '26',
  college: 'ABES Engineering College, Ghaziabad',
} as const;

/**
 * Generates a deterministic workload preset from the last 2 digits of a student roll number.
 * Users can override any parameter manually in the Rate Card & Variant Drawer.
 */
export function generateVariantFromRoll(rawDigits: string): RollVariantConfig {
  const cleaned = rawDigits.replace(/\D/g, '').slice(-2) || STUDENT_INFO.variantSeed;
  const padded = cleaned.padStart(2, '0');
  const n = parseInt(padded, 10);

  const vcpus = 4 + (n % 5) * 4; // 4, 8, 12, 16, 20
  const ramGB = vcpus * (n % 2 === 0 ? 4 : 2); // realistic ratio
  const storageGB = 250 + (n % 6) * 250; // 250 to 1500 GB
  const bandwidthGB = 400 + (n % 7) * 300; // 400 to 2200 GB
  const activeUsers = 40 + (n % 8) * 35; // 40 to 285 users
  const monthlyHours = n % 5 === 0 ? 520 : 730;

  return {
    lastTwoDigits: padded,
    label: `Roll Variant #${padded}`,
    workload: {
      vcpus,
      ramGB,
      storageGB,
      bandwidthGB,
      activeUsers,
      monthlyHours,
    },
  };
}

export const DEFAULT_ROLL_VARIANT: RollVariantConfig = {
  ...generateVariantFromRoll(STUDENT_INFO.variantSeed),
  label: `Roll Variant #${STUDENT_INFO.variantSeed} — ${STUDENT_INFO.name}`,
};

export const DEFAULT_COST_INPUTS: CostInputs = { ...DEFAULT_ROLL_VARIANT.workload };

export const TRAFFIC_PRESETS: TrafficPreset[] = [
  {
    id: 'flash-sale',
    name: 'E-Commerce Flash Sale',
    shortLabel: 'Flash Sale',
    description: 'Low overnight traffic with explosive midday and evening deal surges.',
    baseRps: [
      180, 140, 110, 95, 100, 130,
      210, 340, 520, 690, 820, 960,
      1150, 980, 1420, 1280, 940, 860,
      1090, 1310, 1180, 760, 440, 260,
    ],
    defaultSpikeHour: 14,
    defaultSpikeIntensity: 35,
  },
  {
    id: 'enterprise-9to5',
    name: '9-to-5 Enterprise App',
    shortLabel: '9-to-5 Office',
    description: 'Classic corporate SaaS curve peaking during business hours and dropping at night.',
    baseRps: [
      75, 65, 60, 55, 60, 85,
      160, 340, 640, 920, 1020, 980,
      710, 890, 1040, 990, 860, 610,
      310, 190, 135, 105, 90, 80,
    ],
    defaultSpikeHour: 10,
    defaultSpikeIntensity: 20,
  },
  {
    id: 'global-saas',
    name: 'Global 24/7 SaaS',
    shortLabel: 'Global 24/7',
    description: 'Multi-region rolling demand with steady high baseline and dual peak waves.',
    baseRps: [
      540, 510, 490, 480, 500, 560,
      640, 720, 810, 880, 910, 860,
      820, 850, 940, 980, 950, 880,
      820, 790, 740, 690, 630, 580,
    ],
    defaultSpikeHour: 15,
    defaultSpikeIntensity: 25,
  },
  {
    id: 'nightly-batch',
    name: 'Nightly Batch Processing',
    shortLabel: 'Nightly Batch',
    description: 'Minimal daytime load with intense ETL, billing, and ML training windows overnight.',
    baseRps: [
      980, 1260, 1480, 1350, 920, 420,
      190, 140, 160, 180, 175, 190,
      210, 195, 185, 200, 220, 240,
      280, 350, 490, 680, 910, 1120,
    ],
    defaultSpikeHour: 2,
    defaultSpikeIntensity: 30,
  },
];

export const DEFAULT_AUTOSCALE_POLICY: AutoScalePolicy = {
  minInstances: 2,
  maxInstances: 10,
  scaleOutThreshold: 75,
  scaleInThreshold: 30,
  cooldownHours: 1,
  rpsPerInstance: 195,
  instanceHourlyCostINR: DEFAULT_ABES_RATE_CARD.simInstanceHourlyINR,
};

export type ResponsibilityOwner = 'customer' | 'shared' | 'provider';

export interface SharedRespLayer {
  layer: string;
  description: string;
  onPrem: ResponsibilityOwner;
  iaas: ResponsibilityOwner;
  paas: ResponsibilityOwner;
  saas: ResponsibilityOwner;
}

export const SHARED_RESPONSIBILITY_LAYERS: SharedRespLayer[] = [
  {
    layer: 'Data & Classification',
    description: 'Ownership, encryption keys, access policies & backups',
    onPrem: 'customer',
    iaas: 'customer',
    paas: 'customer',
    saas: 'customer',
  },
  {
    layer: 'Identity & Access (IAM)',
    description: 'Users, roles, MFA, SSO, and least-privilege controls',
    onPrem: 'customer',
    iaas: 'customer',
    paas: 'shared',
    saas: 'shared',
  },
  {
    layer: 'Applications & Code',
    description: 'Business logic, APIs, dependencies & app security',
    onPrem: 'customer',
    iaas: 'customer',
    paas: 'customer',
    saas: 'provider',
  },
  {
    layer: 'Runtime & Middleware',
    description: 'Node/Python/JVM runtimes, web servers & message queues',
    onPrem: 'customer',
    iaas: 'customer',
    paas: 'provider',
    saas: 'provider',
  },
  {
    layer: 'Operating System & Patching',
    description: 'Kernel updates, security patches & firewall rules',
    onPrem: 'customer',
    iaas: 'customer',
    paas: 'provider',
    saas: 'provider',
  },
  {
    layer: 'Virtualization / Hypervisor',
    description: 'VM isolation, container orchestration substrate',
    onPrem: 'customer',
    iaas: 'provider',
    paas: 'provider',
    saas: 'provider',
  },
  {
    layer: 'Compute Servers',
    description: 'Physical CPU, RAM, racks & lifecycle replacement',
    onPrem: 'customer',
    iaas: 'provider',
    paas: 'provider',
    saas: 'provider',
  },
  {
    layer: 'Storage Hardware',
    description: 'SSD/NVMe arrays, RAID, replication & disposal',
    onPrem: 'customer',
    iaas: 'provider',
    paas: 'provider',
    saas: 'provider',
  },
  {
    layer: 'Physical Network & Facilities',
    description: 'Data centers, power, cooling & physical security',
    onPrem: 'customer',
    iaas: 'provider',
    paas: 'provider',
    saas: 'provider',
  },
];

export interface ComparisonRow {
  feature: string;
  iaas: string;
  paas: string;
  saas: string;
}

export const SERVICE_COMPARISON_MATRIX: ComparisonRow[] = [
  {
    feature: 'Infrastructure Control',
    iaas: 'Full control (OS, networking, VMs)',
    paas: 'App & config only; OS abstracted',
    saas: 'Configuration & tenant settings only',
  },
  {
    feature: 'Engineering Effort',
    iaas: 'High — DevOps & patching required',
    paas: 'Medium — focus on code & APIs',
    saas: 'Low — turnkey, minimal IT setup',
  },
  {
    feature: 'Time to Market',
    iaas: 'Weeks to months',
    paas: 'Days to weeks',
    saas: 'Hours to days',
  },
  {
    feature: 'Elasticity & Scaling',
    iaas: 'Auto-scaling groups & LB configs',
    paas: 'Built-in automatic horizontal scaling',
    saas: 'Completely invisible, vendor-managed',
  },
  {
    feature: 'Pricing Model',
    iaas: 'Pay-per-hour (vCPU, RAM, GB)',
    paas: 'Compute + platform markup / tier',
    saas: 'Per active user / seat per month',
  },
  {
    feature: 'Vendor Lock-in Risk',
    iaas: 'Low (portable VMs / containers)',
    paas: 'Moderate (proprietary runtimes)',
    saas: 'High (data export & workflow coupling)',
  },
  {
    feature: 'Ideal Workloads',
    iaas: 'Lift-and-shift, HPC, custom OS & kernels',
    paas: 'Web apps, REST APIs, CI/CD microservices',
    saas: 'CRM, ERP, email, collaboration & HR tools',
  },
  {
    feature: 'Representative Examples',
    iaas: 'ABES Compute VMs, AWS EC2, Azure VMs',
    paas: 'ABES App Engine, Heroku, Render, App Service',
    saas: 'ABES Suite, Google Workspace, Salesforce',
  },
];

export const SERVICE_MODEL_META: Record<
  ServiceModel,
  { title: string; subtitle: string; color: string; bgSoft: string }
> = {
  IaaS: {
    title: 'Infrastructure as a Service',
    subtitle: 'Virtual compute, storage, and networking on demand',
    color: '#3b82f6',
    bgSoft: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  },
  PaaS: {
    title: 'Platform as a Service',
    subtitle: 'Managed runtimes, auto-scaling, and deployment pipelines',
    color: '#8b5cf6',
    bgSoft: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  },
  SaaS: {
    title: 'Software as a Service',
    subtitle: 'Turnkey cloud applications billed per active seat',
    color: '#10b981',
    bgSoft: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
};

export const DEPLOYMENT_MODEL_META: Record<
  DeploymentModel,
  { subtitle: string; bestFor: string; color: string }
> = {
  'Public Cloud': {
    subtitle: 'Multi-tenant infrastructure operated by a third-party provider',
    bestFor: 'Startups, elastic web traffic, rapid global reach, zero CapEx',
    color: '#06b6d4',
  },
  'Private Cloud': {
    subtitle: 'Single-tenant dedicated infrastructure for maximum isolation',
    bestFor: 'Banks, defense, healthcare, strict data residency & compliance',
    color: '#f59e0b',
  },
  'Hybrid Cloud': {
    subtitle: 'Unified orchestration combining private core with public burst',
    bestFor: 'Regulated enterprises needing seasonal scalability & legacy bridge',
    color: '#8b5cf6',
  },
  'Community Cloud': {
    subtitle: 'Shared environment governed by organizations with common mandates',
    bestFor: 'Universities, research consortia, healthcare networks, gov agencies',
    color: '#10b981',
  },
};
