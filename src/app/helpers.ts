import { customers } from "../data";
import type { CaseStatus, Customer, FieldCase, TransformerZone } from "../types";
import { changePercent, estimatedValueNaira, suspiciousLossMwh } from "../utils";
import type { CustomerSortKey, ZoneSortKey } from "./types";

export function matchesQuery(value: string | number, query: string) {
  return String(value).toLowerCase().includes(query);
}

export function activeQueries(...values: string[]) {
  return values.map((value) => value.trim().toLowerCase()).filter(Boolean);
}

export function fieldsMatchQueries(fields: Array<string | number>, queries: string[]) {
  return queries.every((query) => fields.some((field) => matchesQuery(field, query)));
}

export function compareText(a: string, b: string) {
  return a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });
}

export function collectionGap(customer: Customer) {
  return Math.max(0, customer.amountBilled - customer.amountCollected);
}

export function sortZones(zones: TransformerZone[], sortKey: ZoneSortKey) {
  return [...zones].sort((a, b) => {
    if (sortKey === "value-desc") return estimatedValueNaira(b) - estimatedValueNaira(a);
    if (sortKey === "customers-desc") return b.customers - a.customers;
    if (sortKey === "name-asc") return compareText(a.id, b.id);
    return suspiciousLossMwh(b) - suspiciousLossMwh(a);
  });
}

export function sortCustomers(customerRows: Customer[], sortKey: CustomerSortKey) {
  return [...customerRows].sort((a, b) => {
    if (sortKey === "loss-desc") return collectionGap(b) - collectionGap(a);
    if (sortKey === "change-asc") return changePercent(a) - changePercent(b);
    if (sortKey === "name-asc") return compareText(a.name, b.name);
    if (sortKey === "transformer-asc") return compareText(a.transformerId, b.transformerId) || compareText(a.name, b.name);
    return b.riskScore - a.riskScore;
  });
}

export function caseStageLabel(status: CaseStatus) {
  if (status === "New" || status === "Assigned") return "Assign";
  if (status === "Inspection Scheduled" || status === "Inspection Done") return "Inspect";
  if (status === "Confirmed Bypass" || status === "Confirmed Meter Fault" || status === "Disputed") return "Confirm";
  return "Close";
}

export function getNextCaseStatus(status: CaseStatus): CaseStatus | null {
  const nextStatus: Partial<Record<CaseStatus, CaseStatus>> = {
    New: "Assigned",
    Assigned: "Inspection Scheduled",
    "Inspection Scheduled": "Inspection Done",
    "Inspection Done": "Confirmed Bypass",
    "Confirmed Bypass": "Recovered",
    "Confirmed Meter Fault": "Recovered",
    Disputed: "Inspection Scheduled",
  };

  return nextStatus[status] ?? null;
}

export function getCaseMoveCopy(status: CaseStatus) {
  const copy: Partial<Record<CaseStatus, string>> = {
    New: "Assign owner",
    Assigned: "Schedule visit",
    "Inspection Scheduled": "Mark inspected",
    "Inspection Done": "Confirm issue",
    "Confirmed Bypass": "Close case",
    "Confirmed Meter Fault": "Close case",
    Disputed: "Reinspect",
  };

  return copy[status] ?? "Move case";
}

export function selectCaseCandidate(transformer: TransformerZone, customer?: Customer) {
  return (
    customer ??
    customers
      .filter((item) => item.transformerId === transformer.id)
      .sort((a, b) => Number(b.isAnomaly) - Number(a.isAnomaly) || b.riskScore - a.riskScore)[0]
  );
}

export function isActiveFieldCase(fieldCase: FieldCase) {
  return !["Recovered", "Resolved", "False Positive"].includes(fieldCase.status);
}

export function getActiveCaseForCustomer(cases: FieldCase[], customerId: string) {
  return cases.find((fieldCase) => fieldCase.customerId === customerId && isActiveFieldCase(fieldCase));
}

export function getFieldCaseActionCopy(existingCase?: FieldCase) {
  return existingCase ? "Open case" : "Create case";
}
