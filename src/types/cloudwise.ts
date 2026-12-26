export type Currency = 'INR' | 'USD';

export type NavTab = 'advisor' | 'comparator' | 'simulator' | 'reference';

export type ExpertiseLevel = 'Low' | 'Medium' | 'High';
export type ControlLevel = 'Low' | 'Medium' | 'High';
export type SensitivityLevel = 'Public' | 'Internal' | 'Strict Regulated';
export type TrafficPattern = 'Steady' | 'Seasonal' | 'Unpredictable Spikes';
export type TimeToMarket = 'Immediate' | 'Moderate' | 'Flexible';

export type ServiceModel = 'IaaS' | 'PaaS' | 'SaaS';
export type DeploymentModel =
  | 'Public Cloud'
  | 'Private Cloud'
  | 'Hybrid Cloud'
  | 'Community Cloud';

export interface AdvisorInputs {
  expertise: ExpertiseLevel;
  control: ControlLevel;
  sensitivity: SensitivityLevel;
  traffic: TrafficPattern;
  timeToMarket: TimeToMarket;
  /** Budget stored internally in INR */
  monthlyBudgetINR: number;
}

export interface ModelScoreEntry<T extends string> {
  model: T;
  score: number;
  percentage: number;
}

export interface NistScore {
  key: string;
  label: string;
  score: number;
  rating: 'High' | 'Moderate' | 'Selective';
  description: string;
  leverageNote: string;
}

export interface AdvisorResult {
  recommendedService: ServiceModel;
  serviceConfidence: number;
  serviceScores: ModelScoreEntry<ServiceModel>[];
  serviceReasoning: string[];
  budgetNote: string;
  budgetFit: 'optimal' | 'tight' | 'stretch';
  recommendedDeployment: DeploymentModel;
  deploymentConfidence: number;
  deploymentScores: ModelScoreEntry<DeploymentModel>[];
  deploymentReasoning: string[];
  nistScores: NistScore[];
  suggestedWorkload: CostInputs;
}

/**
 * All base rates are stored in INR (₹) and dynamically converted when USD ($) is selected.
 */
export interface AbesRateCard {
  /** INR per vCPU per hour */
  vcpuPerHourINR: number;
  /** INR per GB RAM per hour */
  ramPerGBHourINR: number;
  /** INR per GB SSD storage per month */
  storagePerGBMonthINR: number;
  /** INR per GB outbound bandwidth per month */
  bandwidthPerGBINR: number;
  /** Free outbound bandwidth tier in GB/month */
  freeBandwidthGB: number;
  /** IaaS management / ops tooling overhead (%) of infra */
  iaasManagementPct: number;
  /** PaaS platform fee (% markup over compute + RAM) */
  paasPlatformMarkupPct: number;
  /** PaaS storage & DB managed multiplier */
  paasManagedStorageINRPerGB: number;
  /** SaaS base subscription fee per active user per month (INR) */
  saasPerUserMonthINR: number;
  /** SaaS overage storage rate per GB above 5GB/user (INR) */
  saasStorageOveragePerGBINR: number;
  /** SaaS bandwidth surcharge per GB (INR) */
  saasBandwidthPerGBINR: number;
  /** On-Premises hardware CapEx per vCPU (INR) */
  onPremCapExPerVcpuINR: number;
  /** On-Premises hardware CapEx per GB RAM (INR) */
  onPremCapExPerRamGBINR: number;
  /** On-Premises storage CapEx per GB (INR) */
  onPremCapExPerStorageGBINR: number;
  /** Hardware amortization period (months) */
  onPremAmortMonths: number;
  /** On-Prem power, cooling & facility OpEx (% of amortized CapEx) */
  onPremPowerCoolingPct: number;
  /** On-Prem dedicated admin & maintenance OpEx (INR/month) */
  onPremAdminBaseINR: number;
  /** On-Prem bandwidth cost per GB (INR) */
  onPremBandwidthPerGBINR: number;
  /** Hourly cost of one simulated auto-scaling instance (INR/hr) */
  simInstanceHourlyINR: number;
  /** Conversion factor: 1 USD = usdToInr INR */
  usdToInr: number;
}

export interface CostInputs {
  vcpus: number;
  ramGB: number;
  storageGB: number;
  bandwidthGB: number;
  activeUsers: number;
  monthlyHours: number;
}

export interface RollVariantConfig {
  lastTwoDigits: string;
  label: string;
  workload: CostInputs;
}

export interface ModelCostBreakdown {
  model: ServiceModel | 'On-Premises';
  computeINR: number;
  storageINR: number;
  networkINR: number;
  overheadINR: number;
  monthlyTotalINR: number;
  annualTotalINR: number;
  perUserMonthlyINR: number;
  capExUpfrontINR?: number;
  tagline: string;
  highlights: string[];
}

export interface SavedScenario {
  id: string;
  name: string;
  createdAt: string;
  inputs: CostInputs;
  iaasMonthlyINR: number;
  paasMonthlyINR: number;
  saasMonthlyINR: number;
  onPremMonthlyINR: number;
  bestModel: ServiceModel;
  rollTag: string;
}

export type TrafficPresetId =
  | 'flash-sale'
  | 'enterprise-9to5'
  | 'global-saas'
  | 'nightly-batch';

export interface TrafficPreset {
  id: TrafficPresetId;
  name: string;
  shortLabel: string;
  description: string;
  baseRps: number[];
  defaultSpikeHour: number;
  defaultSpikeIntensity: number;
}

export interface AutoScalePolicy {
  minInstances: number;
  maxInstances: number;
  scaleOutThreshold: number;
  scaleInThreshold: number;
  cooldownHours: number;
  /** RPS that a single instance handles comfortably at ~70% CPU */
  rpsPerInstance: number;
  /** Hourly cost override in INR (synced to rate card by default) */
  instanceHourlyCostINR: number;
}

export type ScalingAction = 'SCALE_OUT' | 'SCALE_IN' | 'COOLDOWN' | 'AT_MAX' | 'AT_MIN' | 'STEADY';

export interface ScalingEvent {
  hour: number;
  timeLabel: string;
  action: ScalingAction;
  cpuBefore: number;
  cpuAfter: number;
  instancesBefore: number;
  instancesAfter: number;
  requests: number;
  message: string;
}

export interface SimTick {
  hour: number;
  timeLabel: string;
  requests: number;
  cpuPct: number;
  activeInstances: number;
  autoScaledCostINR: number;
  staticPeakCostINR: number;
  cumulativeAutoCostINR: number;
  cumulativeStaticCostINR: number;
  action: ScalingAction;
}

export interface SimulationSummary {
  ticks: SimTick[];
  events: ScalingEvent[];
  autoScaledTotalINR: number;
  staticPeakTotalINR: number;
  savingsINR: number;
  wasteEliminatedPct: number;
  peakCpuPct: number;
  peakRequests: number;
  totalInstanceHours: number;
  staticInstanceHours: number;
  scaleOutCount: number;
  scaleInCount: number;
}
