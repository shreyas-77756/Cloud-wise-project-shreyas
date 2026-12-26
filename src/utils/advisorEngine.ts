import type {
  AbesRateCard,
  AdvisorInputs,
  AdvisorResult,
  CostInputs,
  DeploymentModel,
  ModelScoreEntry,
  NistScore,
  ServiceModel,
} from '../types/cloudwise';
import { calculateAllCosts } from './costEngine';
import { formatCurrency } from './formatters';

function normalizeScores<T extends string>(raw: Record<T, number>): ModelScoreEntry<T>[] {
  const entries = Object.entries(raw) as [T, number][];
  const sum = entries.reduce((acc, [, v]) => acc + Math.max(v, 1), 0);
  return entries
    .map(([model, score]) => ({
      model,
      score: Math.round(score),
      percentage: Math.round((Math.max(score, 1) / sum) * 100),
    }))
    .sort((a, b) => b.score - a.score);
}

export function evaluateArchitecture(
  inputs: AdvisorInputs,
  rateCard: AbesRateCard,
  currency: 'INR' | 'USD'
): AdvisorResult {
  // 1. Service Model Scoring (IaaS / PaaS / SaaS)
  const serviceRaw: Record<ServiceModel, number> = {
    IaaS: 10,
    PaaS: 10,
    SaaS: 10,
  };

  // Team technical expertise
  if (inputs.expertise === 'Low') {
    serviceRaw.SaaS += 34;
    serviceRaw.PaaS += 14;
    serviceRaw.IaaS += 2;
  } else if (inputs.expertise === 'Medium') {
    serviceRaw.PaaS += 30;
    serviceRaw.SaaS += 18;
    serviceRaw.IaaS += 14;
  } else {
    serviceRaw.IaaS += 32;
    serviceRaw.PaaS += 22;
    serviceRaw.SaaS += 8;
  }

  // Control & customization
  if (inputs.control === 'Low') {
    serviceRaw.SaaS += 34;
    serviceRaw.PaaS += 16;
    serviceRaw.IaaS += 4;
  } else if (inputs.control === 'Medium') {
    serviceRaw.PaaS += 32;
    serviceRaw.IaaS += 16;
    serviceRaw.SaaS += 10;
  } else {
    serviceRaw.IaaS += 36;
    serviceRaw.PaaS += 14;
    serviceRaw.SaaS += 2;
  }

  // Time to market
  if (inputs.timeToMarket === 'Immediate') {
    serviceRaw.SaaS += 28;
    serviceRaw.PaaS += 20;
    serviceRaw.IaaS += 4;
  } else if (inputs.timeToMarket === 'Moderate') {
    serviceRaw.PaaS += 26;
    serviceRaw.SaaS += 14;
    serviceRaw.IaaS += 14;
  } else {
    serviceRaw.IaaS += 24;
    serviceRaw.PaaS += 18;
    serviceRaw.SaaS += 8;
  }

  // Traffic pattern impact
  if (inputs.traffic === 'Unpredictable Spikes') {
    serviceRaw.PaaS += 20;
    serviceRaw.SaaS += 12;
    serviceRaw.IaaS += 10;
  } else if (inputs.traffic === 'Seasonal') {
    serviceRaw.PaaS += 16;
    serviceRaw.IaaS += 12;
    serviceRaw.SaaS += 10;
  } else {
    serviceRaw.SaaS += 14;
    serviceRaw.IaaS += 14;
    serviceRaw.PaaS += 10;
  }

  // Compliance / sensitivity nudge
  if (inputs.sensitivity === 'Strict Regulated') {
    serviceRaw.IaaS += 14;
    serviceRaw.PaaS += 8;
    serviceRaw.SaaS += 4;
  }

  // Budget nudge
  if (inputs.monthlyBudgetINR < 35000) {
    serviceRaw.SaaS += 16;
    serviceRaw.PaaS += 10;
  } else if (inputs.monthlyBudgetINR >= 120000) {
    serviceRaw.IaaS += 12;
    serviceRaw.PaaS += 10;
  }

  const serviceScores = normalizeScores(serviceRaw);
  const topService = serviceScores[0];
  const secondService = serviceScores[1];
  const serviceConfidence = Math.min(
    97,
    Math.max(58, Math.round(55 + (topService.score - secondService.score) * 1.15))
  );

  // 2. Deployment Model Scoring (Public / Private / Hybrid / Community)
  const deployRaw: Record<DeploymentModel, number> = {
    'Public Cloud': 10,
    'Private Cloud': 10,
    'Hybrid Cloud': 10,
    'Community Cloud': 6,
  };

  if (inputs.sensitivity === 'Public') {
    deployRaw['Public Cloud'] += 42;
    deployRaw['Hybrid Cloud'] += 10;
    deployRaw['Community Cloud'] += 6;
    deployRaw['Private Cloud'] += 2;
  } else if (inputs.sensitivity === 'Internal') {
    deployRaw['Public Cloud'] += 20;
    deployRaw['Hybrid Cloud'] += 26;
    deployRaw['Community Cloud'] += 22;
    deployRaw['Private Cloud'] += 14;
  } else {
    deployRaw['Private Cloud'] += 38;
    deployRaw['Hybrid Cloud'] += 32;
    deployRaw['Community Cloud'] += 24;
    deployRaw['Public Cloud'] += 4;
  }

  if (inputs.traffic === 'Unpredictable Spikes') {
    deployRaw['Public Cloud'] += 28;
    deployRaw['Hybrid Cloud'] += 24;
    deployRaw['Community Cloud'] += 6;
    deployRaw['Private Cloud'] += 2;
  } else if (inputs.traffic === 'Seasonal') {
    deployRaw['Hybrid Cloud'] += 24;
    deployRaw['Public Cloud'] += 20;
    deployRaw['Community Cloud'] += 10;
    deployRaw['Private Cloud'] += 6;
  } else {
    deployRaw['Private Cloud'] += 18;
    deployRaw['Community Cloud'] += 18;
    deployRaw['Public Cloud'] += 14;
    deployRaw['Hybrid Cloud'] += 12;
  }

  if (inputs.control === 'High') {
    deployRaw['Private Cloud'] += 22;
    deployRaw['Hybrid Cloud'] += 16;
  } else if (inputs.control === 'Low') {
    deployRaw['Public Cloud'] += 22;
    deployRaw['Community Cloud'] += 8;
  } else {
    deployRaw['Hybrid Cloud'] += 14;
    deployRaw['Public Cloud'] += 12;
  }

  if (inputs.timeToMarket === 'Immediate') {
    deployRaw['Public Cloud'] += 20;
    deployRaw['Community Cloud'] += 6;
  } else if (inputs.timeToMarket === 'Flexible') {
    deployRaw['Private Cloud'] += 12;
    deployRaw['Hybrid Cloud'] += 10;
  }

  if (inputs.monthlyBudgetINR < 45000) {
    deployRaw['Public Cloud'] += 20;
    deployRaw['Private Cloud'] -= 8;
    deployRaw['Community Cloud'] += 8;
  } else if (inputs.monthlyBudgetINR > 150000) {
    deployRaw['Private Cloud'] += 12;
    deployRaw['Hybrid Cloud'] += 14;
  }

  const deploymentScores = normalizeScores(deployRaw);
  const topDeploy = deploymentScores[0];
  const secondDeploy = deploymentScores[1];
  const deploymentConfidence = Math.min(
    96,
    Math.max(56, Math.round(54 + (topDeploy.score - secondDeploy.score) * 1.1))
  );

  // 3. Suggested Workload mapped for seamless handoff to Cost Comparator
  const suggestedWorkload: CostInputs =
    inputs.monthlyBudgetINR < 40000
      ? { vcpus: 4, ramGB: 16, storageGB: 250, bandwidthGB: 400, activeUsers: 50, monthlyHours: 730 }
      : inputs.monthlyBudgetINR < 100000
      ? { vcpus: 12, ramGB: 48, storageGB: 600, bandwidthGB: 1200, activeUsers: 120, monthlyHours: 730 }
      : { vcpus: 24, ramGB: 96, storageGB: 1500, bandwidthGB: 2500, activeUsers: 280, monthlyHours: 730 };

  const estimated = calculateAllCosts(suggestedWorkload, rateCard);
  const chosenMonthly = estimated[topService.model].monthlyTotalINR;
  const budgetRatio = chosenMonthly / Math.max(inputs.monthlyBudgetINR, 1);

  let budgetFit: 'optimal' | 'tight' | 'stretch' = 'optimal';
  let budgetNote = '';
  if (budgetRatio <= 0.85) {
    budgetFit = 'optimal';
    budgetNote = `Estimated ${topService.model} spend (~${formatCurrency(chosenMonthly, currency, rateCard.usdToInr)}/mo) comfortably fits inside your ${formatCurrency(inputs.monthlyBudgetINR, currency, rateCard.usdToInr)} budget with headroom for spikes.`;
  } else if (budgetRatio <= 1.1) {
    budgetFit = 'tight';
    budgetNote = `Estimated ${topService.model} spend (~${formatCurrency(chosenMonthly, currency, rateCard.usdToInr)}/mo) is near your ${formatCurrency(inputs.monthlyBudgetINR, currency, rateCard.usdToInr)} cap. Enable auto-scaling or reserved hours to preserve margin.`;
  } else {
    budgetFit = 'stretch';
    budgetNote = `Estimated baseline (~${formatCurrency(chosenMonthly, currency, rateCard.usdToInr)}/mo) exceeds your ${formatCurrency(inputs.monthlyBudgetINR, currency, rateCard.usdToInr)} cap — consider right-sizing vCPUs, reducing idle hours, or moving non-core workflows to SaaS.`;
  }

  // 4. Tailored Reasoning Bullets
  const serviceReasoning: string[] = [];
  if (topService.model === 'IaaS') {
    serviceReasoning.push(
      `Your ${inputs.control.toLowerCase()} customization requirement maps directly to full OS, kernel, and VPC network control.`,
      `With ${inputs.expertise.toLowerCase()} team expertise, engineers can effectively govern VM patching, IaC automation, and custom runtime stacks.`,
      inputs.sensitivity === 'Strict Regulated'
        ? `Strict regulated data benefits from OS-level hardening, custom KMS keys, and audit agent instrumentation.`
        : `Portability across hypervisors/containers minimizes vendor lock-in for long-lived workloads.`
    );
  } else if (topService.model === 'PaaS') {
    serviceReasoning.push(
      `PaaS matches your ${inputs.expertise.toLowerCase()} team profile by offloading OS patching, load balancers, and runtime maintenance.`,
      `With ${inputs.traffic.toLowerCase()} demand, built-in horizontal auto-scaling accelerates reliability without complex DevOps boilerplate.`,
      `Balances ${inputs.timeToMarket.toLowerCase()} time-to-market with ${inputs.control.toLowerCase()} application-layer flexibility.`
    );
  } else {
    serviceReasoning.push(
      `Turnkey SaaS eliminates infrastructure engineering overhead — ideal for ${inputs.expertise.toLowerCase()} technical bandwidth.`,
      `Delivers the fastest ${inputs.timeToMarket.toLowerCase()} launch velocity with predictable per-seat operational expenses.`,
      `With ${inputs.control.toLowerCase()} customization needs, native configuration and APIs cover workflows without building from scratch.`
    );
  }

  const deploymentReasoning: string[] = [];
  if (topDeploy.model === 'Public Cloud') {
    deploymentReasoning.push(
      `${inputs.sensitivity} data classification permits multi-tenant public infrastructure with strong encryption-in-transit and at rest.`,
      `Elastic capacity pools absorb ${inputs.traffic.toLowerCase()} traffic effortlessly with zero upfront hardware CapEx.`,
      `Fastest global deployment footprint aligned with your budget and launch timeline.`
    );
  } else if (topDeploy.model === 'Private Cloud') {
    deploymentReasoning.push(
      `Single-tenant isolation enforces strict regulatory residency, dedicated hardware boundaries, and tailored audit trails.`,
      `Best aligned with ${inputs.control.toLowerCase()} infrastructure governance and deterministic compliance requirements.`,
      `Trade-off: higher baseline operational cost and longer provisioning compared to elastic public regions.`
    );
  } else if (topDeploy.model === 'Hybrid Cloud') {
    deploymentReasoning.push(
      `Keeps sensitive ${inputs.sensitivity.toLowerCase()} core records on dedicated infrastructure while bursting ${inputs.traffic.toLowerCase()} workloads to public cloud.`,
      `Ideal bridge when regulatory policies coexist with peak traffic elasticity and cost optimization goals.`,
      `Requires unified identity federation (SSO/IAM) and encrypted private interconnect links.`
    );
  } else {
    deploymentReasoning.push(
      `Shares infrastructure and governance costs across peer institutions with similar ${inputs.sensitivity.toLowerCase()} compliance mandates.`,
      `Strong fit for research, academic, healthcare, or public-sector ecosystems requiring shared audit standards.`,
      `Lower cost per tenant than dedicated private cloud while maintaining stricter boundaries than general public cloud.`
    );
  }

  // 5. NIST SP 800-145 Five Essential Characteristics Scorecard
  const onDemand =
    topService.model === 'IaaS' ? 92 : topService.model === 'PaaS' ? 96 : 85;
  const broadNetwork =
    topDeploy.model === 'Public Cloud'
      ? 98
      : topDeploy.model === 'Hybrid Cloud'
      ? 88
      : topDeploy.model === 'Community Cloud'
      ? 78
      : 68;
  const resourcePooling =
    topDeploy.model === 'Public Cloud'
      ? 96
      : topDeploy.model === 'Community Cloud'
      ? 80
      : topDeploy.model === 'Hybrid Cloud'
      ? 74
      : 54;
  const rapidElasticity =
    inputs.traffic === 'Unpredictable Spikes'
      ? topDeploy.model === 'Private Cloud'
        ? 62
        : 97
      : inputs.traffic === 'Seasonal'
      ? topDeploy.model === 'Private Cloud'
        ? 66
        : 90
      : 78;
  const measuredService =
    topService.model === 'IaaS' ? 96 : topService.model === 'PaaS' ? 92 : 84;

  const toRating = (s: number): 'High' | 'Moderate' | 'Selective' =>
    s >= 85 ? 'High' : s >= 68 ? 'Moderate' : 'Selective';

  const nistScores: NistScore[] = [
    {
      key: 'on-demand',
      label: 'On-Demand Self-Service',
      score: onDemand,
      rating: toRating(onDemand),
      description: 'Provision compute, storage, or seats automatically without human intervention.',
      leverageNote:
        topService.model === 'PaaS'
          ? 'Git-push pipelines spin up managed runtimes in seconds.'
          : topService.model === 'IaaS'
          ? 'Terraform / API calls launch VMs and block volumes on demand.'
          : 'Tenant admins assign licenses and storage quotas instantly.',
    },
    {
      key: 'broad-network',
      label: 'Broad Network Access',
      score: broadNetwork,
      rating: toRating(broadNetwork),
      description: 'Accessible over standard network protocols from laptops, mobile, and edge clients.',
      leverageNote:
        topDeploy.model === 'Private Cloud'
          ? 'Intentionally scoped via VPN/Zero-Trust gateways to protect sensitive assets.'
          : 'TLS-secured global endpoints deliver low-latency browser & API access.',
    },
    {
      key: 'resource-pooling',
      label: 'Resource Pooling',
      score: resourcePooling,
      rating: toRating(resourcePooling),
      description: 'Multi-tenant hardware pools dynamically serve workloads with logical isolation.',
      leverageNote:
        topDeploy.model === 'Private Cloud'
          ? 'Single-tenant dedicated hardware trades pooling density for strict isolation.'
          : 'High utilization density passes economies of scale directly into lower unit rates.',
    },
    {
      key: 'rapid-elasticity',
      label: 'Rapid Elasticity',
      score: rapidElasticity,
      rating: toRating(rapidElasticity),
      description: 'Capabilities scale outward and inward rapidly commensurate with live demand.',
      leverageNote:
        inputs.traffic === 'Unpredictable Spikes'
          ? 'Critical defense against sudden bursts — auto-scales out and reclaims idle nodes.'
          : 'Right-sizes capacity cleanly between baseline and peak operating windows.',
    },
    {
      key: 'measured-service',
      label: 'Measured Service',
      score: measuredService,
      rating: toRating(measuredService),
      description: 'Transparent metering monitors, controls, and bills exact resource consumption.',
      leverageNote:
        topService.model === 'SaaS'
          ? 'Metered cleanly per active user seat plus storage overage tiers.'
          : 'Hourly vCPU, RAM, storage, and egress metering enables FinOps chargebacks.',
    },
  ];

  return {
    recommendedService: topService.model,
    serviceConfidence,
    serviceScores,
    serviceReasoning,
    budgetNote,
    budgetFit,
    recommendedDeployment: topDeploy.model,
    deploymentConfidence,
    deploymentScores,
    deploymentReasoning,
    nistScores,
    suggestedWorkload,
  };
}
