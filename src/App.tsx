import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Coins,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  HardDrive,
  LayoutDashboard,
  LucideIcon,
  MapPin,
  Menu,
  Network,
  Plus,
  Search,
  Send,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  UploadCloud,
  UserRound,
  Users,
  Zap,
} from "lucide-react";
import {
  IssuePill,
  KpiCard,
  MetricPill,
  PanelTitle,
  ProfileBlock,
  ResultMetric,
  RiskBadge,
  SettingRow,
  StatusBadge,
  ToastView,
  ToggleRow,
} from "./components/ui";
import type { Toast } from "./components/ui";
import {
  averageTariffPerKwh,
  customers,
  feederName,
  fieldCases,
  reports,
  transformers,
  uploadResults,
  uploadTypes,
} from "./data";
import type { Customer, FieldCase, ReportCard, TransformerZone, UploadResult } from "./types";
import {
  changePercent,
  collectedEnergyMwh,
  estimatedValueNaira,
  expectedTechnicalLossMwh,
  formatKwh,
  formatMwh,
  formatNaira,
  formatNumber,
  getCustomer,
  getTransformer,
  isSuddenDrop,
  riskFromScore,
  sortBySuspiciousLoss,
  suspiciousLossMwh,
  suspiciousLossPercent,
  transformerRisk,
} from "./utils";

type PageId =
  | "Dashboard"
  | "Network View"
  | "Leakage Zones"
  | "Suspicious Customers"
  | "Field Cases"
  | "Data Upload"
  | "Reports"
  | "Settings";

type NavItem = {
  id: PageId;
  icon: LucideIcon;
};

const navItems: NavItem[] = [
  { id: "Dashboard", icon: LayoutDashboard },
  { id: "Network View", icon: Network },
  { id: "Leakage Zones", icon: MapPin },
  { id: "Suspicious Customers", icon: Users },
  { id: "Field Cases", icon: ClipboardList },
  { id: "Data Upload", icon: UploadCloud },
  { id: "Reports", icon: FileText },
  { id: "Settings", icon: Settings },
];

const pageDescriptions: Record<PageId, string> = {
  Dashboard: "See how much feeder energy entered the network, how much became customer bills, how much cash came in, and where field teams should recover lost revenue.",
  "Network View": "Pick a transformer zone to see the attached customers, their usage changes, and the accounts most likely driving local losses.",
  "Leakage Zones": "Rank transformer zones by the energy that cannot be explained by customer bills or normal technical loss.",
  "Suspicious Customers": "Review accounts with zero use, sudden drops, meter issues, or payment gaps that need revenue-protection follow-up.",
  "Field Cases": "Turn suspicious findings into inspections, assignments, evidence, and recovery outcomes.",
  "Data Upload": "Load monthly operational files and see the data quality checks that affect trust in the dashboard.",
  Reports: "Export operational reports that explain losses, actions, and recovered revenue.",
  Settings: "Tune the prototype thresholds used for loss estimates, risk levels, and customer flags.",
};

const caseLanes: Array<{ label: string; statuses: FieldCase["status"][] }> = [
  { label: "Intake", statuses: ["New", "Assigned"] },
  { label: "Scheduled", statuses: ["Inspection Scheduled", "Inspection Done"] },
  { label: "Confirmed", statuses: ["Confirmed Bypass", "Confirmed Meter Fault"] },
  { label: "Closed", statuses: ["Resolved", "Recovered", "Disputed", "False Positive"] },
];

