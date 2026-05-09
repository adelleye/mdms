export type RiskLevel = "Critical" | "High" | "Medium" | "Low";

export type IssueType =
  | "Sudden Consumption Drop"
  | "Zero Consumption"
  | "Inactive Account Consuming"
  | "Meter Not Reporting"
  | "High Collection Gap"
  | "Customer in High-Loss Transformer Zone";

export type CaseStatus =
  | "New"
  | "Assigned"
  | "Inspection Scheduled"
  | "Inspection Done"
  | "Confirmed Bypass"
  | "Confirmed Meter Fault"
  | "False Positive"
  | "Resolved"
  | "Disputed"
  | "Recovered";

export interface TransformerZone {
  id: string;
  location: string;
  feeder: string;
  capacityKva: number;
  customers: number;
  energyReceivedMwh: number;
  customerBilledMwh: number;
  collectionRate: number;
}

export interface Customer {
  id: string;
  name: string;
  meterNumber: string;
  address: string;
  transformerId: string;
  tariffClass: string;
  currentMonthKwh: number;
  previousThreeMonthAverageKwh: number;
  amountBilled: number;
  amountCollected: number;
  issueType: IssueType;
  riskScore: number;
  recommendedAction: string;
  isAnomaly: boolean;
}

export interface FieldCase {
  id: string;
  customerId: string;
  transformerId: string;
  issue: IssueType;
  priority: RiskLevel;
  status: CaseStatus;
  assignedTo: string;
  scheduledDate: string;
  flagReason: string;
  checklist: string[];
  resolution: string;
  recoveredAmount: number;
  evidenceCount: number;
}

export interface UploadResult {
  rowsUploaded: number;
  rowsWithErrors: number;
  duplicateAccounts: number;
  missingMeterNumbers: number;
  missingTransformerMappings: number;
}

export interface ReportCard {
  title: string;
  description: string;
  metric: string;
  action: string;
}
