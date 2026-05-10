import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  MapPin,
  Network,
  Settings,
  UploadCloud,
  Users,
} from "lucide-react";
import type { Toast } from "../components/ui";
import type { FieldCase } from "../types";
import type { CustomerSortKey, NavItem, PageId, ZoneSortKey } from "./types";

export const navItems: NavItem[] = [
  { id: "Dashboard", icon: LayoutDashboard },
  { id: "Network View", icon: Network },
  { id: "Leakage Zones", icon: MapPin },
  { id: "Suspicious Customers", icon: Users },
  { id: "Field Cases", icon: ClipboardList },
  { id: "Data Upload", icon: UploadCloud },
  { id: "Reports", icon: FileText },
  { id: "Settings", icon: Settings },
];

export const pageDescriptions: Record<PageId, string> = {
  Dashboard: "See how much feeder energy entered the network, how much became customer bills, how much cash came in, and where field teams should recover lost revenue.",
  "Network View": "Each row is a transformer in your selected feeder. Click any zone to see the customers behind it, who's losing energy, who's flagged, and what to do next.",
  "Leakage Zones": "Rank transformer zones by the energy that cannot be explained by customer bills or normal technical loss.",
  "Suspicious Customers": "Review accounts with zero use, sudden drops, meter issues, or payment gaps that need revenue-protection follow-up.",
  "Field Cases": "Turn suspicious findings into inspections, assignments, evidence, and recovery outcomes.",
  "Data Upload": "Load monthly operational files and see the data quality checks that affect trust in the dashboard.",
  Reports: "Export operational reports that explain losses, actions, and recovered revenue.",
  Settings: "Tune the prototype thresholds used for loss estimates, risk levels, and customer flags.",
};

export const caseLanes: Array<{ label: string; description: string; statuses: FieldCase["status"][] }> = [
  { label: "Assign", description: "Owner and visit plan", statuses: ["New", "Assigned"] },
  { label: "Inspect", description: "Site visit in progress", statuses: ["Inspection Scheduled", "Inspection Done"] },
  { label: "Confirm", description: "Fault or bypass validated", statuses: ["Confirmed Bypass", "Confirmed Meter Fault", "Disputed"] },
  { label: "Close", description: "Recovered or ruled out", statuses: ["Recovered", "Resolved", "False Positive"] },
];

export const zoneSortOptions: Array<{ value: ZoneSortKey; label: string }> = [
  { value: "loss-desc", label: "Highest loss" },
  { value: "value-desc", label: "Highest value" },
  { value: "customers-desc", label: "Most customers" },
  { value: "name-asc", label: "Transformer A-Z" },
];

export const customerSortOptions: Array<{ value: CustomerSortKey; label: string }> = [
  { value: "risk-desc", label: "Highest risk" },
  { value: "loss-desc", label: "Largest collection gap" },
  { value: "change-asc", label: "Biggest usage drop" },
  { value: "name-asc", label: "Customer A-Z" },
  { value: "transformer-asc", label: "Transformer A-Z" },
];

export const emptyToast: Toast = {
  title: "",
  detail: "",
  tone: "success",
};