function App() {
  const [activePage, setActivePage] = useState<PageId>("Dashboard");
  const [selectedTransformerId, setSelectedTransformerId] = useState(transformers[0].id);
  const [cases, setCases] = useState<FieldCase[]>(fieldCases);
  const [selectedCaseId, setSelectedCaseId] = useState(fieldCases[0].id);
  const [uploadState, setUploadState] = useState<Record<string, UploadResult>>({});
  const [toast, setToast] = useState<Toast>({
    title: "",
    detail: "",
    tone: "success",
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const zoneRows = useMemo(() => sortBySuspiciousLoss(transformers), []);
  const anomalousCustomers = useMemo(
    () => customers.filter((customer) => customer.isAnomaly).sort((a, b) => b.riskScore - a.riskScore),
    [],
  );

  const totals = useMemo(() => {
    const energyReceived = transformers.reduce((sum, transformer) => sum + transformer.energyReceivedMwh, 0);
    const billed = transformers.reduce((sum, transformer) => sum + transformer.customerBilledMwh, 0);
    const collected = transformers.reduce((sum, transformer) => sum + collectedEnergyMwh(transformer), 0);
    const suspicious = transformers.reduce((sum, transformer) => sum + suspiciousLossMwh(transformer), 0);
    const confirmedRecoveries = cases.reduce((sum, fieldCase) => sum + fieldCase.recoveredAmount, 0);
    const estimatedLeakageValue = zoneRows.reduce((sum, transformer) => sum + estimatedValueNaira(transformer), 0);

    return {
      energyReceived,
      billed,
      collected,
      suspicious,
      confirmedRecoveries,
      estimatedLeakageValue,
    };
  }, [cases, zoneRows]);

  const selectedTransformer = transformers.find((transformer) => transformer.id === selectedTransformerId) ?? transformers[0];
  const selectedTransformerCustomers = customers.filter((customer) => customer.transformerId === selectedTransformer.id);
  const selectedCase = cases.find((fieldCase) => fieldCase.id === selectedCaseId) ?? cases[0];
  const selectedCaseCustomer = getCustomer(selectedCase.customerId, customers);
  const selectedCaseTransformer = getTransformer(selectedCase.transformerId, transformers);

  function showToast(nextToast: Toast) {
    setToast(nextToast);
  }

  function handleNav(page: PageId) {
    setActivePage(page);
    setMobileNavOpen(false);
  }

  function createFieldCase(transformer: TransformerZone, customer?: Customer) {
    const candidate =
      customer ??
      customers
        .filter((item) => item.transformerId === transformer.id)
        .sort((a, b) => Number(b.isAnomaly) - Number(a.isAnomaly) || b.riskScore - a.riskScore)[0];

    const existingCase = cases.find((fieldCase) => fieldCase.customerId === candidate.id && fieldCase.status !== "Recovered");

    if (existingCase) {
      setSelectedCaseId(existingCase.id);
      setActivePage("Field Cases");
      showToast({
        title: "Existing case opened",
        detail: `${existingCase.id} already tracks ${candidate.name}.`,
        tone: "warning",
      });
      return;
    }

    const nextCase: FieldCase = {
      id: `FC-2025-${String(60 + cases.length).padStart(3, "0")}`,
      customerId: candidate.id,
      transformerId: transformer.id,
      issue: candidate.issueType,
      priority: transformerRisk(transformer),
      status: "New",
      assignedTo: "Unassigned",
      scheduledDate: "Not scheduled",
      flagReason: `${candidate.issueType} on ${transformer.id}, where suspicious loss is ${formatMwh(
        suspiciousLossMwh(transformer),
      )}.`,
      checklist: ["Confirm supply status", "Inspect meter seal", "Photograph meter and service cable"],
      resolution: "Not started",
      recoveredAmount: 0,
      evidenceCount: 0,
    };

    setCases((current) => [nextCase, ...current]);
    setSelectedCaseId(nextCase.id);
    setActivePage("Field Cases");
    showToast({
      title: "Field case created",
      detail: `${nextCase.id} opened for ${candidate.name}.`,
      tone: "success",
    });
  }

  function handleUpload(uploadType: string) {
    const result = uploadResults[uploadType];
    setUploadState((current) => ({
      ...current,
      [uploadType]: result,
    }));
    showToast({
      title: "Data upload successful",
      detail: `${uploadType} processed with ${result.rowsUploaded} rows uploaded.`,
      tone: "success",
    });
  }

  function handleReportAction(report: ReportCard, action?: string) {
    showToast({
      title: action ?? report.action,
      detail: `${report.title} is ready in this prototype.`,
      tone: "success",
    });
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "is-open" : ""}`} aria-label="Main navigation">
        <SidebarContent activePage={activePage} onNavigate={handleNav} />
      </aside>

      {mobileNavOpen ? (
        <button className="mobile-backdrop" type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />
      ) : null}

      <main className="workspace">
        <TopHeader
          activePage={activePage}
          onOpenNav={() => setMobileNavOpen(true)}
          onReport={() => handleReportAction({ title: "Current View", description: "", metric: "", action: "Export PDF" }, "Export Report")}
        />
        <PageHeader activePage={activePage} description={pageDescriptions[activePage]} />

        <section className="page-stage" aria-label={activePage}>
          {activePage === "Dashboard" ? (
            <DashboardPage
              cases={cases}
              anomalousCustomers={anomalousCustomers}
              totals={totals}
              topZones={zoneRows.slice(0, 5)}
              onCreateCase={createFieldCase}
              onNavigate={setActivePage}
            />
          ) : null}

          {activePage === "Network View" ? (
            <NetworkPage
              selectedTransformer={selectedTransformer}
              selectedCustomers={selectedTransformerCustomers}
              onSelectTransformer={setSelectedTransformerId}
              onCreateCase={createFieldCase}
            />
          ) : null}

          {activePage === "Leakage Zones" ? (
            <LeakageZonesPage zones={zoneRows} onCreateCase={createFieldCase} onSelectTransformer={setSelectedTransformerId} />
          ) : null}

          {activePage === "Suspicious Customers" ? (
            <SuspiciousCustomersPage
              customers={anomalousCustomers}
              onCreateCase={(customer) => {
                const transformer = getTransformer(customer.transformerId, transformers) ?? transformers[0];
                createFieldCase(transformer, customer);
              }}
            />
          ) : null}

          {activePage === "Field Cases" ? (
            <FieldCasesPage
              cases={cases}
              selectedCase={selectedCase}
              customer={selectedCaseCustomer}
              transformer={selectedCaseTransformer}
              onSelectCase={setSelectedCaseId}
            />
          ) : null}

          {activePage === "Data Upload" ? (
            <DataUploadPage uploadState={uploadState} onUpload={handleUpload} />
          ) : null}

          {activePage === "Reports" ? <ReportsPage onReportAction={handleReportAction} /> : null}

          {activePage === "Settings" ? <SettingsPage /> : null}
        </section>
      </main>

      <ToastView toast={toast} onDismiss={() => setToast({ title: "", detail: "", tone: "success" })} />
    </div>
  );
}

function SidebarContent({ activePage, onNavigate }: { activePage: PageId; onNavigate: (page: PageId) => void }) {
  return (
    <div className="sidebar-inner">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Zap size={28} />
        </div>
        <div>
          <p className="brand-name">
            GridLeak
          </p>
          <p className="brand-caption">Revenue Assurance</p>
        </div>
      </div>

      <div className="disco-card">
        <Building2 size={22} />
        <div>
          <strong>Lagos DisCo</strong>
          <span>Ajah operations desk</span>
        </div>
      </div>

      <div className="nav-label">Workspace</div>
      <nav className="nav-stack">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const badge = item.id === "Suspicious Customers" ? "20" : item.id === "Field Cases" ? "15" : "";

          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? "is-active" : ""}`}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={20} />
              <span>{item.id}</span>
              {badge ? <em className="nav-count">{badge}</em> : null}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-illustration" role="img" aria-label="Line drawing of a transformer and transmission tower">
        <div className="tower-line" />
        <div className="transformer-box">
          <Zap size={24} />
        </div>
      </div>

      <div className="user-card">
        <span className="avatar">AO</span>
        <div>
          <strong>Adaeze Okafor</strong>
          <span>Operations Lead</span>
        </div>
        <ChevronDown size={18} />
      </div>
    </div>
  );
}

