import { useEffect, useMemo, useState } from "react";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { emptyToast, pageDescriptions } from "./app/constants";
import { getActiveCaseForCustomer, getNextCaseStatus, matchesQuery, selectCaseCandidate } from "./app/helpers";
import type { PageId, SearchResult } from "./app/types";
import { PageHeader, SidebarContent, TopHeader } from "./components/layout";
import { DashboardPage } from "./components/pages/dashboard";
import { DataUploadPage } from "./components/pages/data-upload";
import { FieldCasesPage } from "./components/pages/field-cases";
import { LeakageZonesPage } from "./components/pages/leakage-zones";
import { NetworkPage } from "./components/pages/network";
import { ReportsPage } from "./components/pages/reports";
import { SettingsPage } from "./components/pages/settings";
import { SuspiciousCustomersPage } from "./components/pages/suspicious-customers";
import { ToastView } from "./components/ui";
import type { Toast } from "./components/ui";
import { customers, feederName, fieldCases, transformers, uploadResults } from "./data";
import type { Customer, FieldCase, ReportCard, TransformerZone, UploadResult } from "./types";
import {
  collectedEnergyMwh,
  estimatedValueNaira,
  formatMwh,
  formatNaira,
  getCustomer,
  getTransformer,
  sortBySuspiciousLoss,
  suspiciousLossMwh,
  transformerRisk,
} from "./utils";

