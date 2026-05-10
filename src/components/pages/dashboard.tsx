import { AlertTriangle, ArrowRight, CheckCircle2, ClipboardCheck, Coins, FileSpreadsheet, Zap } from "lucide-react";
import { getActiveCaseForCustomer, selectCaseCandidate } from "../../app/helpers";
import type { DashboardTotals, PageId } from "../../app/types";
import { averageTariffPerKwh } from "../../data";
import type { Customer, FieldCase, TransformerZone } from "../../types";
import {
  changePercent,
  formatMwh,
  formatNaira,
  formatNumber,
  isSuddenDrop,
  riskFromScore,
  suspiciousLossMwh,
  suspiciousLossPercent,
  transformerRisk,
} from "../../utils";
import { FieldCaseActionButton } from "../controls";
import { KpiCard, PanelTitle, RiskBadge } from "../ui";

export function DashboardPage({
  totals,
  cases,
  topZones,
  anomalousCustomers,
  onCreateCase,
  onNavigate,
}: {
  totals: DashboardTotals;
  cases: FieldCase[];
  topZones: TransformerZone[];
  anomalousCustomers: Customer[];
  onCreateCase: (transformer: TransformerZone, customer?: Customer) => void;
  onNavigate: (page: PageId) => void;
}) {
  const openCases = cases.filter((fieldCase) => !["Recovered", "Resolved", "False Positive"].includes(fieldCase.status)).length;

  return (
    <div className="dashboard-grid page-enter">
      <div className="kpi-grid">
        <KpiCard
          featured
          label="Estimated Leakage"
          value={formatNaira(totals.estimatedLeakageValue)}
          subvalue={formatMwh(totals.suspicious)}
          trend={`${((totals.suspicious / totals.energyReceived) * 100).toFixed(1)}% of received`}
          icon={AlertTriangle}
          tone="red"
          tooltip="Estimated naira value of energy that entered the network but did not become valid customer bills after normal technical loss."
        />
        <KpiCard
          label="Energy Received"
          value={formatMwh(totals.energyReceived)}
          subvalue={formatNaira(totals.energyReceived * 1000 * averageTariffPerKwh)}
          trend="+6.2% vs Apr"
          icon={Zap}
          tone="amber"
          tooltip="Metered energy sent into the Ajah feeder and transformer zones during the month."
        />
        <KpiCard
          label="Energy Billed"
          value={formatMwh(totals.billed)}
          subvalue={formatNaira(totals.billed * 1000 * averageTariffPerKwh)}
          trend="+5.1% vs Apr"
          icon={FileSpreadsheet}
          tone="blue"
          tooltip="The part of received energy captured by customer meters and converted into bills."
        />
        <KpiCard
          label="Energy Collected"
          value={formatMwh(totals.collected)}
          subvalue={formatNaira(totals.collected * 1000 * averageTariffPerKwh)}
          trend="+7.3% vs Apr"
          icon={Coins}
          tone="green"
          tooltip="Cash paid by customers, shown as an energy equivalent using the average tariff."
        />
        <KpiCard
          label="Open Field Cases"
          value={formatNumber(openCases)}
          subvalue={`${cases.filter((fieldCase) => fieldCase.priority === "Critical").length} critical priority`}
          trend="Needs action"
          icon={ClipboardCheck}
          tone="blue"
          tooltip="Open inspections for customers or transformer zones that still need field action."
        />
        <KpiCard
          label="Confirmed Recoveries"
          value={formatNaira(totals.confirmedRecoveries)}
          subvalue="From confirmed field outcomes"
          trend="+23.4% vs Apr"
          icon={CheckCircle2}
          tone="green"
          tooltip="Revenue already recovered from confirmed bypass, meter fault, corrected billing, or settled cases."
        />
      </div>

      <div className="insight-grid">
        <section className="panel funnel-panel">
          <PanelTitle title="Leakage Funnel" info="Shows the money story: energy enters the network, some becomes customer bills, and only paid bills become cash." />
          <LeakageFunnel received={totals.energyReceived} billed={totals.billed} collected={totals.collected} />
          <button className="panel-link" type="button" onClick={() => onNavigate("Leakage Zones")}>
            View leakage analysis <ArrowRight size={16} />
          </button>
        </section>

        <section className="panel table-panel customer-panel">
          <PanelTitle title="Top 5 Suspicious Customers" info="Customers most likely causing revenue loss because usage dropped, reads went missing, or payments did not match bills." />
          <MiniCustomerTable customers={anomalousCustomers.slice(0, 5)} onNavigate={() => onNavigate("Suspicious Customers")} />
        </section>

        <section className="panel table-panel zone-panel">
          <PanelTitle title="Top 5 Leakage Transformer Zones" info="Transformer zones where received energy is much higher than customer bills, after allowing for normal network loss." />
          <MiniZoneTable zones={topZones} cases={cases} onCreateCase={onCreateCase} />
          <button className="panel-link" type="button" onClick={() => onNavigate("Leakage Zones")}>
            Go to leakage zones <ArrowRight size={16} />
          </button>
        </section>
      </div>

      <div className="dashboard-bottom">
        <section className="panel case-summary-panel">
          <PanelTitle title="Case Status" info="How open loss findings are moving from new inspection work to confirmed, resolved, or recovered cases." />
          <CaseSummary cases={cases} />
        </section>

        <section className="panel trend-panel">
          <PanelTitle title="Recovery Trend" info="Confirmed revenue recovered from completed cases over the last six months." />
          <RecoveryTrend />
        </section>
      </div>
    </div>
  );
}