function TopHeader({
  activePage,
  onOpenNav,
  onReport,
}: {
  activePage: PageId;
  onOpenNav: () => void;
  onReport: () => void;
}) {
  return (
    <header className="top-header">
      <button className="icon-button mobile-menu" type="button" aria-label="Open navigation" onClick={onOpenNav}>
        <Menu size={22} />
      </button>

      <div className="breadcrumb" aria-label="Breadcrumb">
        <span>Lagos DisCo</span>
        <span className="breadcrumb-sep">/</span>
        <strong>{activePage}</strong>
      </div>

      <div className="header-controls">
        <label className="search-box">
          <Search size={17} />
          <input type="search" placeholder="Search customer, meter, transformer" aria-label="Search customer, meter, transformer" />
        </label>

        <button className="icon-button" type="button" aria-label="Notifications">
          <Bell size={20} />
          <span className="notify-dot" />
        </button>

        <button className="primary-action" type="button" aria-label="Export report" onClick={onReport}>
          <Download size={18} />
          <span>Export Report</span>
        </button>
      </div>
    </header>
  );
}

function PageHeader({ activePage, description }: { activePage: PageId; description: string }) {
  return (
    <header className="page-head">
      <div>
        <h1 className="page-title">
          {activePage === "Dashboard" ? (
            <>
              Revenue assurance, <em>at a glance</em>
            </>
          ) : (
            activePage
          )}
        </h1>
        <p className="page-sub">
          {activePage === "Dashboard"
            ? "Follow one month of feeder energy from network input to billed customers to collected cash, then see where inspections can recover missing revenue."
            : description}
        </p>
      </div>

      <div className="filter-row">
        <button className="header-select" type="button">
          <Network size={16} />
          <span>{feederName}</span>
          <ChevronDown size={14} />
        </button>

        <button className="header-select compact" type="button">
          <Calendar size={16} />
          <span>May 2025</span>
          <ChevronDown size={14} />
        </button>

        <div className="health-pill" aria-label="Data health good">
          <span className="health-dot" />
          <span>Data health:</span>
          <strong>Good</strong>
        </div>
      </div>
    </header>
  );
}