function App() {
  const theme = useTheme();
  const isPhoneView = useMediaQuery(theme.breakpoints.down("sm"));
  const isTabletView = useMediaQuery(theme.breakpoints.between("sm", "lg"));
  const viewportClass = isPhoneView ? "is-phone-view" : isTabletView ? "is-tablet-view" : "is-desktop-view";

  const [activePage, setActivePage] = useState<PageId>("Dashboard");
  const [selectedTransformerId, setSelectedTransformerId] = useState(transformers[0].id);
  const [cases, setCases] = useState<FieldCase[]>(fieldCases);
  const [selectedCaseId, setSelectedCaseId] = useState(fieldCases[0].id);
  const [caseDrawerOpen, setCaseDrawerOpen] = useState(false);
  const [uploadState, setUploadState] = useState<Record<string, UploadResult>>({});
  const [toast, setToast] = useState<Toast>(emptyToast);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const zoneRows = useMemo(() => sortBySuspiciousLoss(transformers), []);
  const anomalousCustomers = useMemo(
    () => customers.filter((customer) => customer.isAnomaly).sort((a, b) => b.riskScore - a.riskScore),
    [],
  );
  const searchResults = useMemo<SearchResult[]>(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return [];

    const customerResults = customers
      .filter((customer) =>
        [
          customer.name,
          customer.id,
          customer.meterNumber,
          customer.address,
          customer.transformerId,
          customer.issueType,
        ].some((value) => matchesQuery(value, query)),
      )
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 4)
      .map<SearchResult>((customer) => ({
        id: customer.id,
        type: "customer",
        title: customer.name,
        detail: `${customer.meterNumber} • ${customer.transformerId} • ${customer.issueType}`,
        page: "Suspicious Customers",
      }));

    const zoneResults = zoneRows
      .filter((zone) => [zone.id, zone.location, zone.feeder].some((value) => matchesQuery(value, query)))
      .slice(0, 3)
      .map<SearchResult>((zone) => ({
        id: zone.id,
        type: "zone",
        title: `${zone.id} • ${zone.location}`,
        detail: `${formatNaira(estimatedValueNaira(zone))} estimated leakage`,
        page: "Network View",
      }));

    return [...customerResults, ...zoneResults].slice(0, 6);
  }, [searchQuery, zoneRows]);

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

  function clearToast() {
    setToast(emptyToast);
  }

  function handleNav(page: PageId) {
    clearToast();
    setSearchQuery("");
    setCaseDrawerOpen(false);
    setActivePage(page);
    setMobileNavOpen(false);
  }

  function handleSearchSubmit() {
    const query = searchQuery.trim();

    if (!query) {
      showToast({
        title: "Search customer, meter, or transformer",
        detail: "Type a name, account ID, meter number, location, or transformer code.",
        tone: "warning",
      });
      return;
    }

    if (!searchResults.length) {
      showToast({
        title: "No matching record",
        detail: `"${query}" did not match a customer, meter, or transformer in this demo month.`,
        tone: "warning",
      });
      return;
    }

    handleSearchResultSelect(searchResults[0]);
  }

  function handleSearchResultSelect(result: SearchResult) {
    clearToast();

    if (result.type === "zone") {
      setSelectedTransformerId(result.id);
    }

    setActivePage(result.page);
    setMobileNavOpen(false);
  }

  function handleContextControl(kind: "feeder" | "month" | "notifications") {
    const messages: Record<typeof kind, Toast> = {
      feeder: {
        title: "Demo feeder locked",
        detail: `${feederName} is the active feeder for this prototype run.`,
        tone: "warning",
      },
      month: {
        title: "Demo month locked",
        detail: "May 2025 is the loaded operating month for this walkthrough.",
        tone: "warning",
      },
      notifications: {
        title: "No new alerts",
        detail: "Critical leakage and case alerts are already visible in the dashboard.",
        tone: "success",
      },
    };

    showToast(messages[kind]);
  }

  useEffect(() => {
    if (!toast.title) return;

    const dismissTimer = window.setTimeout(() => {
      setToast(emptyToast);
    }, 4200);

    return () => window.clearTimeout(dismissTimer);
  }, [toast]);

  function createFieldCase(transformer: TransformerZone, customer?: Customer) {
    const candidate = selectCaseCandidate(transformer, customer);

    const existingCase = getActiveCaseForCustomer(cases, candidate.id);

    if (existingCase) {
      setSelectedCaseId(existingCase.id);
      setCaseDrawerOpen(true);
      setActivePage("Field Cases");
      showToast({
        title: "Existing field case opened",
        detail: `${existingCase.id} is already tracking ${candidate.name}.`,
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
    setCaseDrawerOpen(true);
    setActivePage("Field Cases");
    showToast({
      title: "Field case created",
      detail: `${nextCase.id} opened for ${candidate.name}.`,
      tone: "success",
    });
  }

  function handleOpenCase(caseId: string) {
    setSelectedCaseId(caseId);
    setCaseDrawerOpen(true);
  }

  function handleAddEvidence(caseId: string) {
    setCases((current) =>
      current.map((fieldCase) =>
        fieldCase.id === caseId ? { ...fieldCase, evidenceCount: fieldCase.evidenceCount + 1 } : fieldCase,
      ),
    );
    showToast({
      title: "Evidence attached",
      detail: `Demo evidence added to ${caseId}.`,
      tone: "success",
    });
  }

  function handleAdvanceCase(caseId: string) {
    const currentCase = cases.find((fieldCase) => fieldCase.id === caseId);
    const nextStatus = currentCase ? getNextCaseStatus(currentCase.status) : null;

    if (!currentCase || !nextStatus) return;

    setCases((current) =>
      current.map((fieldCase) => {
        if (fieldCase.id !== caseId) return fieldCase;

        return {
          ...fieldCase,
          status: nextStatus,
          assignedTo: fieldCase.assignedTo === "Unassigned" ? "Team Alpha" : fieldCase.assignedTo,
          scheduledDate: fieldCase.scheduledDate === "Not scheduled" ? "Next available visit" : fieldCase.scheduledDate,
        };
      }),
    );

    setSelectedCaseId(caseId);
    showToast({
      title: "Case stage updated",
      detail: `${currentCase.id} moved to ${nextStatus}.`,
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
    <div className={`app-shell ${viewportClass}`}>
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
          onNotify={() => handleContextControl("notifications")}
          onReport={() => handleReportAction({ title: "Current View", description: "", metric: "", action: "Export PDF" }, "Export Report")}
          searchQuery={searchQuery}
          searchResults={searchResults}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          onSearchResultSelect={handleSearchResultSelect}
        />
        <PageHeader
          activePage={activePage}
          description={pageDescriptions[activePage]}
          onFeederClick={() => handleContextControl("feeder")}
          onMonthClick={() => handleContextControl("month")}
        />

        <section className="page-stage" aria-label={activePage}>
          {activePage === "Dashboard" ? (
            <DashboardPage
              cases={cases}
              anomalousCustomers={anomalousCustomers}
              totals={totals}
              topZones={zoneRows.slice(0, 5)}
              onCreateCase={createFieldCase}
              onNavigate={handleNav}
            />
          ) : null}

          {activePage === "Network View" ? (
            <NetworkPage
              selectedTransformer={selectedTransformer}
              selectedCustomers={selectedTransformerCustomers}
              cases={cases}
              onSelectTransformer={setSelectedTransformerId}
              onCreateCase={createFieldCase}
              onExportZone={(zone) =>
                handleReportAction(
                  {
                    title: `${zone.id} customer extract`,
                    description: "",
                    metric: "",
                    action: "Export",
                  },
                  "Export",
                )
              }
            />
          ) : null}

          {activePage === "Leakage Zones" ? (
            <LeakageZonesPage
              zones={zoneRows}
              searchQuery={searchQuery}
              cases={cases}
              onCreateCase={createFieldCase}
              onReviewZone={(transformerId) => {
                setSelectedTransformerId(transformerId);
                handleNav("Network View");
              }}
            />
          ) : null}

          {activePage === "Suspicious Customers" ? (
            <SuspiciousCustomersPage
              customers={anomalousCustomers}
              searchQuery={searchQuery}
              cases={cases}
              onExport={() =>
                showToast({
                  title: "Export list ready",
                  detail: "Suspicious Customers export is ready in this prototype.",
                  tone: "success",
                })
              }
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
              isDetailOpen={caseDrawerOpen}
              onSelectCase={handleOpenCase}
              onCloseCase={() => setCaseDrawerOpen(false)}
              onAddEvidence={handleAddEvidence}
              onAdvanceCase={handleAdvanceCase}
            />
          ) : null}

          {activePage === "Data Upload" ? (
            <DataUploadPage uploadState={uploadState} onUpload={handleUpload} />
          ) : null}

          {activePage === "Reports" ? <ReportsPage onReportAction={handleReportAction} /> : null}

          {activePage === "Settings" ? <SettingsPage /> : null}
        </section>
      </main>

      <ToastView toast={toast} onDismiss={clearToast} />
    </div>
  );
}

export default App;
