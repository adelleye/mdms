import { averageTariffPerKwh, expectedTechnicalLossRate } from "./data";
import type { Customer, RiskLevel, TransformerZone } from "./types";

export function expectedTechnicalLossMwh(energyReceivedMwh: number) {
  return energyReceivedMwh * expectedTechnicalLossRate;
}

export function suspiciousLossMwh(transformer: TransformerZone) {
  return Math.max(
    transformer.energyReceivedMwh -
      transformer.customerBilledMwh -
      expectedTechnicalLossMwh(transformer.energyReceivedMwh),
    0,
  );
}

export function suspiciousLossPercent(transformer: TransformerZone) {
  return (suspiciousLossMwh(transformer) / transformer.energyReceivedMwh) * 100;
}

export function estimatedValueNaira(transformer: TransformerZone) {
  return suspiciousLossMwh(transformer) * 1000 * averageTariffPerKwh;
}

export function collectedEnergyMwh(transformer: TransformerZone) {
  return transformer.customerBilledMwh * transformer.collectionRate;
}

export function transformerRisk(transformer: TransformerZone): RiskLevel {
  const percent = suspiciousLossPercent(transformer);

  if (percent >= 45) return "Critical";
  if (percent >= 22) return "High";
  if (percent >= 8) return "Medium";
  return "Low";
}

export function riskFromScore(score: number): RiskLevel {
  if (score >= 90) return "Critical";
  if (score >= 75) return "High";
  if (score >= 58) return "Medium";
  return "Low";
}

export function changePercent(customer: Customer) {
  const previous = customer.previousThreeMonthAverageKwh;
  if (previous === 0) return 0;
  return ((customer.currentMonthKwh - previous) / previous) * 100;
}

export function isSuddenDrop(customer: Customer) {
  return customer.currentMonthKwh <= customer.previousThreeMonthAverageKwh * 0.4;
}

export function formatNumber(value: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-NG", {
    maximumFractionDigits,
  }).format(value);
}

export function formatMwh(value: number, maximumFractionDigits = 0) {
  return `${formatNumber(value, maximumFractionDigits)} MWh`;
}

export function formatKwh(value: number, maximumFractionDigits = 0) {
  return `${formatNumber(value, maximumFractionDigits)} kWh`;
}

export function formatNaira(value: number) {
  if (value >= 1_000_000_000) {
    return `₦${formatNumber(value / 1_000_000_000, 2)}B`;
  }

  if (value >= 1_000_000) {
    return `₦${formatNumber(value / 1_000_000, 1)}M`;
  }

  return `₦${formatNumber(value)}`;
}

export function sortBySuspiciousLoss(transformers: TransformerZone[]) {
  return [...transformers].sort((a, b) => suspiciousLossMwh(b) - suspiciousLossMwh(a));
}

export function getCustomer(customerId: string, customers: Customer[]) {
  return customers.find((customer) => customer.id === customerId);
}

export function getTransformer(transformerId: string, transformers: TransformerZone[]) {
  return transformers.find((transformer) => transformer.id === transformerId);
}