function DashboardPage({
  totals,
  cases,
  topZones,
  anomalousCustomers,
  onCreateCase,
  onNavigate,
}: {
  totals: {
    energyReceived: number;
    billed: number;
    collected: number;
    suspicious: number;
    confirmedRecoveries: number;
    estimatedLeakageValue: number;
  };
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
          <MiniZoneTable zones={topZones} onCreateCase={onCreateCase} />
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

function LeakageFunnel({ received, billed, collected }: { received: number; billed: number; collected: number }) {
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

function MiniZoneTable({ zones, onCreateCase }: { zones: TransformerZone[]; onCreateCase: (zone: TransformerZone) => void }) {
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
          {zones.map((zone, index) => (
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
                <button className="small-action" type="button" onClick={() => onCreateCase(zone)}>
                  <Plus size={14} />
                  Case
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MiniCustomerTable({ customers, onNavigate }: { customers: Customer[]; onNavigate: () => void }) {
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

function CaseSummary({ cases }: { cases: FieldCase[] }) {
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

function RecoveryTrend() {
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

function NetworkPage({
  selectedTransformer,
  selectedCustomers,
  onSelectTransformer,
  onCreateCase,
}: {
  selectedTransformer: TransformerZone;
  selectedCustomers: Customer[];
  onSelectTransformer: (transformerId: string) => void;
  onCreateCase: (zone: TransformerZone, customer?: Customer) => void;
}) {
  return (
    <div className="network-layout page-enter">
      <section className="panel network-map-panel">
        <PanelTitle title="Ajah 11kV Feeder Network" info="Select a transformer zone to review the customers connected to it and the losses attached to that zone." />
        <div className="feeder-strip">
          <div className="feeder-source">
            <Zap size={24} />
            <strong>Ajah Injection</strong>
            <span>11kV Feeder</span>
          </div>
          <div className="feeder-line" />
        </div>
        <div className="transformer-grid">
          {transformers.map((transformer) => (
            <button
              key={transformer.id}
              className={`transformer-card ${selectedTransformer.id === transformer.id ? "is-selected" : ""}`}
              type="button"
              onClick={() => onSelectTransformer(transformer.id)}
            >
              <div className="transformer-head">
                <strong>{transformer.id}</strong>
                <RiskBadge level={transformerRisk(transformer)} />
              </div>
              <span className="muted">{transformer.location}</span>
              <div className="transformer-metrics">
                <span>
                  <b>{transformer.capacityKva} kVA</b>
                  Capacity
                </span>
                <span>
                  <b>{transformer.customers}</b>
                  Customers
                </span>
                <span>
                  <b>{formatMwh(transformer.energyReceivedMwh)}</b>
                  Received
                </span>
                <span>
                  <b>{formatMwh(transformer.customerBilledMwh)}</b>
                  Billed
                </span>
                <span className="metric-alert">
                  <b>{formatMwh(suspiciousLossMwh(transformer))}</b>
                  Suspicious loss
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="panel detail-panel">
        <PanelTitle title={`${selectedTransformer.id} Customers`} info="Customers connected to the selected transformer, with current usage, issue type, and risk level." />
        <div className="zone-profile">
          <div>
            <span>Location</span>
            <strong>{selectedTransformer.location}</strong>
          </div>
          <div>
            <span>Suspicious loss</span>
            <strong>{formatMwh(suspiciousLossMwh(selectedTransformer))}</strong>
          </div>
          <div>
            <span>Estimated value</span>
            <strong>{formatNaira(estimatedValueNaira(selectedTransformer))}</strong>
          </div>
        </div>
        <div className="table-scroll compact-detail">
          <table className="data-table compact-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Issue</th>
                <th>Current</th>
                <th>Risk</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {selectedCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <strong>{customer.name}</strong>
                    <span>{customer.meterNumber}</span>
                  </td>
                  <td>{customer.issueType}</td>
                  <td>{formatKwh(customer.currentMonthKwh)}</td>
                  <td>
                    <RiskBadge level={riskFromScore(customer.riskScore)} />
                  </td>
                  <td>
                    <button className="small-action" type="button" onClick={() => onCreateCase(selectedTransformer, customer)}>
                      <Plus size={14} />
                      Case
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function LeakageZonesPage({
  zones,
  onCreateCase,
  onSelectTransformer,
}: {
  zones: TransformerZone[];
  onCreateCase: (zone: TransformerZone) => void;
  onSelectTransformer: (transformerId: string) => void;
}) {
  return (
    <section className="panel full-panel page-enter">
      <div className="section-toolbar">
        <PanelTitle title="Leakage Zones" info="Suspicious loss is the energy left over after customer billed energy and normal technical loss are removed from received energy." />
        <button className="secondary-action" type="button">
          <Filter size={16} />
          Filter zones
        </button>
      </div>
      <div className="table-scroll">
        <table className="data-table leakage-table">
          <thead>
            <tr>
              <th>Transformer ID</th>
              <th>Location</th>
              <th>Feeder</th>
              <th>Customers</th>
              <th>Received</th>
              <th>Billed</th>
              <th>Normal Loss</th>
              <th>Suspicious Loss</th>
              <th>Loss %</th>
              <th>Value</th>
              <th>Risk</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {zones.map((zone) => (
              <tr key={zone.id}>
                <td>
                  <button className="text-link" type="button" onClick={() => onSelectTransformer(zone.id)}>
                    {zone.id}
                  </button>
                </td>
                <td>{zone.location}</td>
                <td>{zone.feeder}</td>
                <td>{zone.customers}</td>
                <td>{formatMwh(zone.energyReceivedMwh)}</td>
                <td>{formatMwh(zone.customerBilledMwh)}</td>
                <td>{formatMwh(expectedTechnicalLossMwh(zone.energyReceivedMwh), 1)}</td>
                <td className="negative">{formatMwh(suspiciousLossMwh(zone), 1)}</td>
                <td>{suspiciousLossPercent(zone).toFixed(1)}%</td>
                <td>{formatNaira(estimatedValueNaira(zone))}</td>
                <td>
                  <RiskBadge level={transformerRisk(zone)} />
                </td>
                <td>
                  <button className="row-action" type="button" onClick={() => onCreateCase(zone)}>
                    <Plus size={15} />
                    Create Field Case
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SuspiciousCustomersPage({
  customers,
  onCreateCase,
}: {
  customers: Customer[];
  onCreateCase: (customer: Customer) => void;
}) {
  return (
    <section className="panel full-panel page-enter">
      <div className="section-toolbar">
        <PanelTitle
          title="Suspicious Customers"
          info="These accounts show usage or payment patterns that can explain missing revenue, such as zero consumption, sudden drops, or unpaid bills."
        />
        <div className="toolbar-cluster">
          <button className="secondary-action" type="button">
            <SlidersHorizontal size={16} />
            Risk controls
          </button>
          <button className="secondary-action" type="button">
            <Download size={16} />
            Export list
          </button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="data-table suspicious-table">
          <thead>
            <tr>
              <th>Account ID</th>
              <th>Name</th>
              <th>Meter</th>
              <th>Address</th>
              <th>Transformer</th>
              <th>Tariff</th>
              <th>Current kWh</th>
              <th>Avg. kWh</th>
              <th>Change</th>
              <th>Billed</th>
              <th>Collected</th>
              <th>Issue</th>
              <th>Score</th>
              <th>Recommendation</th>
              <th>Case</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td>{customer.id}</td>
                <td>
                  <strong>{customer.name}</strong>
                </td>
                <td>{customer.meterNumber}</td>
                <td>{customer.address}</td>
                <td>{customer.transformerId}</td>
                <td>{customer.tariffClass}</td>
                <td>{formatKwh(customer.currentMonthKwh)}</td>
                <td>{formatKwh(customer.previousThreeMonthAverageKwh)}</td>
                <td className={isSuddenDrop(customer) ? "negative" : ""}>{changePercent(customer).toFixed(0)}%</td>
                <td>{formatNaira(customer.amountBilled)}</td>
                <td>{formatNaira(customer.amountCollected)}</td>
                <td>
                  <IssuePill issue={customer.issueType} />
                </td>
                <td>
                  <MetricPill value={customer.riskScore} />
                </td>
                <td>{customer.recommendedAction}</td>
                <td>
                  <button className="small-action" type="button" onClick={() => onCreateCase(customer)}>
                    <Plus size={14} />
                    Case
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FieldCasesPage({
  cases,
  selectedCase,
  customer,
  transformer,
  onSelectCase,
}: {
  cases: FieldCase[];
  selectedCase: FieldCase;
  customer?: Customer;
  transformer?: TransformerZone;
  onSelectCase: (caseId: string) => void;
}) {
  const currentWidth = customer ? Math.min(100, (customer.currentMonthKwh / customer.previousThreeMonthAverageKwh) * 100) : 0;
  const recoveredTotal = cases.reduce((sum, fieldCase) => sum + fieldCase.recoveredAmount, 0);

  return (
    <div className="cases-layout page-enter">
      <section className="panel kanban-panel">
        <div className="section-toolbar">
          <PanelTitle title="Field Cases Board" info="Move each finding through assignment, inspection, confirmation, and recovery so revenue work is trackable." />
          <div className="case-stat-pill">
            <Coins size={16} />
            {formatNaira(recoveredTotal)} recovered
          </div>
        </div>
        <div className="case-board" aria-label="Field case workflow board">
          {caseLanes.map((lane) => {
            const columnCases = cases.filter((fieldCase) => lane.statuses.includes(fieldCase.status));
            return (
              <div key={lane.label} className="case-column">
                <div className="case-column-head">
                  <span>{lane.label}</span>
                  <strong>{columnCases.length}</strong>
                </div>
                {columnCases.map((fieldCase) => (
                  <button
                    key={fieldCase.id}
                    className={`case-card ${selectedCase.id === fieldCase.id ? "is-selected" : ""}`}
                    type="button"
                    onClick={() => onSelectCase(fieldCase.id)}
                  >
                    <span>{fieldCase.id}</span>
                    <strong>{getCustomer(fieldCase.customerId, customers)?.name ?? "Unknown customer"}</strong>
                    <em>{fieldCase.issue}</em>
                    <div className="case-card-meta">
                      <span>{fieldCase.status}</span>
                      <b>{fieldCase.assignedTo}</b>
                    </div>
                    <RiskBadge level={fieldCase.priority} />
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel case-detail-panel">
        <PanelTitle title={selectedCase.id} info="Case detail shows the customer, meter, reason for the flag, inspection checklist, evidence, and recovery status." />

        {customer && transformer ? (
          <div className="case-detail-stack">
            <div className="profile-grid">
              <ProfileBlock icon={UserRound} label="Customer profile" title={customer.name} lines={[customer.id, customer.address, customer.tariffClass]} />
              <ProfileBlock icon={HardDrive} label="Meter profile" title={customer.meterNumber} lines={[transformer.id, transformer.location, `${transformer.capacityKva} kVA`]} />
            </div>

            <div className="consumption-card">
              <div>
                <span>Consumption history</span>
                <strong>{changePercent(customer).toFixed(0)}% change</strong>
              </div>
              <div className="bar-row">
                <span>3-month avg.</span>
                <div className="bar-track">
                  <i style={{ width: "100%" }} />
                </div>
                <b>{formatKwh(customer.previousThreeMonthAverageKwh)}</b>
              </div>
              <div className="bar-row">
                <span>Current month</span>
                <div className="bar-track current">
                  <i style={{ width: `${currentWidth}%` }} />
                </div>
                <b>{formatKwh(customer.currentMonthKwh)}</b>
              </div>
            </div>

            <div className="flag-box">
              <ShieldAlert size={20} />
              <div>
                <span>Why this was flagged</span>
                <p>{selectedCase.flagReason}</p>
              </div>
            </div>

            <div className="case-assignment-card">
              <div>
                <span>Assigned to</span>
                <strong>{selectedCase.assignedTo}</strong>
              </div>
              <div>
                <span>Scheduled</span>
                <strong>{selectedCase.scheduledDate}</strong>
              </div>
              <div>
                <span>Status</span>
                <StatusBadge status={selectedCase.status} />
              </div>
            </div>

            <div className="checklist-grid">
              <div>
                <h3>Inspection checklist</h3>
                {selectedCase.checklist.map((item) => (
                  <label key={item} className="check-row">
                    <input type="checkbox" defaultChecked={selectedCase.status !== "New"} />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
              <div className="evidence-drop">
                <UploadCloud size={24} />
                <strong>Evidence upload placeholder</strong>
                <span>{selectedCase.evidenceCount} files attached</span>
                <button className="secondary-action" type="button">
                  Add evidence
                </button>
              </div>
            </div>

            <div className="resolution-card">
              <div className="resolution-note">
                <span>Resolution note</span>
                <strong>{selectedCase.resolution}</strong>
              </div>
              <div className="resolution-amount">
                <span>Recovered amount</span>
                <strong>{formatNaira(selectedCase.recoveredAmount)}</strong>
              </div>
            </div>
          </div>
        ) : (
          <p className="muted">Select a case to view details.</p>
        )}
      </section>
    </div>
  );
}

function DataUploadPage({
  uploadState,
  onUpload,
}: {
  uploadState: Record<string, UploadResult>;
  onUpload: (uploadType: string) => void;
}) {
  return (
    <section className="upload-page page-enter">
      <div className="upload-intro">
        <PanelTitle title="Data Upload" info="Each upload runs simple data quality checks before the dashboard trusts the month." />
        <div className="data-quality-strip">
          <span>Required for monthly run</span>
          <strong>Customer, meter, consumption, billing, feeder, transformer</strong>
        </div>
      </div>

      <div className="upload-grid">
        {uploadTypes.map((type) => {
          const result = uploadState[type];

          return (
            <article key={type} className={`upload-card ${result ? "has-result" : ""}`}>
              <div className="upload-card-head">
                <Database size={20} />
                <h2>{type}</h2>
              </div>
              <p>{uploadDescription(type)}</p>
              <button className="row-action" type="button" onClick={() => onUpload(type)}>
                <UploadCloud size={16} />
                Upload CSV
              </button>

              {result ? (
                <div className="upload-result">
                  <ResultMetric label="Rows uploaded" value={result.rowsUploaded} />
                  <ResultMetric label="Rows with errors" value={result.rowsWithErrors} />
                  <ResultMetric label="Duplicate accounts" value={result.duplicateAccounts} />
                  <ResultMetric label="Missing meter numbers" value={result.missingMeterNumbers} />
                  <ResultMetric label="Missing transformer mappings" value={result.missingTransformerMappings} />
                </div>
              ) : (
                <div className="upload-empty">No file uploaded for this month.</div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ReportsPage({ onReportAction }: { onReportAction: (report: ReportCard, action?: string) => void }) {
  return (
    <section className="reports-page page-enter">
      <div className="reports-hero">
        <div>
          <h2>Reports that explain the money story</h2>
          <p>Keep leadership focused on where losses sit, what field teams are doing, and how much revenue has come back.</p>
        </div>
        <div className="report-actions">
          <button className="primary-action" type="button" onClick={() => onReportAction(reports[0], "Export PDF")}>
            <Download size={17} />
            Export PDF
          </button>
          <button className="secondary-action" type="button" onClick={() => onReportAction(reports[0], "Export Excel")}>
            <FileSpreadsheet size={17} />
            Export Excel
          </button>
          <button className="secondary-action" type="button" onClick={() => onReportAction(reports[0], "Generate Board Summary")}>
            <Send size={17} />
            Generate Board Summary
          </button>
        </div>
      </div>

      <div className="report-grid">
        {reports.map((report) => (
          <article key={report.title} className="report-card">
            <div className="report-icon">
              <FileText size={20} />
            </div>
            <h2>{report.title}</h2>
            <p>{report.description}</p>
            <div>
              <strong>{report.metric}</strong>
              <button className="small-action" type="button" onClick={() => onReportAction(report)}>
                {report.action}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function SettingsPage() {
  return (
    <section className="settings-page page-enter">
      <div className="panel settings-panel">
        <PanelTitle title="Assumptions and Thresholds" info="These values affect prototype calculations only. No backend is connected." />
        <div className="settings-grid">
          <SettingRow label="Average tariff" value={`₦${averageTariffPerKwh}/kWh`} detail="Used to estimate revenue value from suspicious MWh." />
          <SettingRow label="Expected technical loss" value="7%" detail="Normal network loss removed before suspicious loss is calculated." />
          <SettingRow label="Sudden drop rule" value="60% lower" detail="Flags a customer when current kWh is at least 60% below the 3-month average." />
          <SettingRow label="Critical zone threshold" value="45% loss" detail="Transformer zones above this are shown as critical risk." />
        </div>
      </div>

      <div className="panel settings-panel">
        <PanelTitle title="Operational Preferences" info="Simple controls to show how a full product could be tuned." />
        <div className="toggle-list">
          <ToggleRow label="Require evidence before resolution" defaultChecked />
          <ToggleRow label="Show Nigerian naira values beside energy values" defaultChecked />
          <ToggleRow label="Prioritize high-loss transformer sweeps" defaultChecked />
          <ToggleRow label="Send daily digest to Revenue Protection" />
        </div>
      </div>
    </section>
  );
}

function uploadDescription(type: string) {
  const descriptions: Record<string, string> = {
    "Customer List": "Account names, addresses, tariff classes, and transformer mappings.",
    "Meter List": "Meter numbers, meter type, communication state, and install metadata.",
    "Monthly Consumption": "Current and prior kWh values used to detect sudden drops.",
    "Billing and Collection Data": "Bills, receipts, arrears, reversals, and collection gaps.",
    "Feeder Energy Data": "Energy injected into Ajah feeder from the source meter.",
    "Transformer Energy Data": "Transformer-level received energy for zone leakage checks.",
    "Disconnection List": "Inactive and disconnected accounts that should not be drawing load.",
    "Tamper Events": "Meter cover open, magnetic interference, reverse energy, and bypass alerts.",
  };

  return descriptions[type] ?? "Monthly data upload.";
}

export default App;
