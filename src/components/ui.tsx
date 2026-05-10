import {
  CheckCircle2,
  Info,
  LucideIcon,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import type { CaseStatus, RiskLevel } from "../types";
import { formatNumber } from "../utils";

export type Toast = {
  title: string;
  detail: string;
  tone: "success" | "warning";
};

const statusTone: Record<CaseStatus, string> = {
  New: "navy",
  Assigned: "blue",
  "Inspection Scheduled": "amber",
  "Inspection Done": "teal",
  "Confirmed Bypass": "red",
  "Confirmed Meter Fault": "orange",
  "False Positive": "slate",
  Resolved: "green",
  Disputed: "red",
  Recovered: "green",
};

export function KpiCard({
  featured = false,
  label,
  value,
  subvalue,
  trend,
  icon: Icon,
  tone,
  tooltip,
}: {
  featured?: boolean;
  label: string;
  value: string;
  subvalue: string;
  trend: string;
  icon: LucideIcon;
  tone: "amber" | "blue" | "green" | "red";
  tooltip: string;
}) {
  return (
    <article className={`kpi-card tone-${tone} ${featured ? "featured" : ""}`}>
      <div className="card-topline">
        <span>
          {label}
          <InfoTip label={tooltip} />
        </span>
        <div className="kpi-icon" aria-hidden="true">
          <Icon size={22} />
        </div>
      </div>
      <strong className="kpi-value">{value}</strong>
      <span className="kpi-subvalue">{subvalue}</span>
      <span className="kpi-trend">{trend}</span>
    </article>
  );
}

export function PanelTitle({ title, info }: { title: string; info: string }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      <InfoTip label={info} />
    </div>
  );
}

export function TableShellHeader({
  title,
  info,
  meta,
  children,
}: {
  title?: string;
  info?: string;
  meta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`table-shell-head ${title ? "" : "is-toolbar-only"}`}>
      {title ? (
        <div className="table-shell-heading">
          <PanelTitle title={title} info={info ?? title} />
        </div>
      ) : null}
      <div className="table-controls">{children}</div>
      {meta ? (
        <div className="table-shell-meta" aria-label="Table summary">
          {meta}
        </div>
      ) : null}
    </div>
  );
}

export function InfoTip({ label }: { label: string }) {
  return (
    <span className="info-wrap">
      <button className="info-button" type="button" aria-label={label}>
        <Info size={14} />
      </button>
      <span className="tooltip" role="tooltip">
        {label}
      </span>
    </span>
  );
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  return <span className={`pill risk-badge risk-${level.toLowerCase()}`}>{level}</span>;
}

export function StatusBadge({ status }: { status: CaseStatus }) {
  return <span className={`pill status-badge tone-${statusTone[status]}`}>{status}</span>;
}

export function IssuePill({ issue }: { issue: string }) {
  return <span className="pill issue-pill">{issue}</span>;
}

export function MetricPill({ value }: { value: number | string }) {
  return <span className="pill metric-pill">{value}</span>;
}

export function ToastView({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  if (!toast.title) return null;

  return (
    <div className={`toast toast-${toast.tone}`} role="status">
      <CheckCircle2 size={20} />
      <div>
        <strong>{toast.title}</strong>
        <span>{toast.detail}</span>
      </div>
      <button className="icon-button small" type="button" aria-label="Dismiss message" onClick={onDismiss}>
        <X size={16} />
      </button>
    </div>
  );
}

export function ProfileBlock({
  icon: Icon,
  label,
  title,
  lines,
}: {
  icon: LucideIcon;
  label: string;
  title: string;
  lines: string[];
}) {
  return (
    <div className="profile-block">
      <Icon size={20} />
      <div>
        <span>{label}</span>
        <strong>{title}</strong>
        {lines.map((line) => (
          <em key={line}>{line}</em>
        ))}
      </div>
    </div>
  );
}

export function ResultMetric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{formatNumber(value)}</strong>
    </div>
  );
}

export function SettingRow({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="setting-row">
      <strong>{value}</strong>
      <div>
        <span>{label}</span>
        <p>{detail}</p>
      </div>
    </div>
  );
}

export function ToggleRow({ label, defaultChecked = false }: { label: string; defaultChecked?: boolean }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <input type="checkbox" defaultChecked={defaultChecked} />
      <i aria-hidden="true" />
    </label>
  );
}
