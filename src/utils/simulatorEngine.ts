import type {
  AutoScalePolicy,
  ScalingAction,
  ScalingEvent,
  SimTick,
  SimulationSummary,
  TrafficPreset,
} from '../types/cloudwise';
import { formatHour } from './formatters';

/**
 * Computes incoming requests for each of the 24 hours combining the preset curve
 * with a Gaussian-shaped custom spike centered on `spikeHour`.
 */
export function buildHourlyTraffic(
  preset: TrafficPreset,
  spikeHour: number,
  spikeIntensityPct: number
): number[] {
  return preset.baseRps.map((base, h) => {
    const distance = Math.min(Math.abs(h - spikeHour), 24 - Math.abs(h - spikeHour));
    const bell = Math.exp(-(distance * distance) / 2.2);
    const boost = 1 + (spikeIntensityPct / 100) * bell;
    return Math.round(base * boost);
  });
}

export function runAutoScaleSimulation(
  preset: TrafficPreset,
  policy: AutoScalePolicy,
  spikeHour: number,
  spikeIntensityPct: number
): SimulationSummary {
  const minInst = Math.max(1, Math.min(policy.minInstances, policy.maxInstances));
  const maxInst = Math.max(minInst, policy.maxInstances);
  const hourlyRequests = buildHourlyTraffic(preset, spikeHour, spikeIntensityPct);

  let instances = minInst;
  let cooldownRemaining = 0;
  let cumulativeAuto = 0;
  let cumulativeStatic = 0;
  let peakCpuPct = 0;
  let peakRequests = 0;
  let totalInstanceHours = 0;
  let scaleOutCount = 0;
  let scaleInCount = 0;

  const ticks: SimTick[] = [];
  const events: ScalingEvent[] = [];

  for (let hour = 0; hour < 24; hour++) {
    const timeLabel = formatHour(hour);
    const requests = hourlyRequests[hour];
    peakRequests = Math.max(peakRequests, requests);

    // At 70% CPU, one instance comfortably processes rpsPerInstance
    const capacityPerInstAt100 = policy.rpsPerInstance / 0.7;
    const rawCpu = (requests / (instances * capacityPerInstAt100)) * 100;
    const cpuBefore = Math.min(100, Math.round(rawCpu));

    let action: ScalingAction = 'STEADY';
    const instancesBefore = instances;
    let cpuAfter = cpuBefore;
    let message = `Load balanced at ${cpuBefore}% CPU across ${instances} instance${instances > 1 ? 's' : ''}.`;

    if (rawCpu > policy.scaleOutThreshold) {
      if (instances >= maxInst) {
        action = 'AT_MAX';
        message = `CPU hit ${cpuBefore}% > ${policy.scaleOutThreshold}%: Already at Max capacity (${maxInst} instances).`;
      } else if (cooldownRemaining > 0) {
        action = 'COOLDOWN';
        message = `CPU hit ${cpuBefore}% > ${policy.scaleOutThreshold}%: Held at ${instances} instances (cooldown ${cooldownRemaining}h left).`;
      } else {
        // Compute desired instances to target ~62% utilization
        const desired = Math.ceil(requests / (capacityPerInstAt100 * 0.62));
        const nextInst = Math.min(maxInst, Math.max(instances + 1, desired));
        instances = nextInst;
        cpuAfter = Math.min(100, Math.round((requests / (instances * capacityPerInstAt100)) * 100));
        cooldownRemaining = Math.max(0, policy.cooldownHours);
        action = 'SCALE_OUT';
        scaleOutCount++;
        message = `CPU hit ${cpuBefore}% > ${policy.scaleOutThreshold}%: Scaled OUT from ${instancesBefore} to ${instances} instances (→ ${cpuAfter}% CPU).`;
      }
    } else if (rawCpu < policy.scaleInThreshold) {
      if (instances <= minInst) {
        action = 'AT_MIN';
        message = `CPU at ${cpuBefore}% < ${policy.scaleInThreshold}%: Holding Min floor (${minInst} instances).`;
      } else if (cooldownRemaining > 0) {
        action = 'COOLDOWN';
        message = `CPU at ${cpuBefore}% < ${policy.scaleInThreshold}%: Scale-in paused (cooldown ${cooldownRemaining}h left).`;
      } else {
        const desired = Math.ceil(requests / (capacityPerInstAt100 * 0.55));
        const nextInst = Math.max(minInst, Math.min(instances - 1, desired));
        instances = nextInst;
        cpuAfter = Math.min(100, Math.round((requests / (instances * capacityPerInstAt100)) * 100));
        cooldownRemaining = Math.max(0, policy.cooldownHours);
        action = 'SCALE_IN';
        scaleInCount++;
        message = `CPU dropped to ${cpuBefore}% < ${policy.scaleInThreshold}%: Scaled IN from ${instancesBefore} to ${instances} instances (→ ${cpuAfter}% CPU).`;
      }
    } else {
      if (cooldownRemaining > 0) cooldownRemaining--;
    }

    // Only decrement cooldown when we didn't just trigger a fresh scaling event
    if (action === 'COOLDOWN' && cooldownRemaining > 0) {
      cooldownRemaining--;
    }

    peakCpuPct = Math.max(peakCpuPct, cpuAfter);
    totalInstanceHours += instances;

    const autoScaledCostINR = instances * policy.instanceHourlyCostINR;
    const staticPeakCostINR = maxInst * policy.instanceHourlyCostINR;
    cumulativeAuto += autoScaledCostINR;
    cumulativeStatic += staticPeakCostINR;

    ticks.push({
      hour,
      timeLabel,
      requests,
      cpuPct: cpuAfter,
      activeInstances: instances,
      autoScaledCostINR,
      staticPeakCostINR,
      cumulativeAutoCostINR: cumulativeAuto,
      cumulativeStaticCostINR: cumulativeStatic,
      action,
    });

    events.push({
      hour,
      timeLabel,
      action,
      cpuBefore,
      cpuAfter,
      instancesBefore,
      instancesAfter: instances,
      requests,
      message,
    });
  }

  const staticInstanceHours = maxInst * 24;
  const savingsINR = Math.max(0, cumulativeStatic - cumulativeAuto);
  const wasteEliminatedPct =
    cumulativeStatic > 0 ? Math.round((savingsINR / cumulativeStatic) * 1000) / 10 : 0;

  return {
    ticks,
    events,
    autoScaledTotalINR: cumulativeAuto,
    staticPeakTotalINR: cumulativeStatic,
    savingsINR,
    wasteEliminatedPct,
    peakCpuPct,
    peakRequests,
    totalInstanceHours,
    staticInstanceHours,
    scaleOutCount,
    scaleInCount,
  };
}
