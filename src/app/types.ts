import type { LucideIcon } from "lucide-react";
import type { RiskLevel } from "../types";

export type PageId =
  | "Dashboard"
  | "Network View"
  | "Leakage Zones"
  | "Suspicious Customers"
  | "Field Cases"
  | "Data Upload"
  | "Reports"
  | "Settings";

export type NavItem = {
  id: PageId;
  icon: LucideIcon;
};

export type SearchResult = {
  id: string;
  type: "customer" | "zone";
  title: string;
  detail: string;
  page: PageId;
};

export type ZoneSortKey = "loss-desc" | "value-desc" | "customers-desc" | "name-asc";
export type CustomerSortKey = "risk-desc" | "loss-desc" | "change-asc" | "name-asc" | "transformer-asc";
export type CaseRiskFilter = RiskLevel | "All";

export type DashboardTotals = {
  energyReceived: number;
  billed: number;
  collected: number;
  suspicious: number;
  confirmedRecoveries: number;
  estimatedLeakageValue: number;
};