export function LeakageFunnel({ received, billed, collected }: { received: number; billed: number; collected: number }) {
  const billedPercent = (billed / received) * 100;
  const collectedPercent = (collected / received) * 100;
  const billedLeakage = received - billed;
  const collectionGap = billed - collected;
  const rows = [
    { label: "Energy received", value: received, percent: 100, tier: "1" },
    { label: "Energy billed", value: billed, percent: billedPercent, tier: "2" },
    { label: "Cash collected", value: collected, percent: collectedPercent, tier: "3" },
  ];

  return (
    <div className="funnel-wrap">
      <div className="funnel-stack" aria-label="Leakage funnel">
        {rows.map((row) => (
          <div className="funnel-row" data-tier={row.tier} key={row.label}>
            <div>
              <div className="funnel-row-head">
                <span className="funnel-marker" />
                <span className="funnel-label">{row.label}</span>
              </div>
              <strong className="funnel-num">{formatMwh(row.value)}</strong>
            </div>
            <span className="funnel-pct">{row.percent.toFixed(row.percent === 100 ? 0 : 1)}%</span>
            <div className="funnel-bar-wrap">
              <i className="funnel-bar" style={{ width: `${Math.max(row.percent, 4)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="leakage-callouts">
        <div>
          <strong>{formatMwh(billedLeakage)}</strong>
          <span>Unbilled leakage</span>
        </div>
        <div>
          <strong>{formatMwh(collectionGap)}</strong>
          <span>Collection gap</span>
        </div>
      </div>
    </div>
  );
}

export function MiniZoneTable({
  zones,
  cases,
  onCreateCase,
}: {
  zones: TransformerZone[];
  cases: FieldCase[];
  onCreateCase: (zone: TransformerZone) => void;
}) {
  return (
    <div className="table-scroll">
      <table className="data-table compact-table mini-zone-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Transformer / Zone</th>
            <th>Est. Leakage</th>
            <th>Loss %</th>
            <th>Risk</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {zones.map((zone, index) => {
            const candidate = selectCaseCandidate(zone);
            const existingCase = getActiveCaseForCustomer(cases, candidate.id);

            return (
              <tr key={zone.id}>
                <td>{index + 1}</td>
                <td>
                  <strong>{zone.id}</strong>
                  <span>{zone.location}</span>
                </td>
                <td>{formatMwh(suspiciousLossMwh(zone))}</td>
                <td>{suspiciousLossPercent(zone).toFixed(1)}%</td>
                <td>
                  <RiskBadge level={transformerRisk(zone)} />
                </td>
                <td>
                  <FieldCaseActionButton existingCase={existingCase} onClick={() => onCreateCase(zone)} subjectName={candidate.name} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function MiniCustomerTable({ customers, onNavigate }: { customers: Customer[]; onNavigate: () => void }) {
  return (
    <div className="customer-signal-wrap">
      <div className="customer-signal-scroll" role="region" aria-label="Top suspicious customers" tabIndex={0}>
        <div className="customer-signal-list">
          {customers.map((customer, index) => (
            <article className="customer-signal" key={customer.id}>
              <span className="customer-rank">{index + 1}</span>
              <div className="customer-main">
                <strong>{customer.name}</strong>
                <span>{customer.id}</span>
              </div>
              <RiskBadge level={riskFromScore(customer.riskScore)} />
              <div className="customer-meta">
                <span>{customer.transformerId}</span>
                <b className={isSuddenDrop(customer) ? "negative" : ""}>{changePercent(customer).toFixed(0)}%</b>
              </div>
            </article>
          ))}
        </div>
      </div>
      <button className="panel-link" type="button" onClick={onNavigate}>
        Go to suspicious customers <ArrowRight size={16} />
      </button>
    </div>
  );
}

export function CaseSummary({ cases }: { cases: FieldCase[] }) {
  const groups = [
    { label: "New or assigned", value: cases.filter((fieldCase) => ["New", "Assigned"].includes(fieldCase.status)).length, color: "#1F1B17" },
    {
      label: "Scheduled",
      value: cases.filter((fieldCase) => fieldCase.status === "Inspection Scheduled").length,
      color: "#A56708",
    },
    {
      label: "Confirmed",
      value: cases.filter((fieldCase) => ["Confirmed Bypass", "Confirmed Meter Fault"].includes(fieldCase.status)).length,
      color: "#9F2B2B",
    },
    {
      label: "Resolved or recovered",
      value: cases.filter((fieldCase) => ["Resolved", "Recovered", "False Positive"].includes(fieldCase.status)).length,
      color: "#2A6F4D",
    },
    { label: "Disputed", value: cases.filter((fieldCase) => fieldCase.status === "Disputed").length, color: "#8B857B" },
  ];
  const total = cases.length;
  let running = 0;
  const slices = groups
    .map((group) => {
      const start = (running / total) * 360;
      running += group.value;
      const end = (running / total) * 360;
      return `${group.color} ${start}deg ${end}deg`;
    })
    .join(", ");

  return (
    <div className="case-summary">
      <div className="donut" style={{ background: `conic-gradient(${slices})` }} aria-label={`${total} total cases`}>
        <div>
          <strong>{total}</strong>
          <span>Total cases</span>
        </div>
      </div>
      <div className="summary-list">
        {groups.map((group) => (
          <div key={group.label} className="summary-row">
            <span className="legend-dot" style={{ backgroundColor: group.color }} />
            <span>{group.label}</span>
            <strong>{group.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RecoveryTrend() {
  const months = [
    { label: "Dec", value: 14.2 },
    { label: "Jan", value: 18.6 },
    { label: "Feb", value: 21.4 },
    { label: "Mar", value: 25.8 },
    { label: "Apr", value: 28.5 },
    { label: "May", value: 31.2 },
  ];
  const maxValue = 35;
  const chartPoints = months
    .map((month, index) => {
      const x = 50 + index * 100;
      const y = 130 - (month.value / maxValue) * 110;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="trend-card">
      <div className="trend-stats">
        <strong>₦142.7M</strong>
        <span>recovered</span>
        <em>+23.4% vs prior 6mo</em>
      </div>
      <div className="trend-chart-wrap">
        <svg className="trend-chart" viewBox="0 0 600 150" preserveAspectRatio="none" aria-label="Recovered revenue trend">
          <line x1="0" y1="36" x2="600" y2="36" />
          <line x1="0" y1="72" x2="600" y2="72" />
          <line x1="0" y1="108" x2="600" y2="108" />
          {months.map((month, index) => {
            const x = 25 + index * 100;
            const height = (month.value / maxValue) * 110;
            const y = 130 - height;
            const isLatest = index === months.length - 1;

            return <rect key={month.label} x={x} y={y} width="50" height={height} rx="4" className={isLatest ? "latest" : ""} />;
          })}
          <polyline points={chartPoints} />
          {months.map((month, index) => {
            const x = 50 + index * 100;
            const y = 130 - (month.value / maxValue) * 110;
            return <circle key={month.label} cx={x} cy={y} r={index === months.length - 1 ? 4 : 3} />;
          })}
        </svg>
        <div className="trend-axis">
          {months.map((month) => (
            <span key={month.label}>{month.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
