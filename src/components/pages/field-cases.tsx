import { useRef, useState } from "react";
import { ArrowRight, Coins, HardDrive, ShieldAlert, UploadCloud, UserRound, X } from "lucide-react";
import { caseLanes } from "../../app/constants";
import { activeQueries, fieldsMatchQueries, getCaseMoveCopy, getNextCaseStatus } from "../../app/helpers";
import type { CaseRiskFilter } from "../../app/types";
import { customers } from "../../data";
import type { Customer, FieldCase, TransformerZone } from "../../types";
import { changePercent, formatKwh, formatNaira, getCustomer } from "../../utils";
import { TableSearchControl } from "../controls";
import { ProfileBlock, StatusBadge } from "../ui";
import { useDialogFocusTrap } from "../../hooks/useDialogFocusTrap";

function laneKey(label: string) {
  return label.toLowerCase();
}

function statusClass(status: FieldCase["status"]) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function statusLabel(status: FieldCase["status"]) {
  const labels: Partial<Record<FieldCase["status"], string>> = {
    "Inspection Scheduled": "Scheduled",
    "Inspection Done": "Inspected",
    "Confirmed Bypass": "Confirmed bypass",
    "Confirmed Meter Fault": "Confirmed fault",
    "False Positive": "False positive",
  };

  return labels[status] ?? status;
}

function ownerClass(owner: string) {
  if (owner === "Unassigned") return "unassigned";
  if (owner === "Team Bravo") return "team-bravo";
  if (owner === "Team Delta") return "team-delta";
  if (owner === "Meter Lab") return "meter-lab";
  return "";
}

function ownerInitials(owner: string) {
  if (owner === "Unassigned") return "?";

  return owner
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function caseReason(fieldCase: FieldCase, customer?: Customer) {
  if (!customer) return fieldCase.issue;
  if (fieldCase.issue === "Sudden Consumption Drop") return `${fieldCase.issue} · ${Math.abs(changePercent(customer)).toFixed(0)}%`;
  if (fieldCase.issue === "Zero Consumption") return `${fieldCase.issue} · ${formatKwh(customer.currentMonthKwh)} current`;
  if (fieldCase.issue === "High Collection Gap") return `${fieldCase.issue} · ${formatNaira(Math.max(0, customer.amountBilled - customer.amountCollected))}`;
  return `${fieldCase.issue} · ${fieldCase.transformerId}`;
}

export function FieldCasesPage({
  cases,
  selectedCase,
  customer,
  transformer,
  isDetailOpen,
  onSelectCase,
  onCloseCase,
  onAddEvidence,
  onAdvanceCase,
}: {
  cases: FieldCase[];
  selectedCase: FieldCase;
  customer?: Customer;
  transformer?: TransformerZone;
  isDetailOpen: boolean;
  onSelectCase: (caseId: string) => void;
  onCloseCase: () => void;
  onAddEvidence: (caseId: string) => void;
  onAdvanceCase: (caseId: string) => void;
}) {
  const [caseQuery, setCaseQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<CaseRiskFilter>("All");
  const currentWidth = customer ? Math.min(100, (customer.currentMonthKwh / customer.previousThreeMonthAverageKwh) * 100) : 0;
  const recoveredTotal = cases.reduce((sum, fieldCase) => sum + fieldCase.recoveredAmount, 0);
  const caseQueries = activeQueries(caseQuery);
  const visibleCases = cases.filter((fieldCase) => {
    const caseCustomer = getCustomer(fieldCase.customerId, customers);
    const riskMatches = riskFilter === "All" || fieldCase.priority === riskFilter;
    const searchMatches = fieldsMatchQueries(
      [
        fieldCase.id,
        fieldCase.status,
        fieldCase.priority,
        fieldCase.assignedTo,
        fieldCase.transformerId,
        fieldCase.issue,
        caseCustomer?.name ?? "",
        caseCustomer?.meterNumber ?? "",
      ],
      caseQueries,
    );

    return riskMatches && searchMatches;
  });
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const handleDrawerKeyDown = useDialogFocusTrap({
    containerRef: drawerRef,
    initialFocusRef: closeButtonRef,
    isOpen: isDetailOpen,
    onClose: onCloseCase,
  });

  return (
    <div className="cases-layout">
      <section className="kanban-panel field-cases-board-panel">
        <div className="case-board-toolbar">
          <TableSearchControl
            label="Search field cases"
            value={caseQuery}
            onChange={setCaseQuery}
            placeholder="Search case, customer, owner, status"
          />
          <label className="table-sort-control">
            <ShieldAlert size={15} />
            <span>Risk</span>
            <select value={riskFilter} aria-label="Filter cases by risk" onChange={(event) => setRiskFilter(event.target.value as CaseRiskFilter)}>
              <option value="All">All risks</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
          <div className="case-summary-stats" aria-label="Field case summary">
            <span>
              <strong>{visibleCases.length}</strong> shown
            </span>
            <span className="recovered">
              <Coins size={14} />
              {formatNaira(recoveredTotal)} recovered
            </span>
          </div>
        </div>
        <div className="case-board" aria-label="Field case workflow board">
          {caseLanes.map((lane) => {
            const columnCases = visibleCases.filter((fieldCase) => lane.statuses.includes(fieldCase.status));
            return (
              <div key={lane.label} className="case-column" data-lane={laneKey(lane.label)}>
                <div className="case-column-head">
                  <div className="case-column-title">
                    <span className="case-column-marker" aria-hidden="true" />
                    <div>
                      <span>{lane.label}</span>
                      <em>{lane.description}</em>
                    </div>
                  </div>
                  <strong>{columnCases.length}</strong>
                </div>
                {columnCases.length ? (
                  <div className="case-column-list">
                    {columnCases.map((fieldCase) => {
                      const caseCustomer = getCustomer(fieldCase.customerId, customers);
                      const nextStatus = getNextCaseStatus(fieldCase.status);

                      return (
                        <article
                          key={fieldCase.id}
                          className={`case-card ${isDetailOpen && selectedCase.id === fieldCase.id ? "is-selected" : ""}`}
                          data-risk={fieldCase.priority.toLowerCase()}
                        >
                          <button
                            className="case-card-main"
                            type="button"
                            aria-pressed={isDetailOpen && selectedCase.id === fieldCase.id}
                            onClick={() => onSelectCase(fieldCase.id)}
                          >
                            <div className="case-card-top">
                              <span className="case-id">{fieldCase.id}</span>
                              <span className="case-risk">{fieldCase.priority}</span>
                            </div>
                            <div className="case-card-body">
                              <strong>{caseCustomer?.name ?? "Unknown customer"}</strong>
                              <em>{caseReason(fieldCase, caseCustomer)}</em>
                            </div>
                          </button>
                          <div className="case-card-footer">
                            <div className="case-card-owner">
                              <span className={`case-owner-avatar ${ownerClass(fieldCase.assignedTo)}`} aria-hidden="true">
                                {ownerInitials(fieldCase.assignedTo)}
                              </span>
                              <span className={`case-owner-name ${fieldCase.assignedTo === "Unassigned" ? "unassigned" : ""}`}>
                                {fieldCase.assignedTo}
                              </span>
                            </div>
                            <span className={`case-state ${statusClass(fieldCase.status)}`}>{statusLabel(fieldCase.status)}</span>
                          </div>
                          {nextStatus ? (
                            <button className="case-move-action" type="button" onClick={() => onAdvanceCase(fieldCase.id)}>
                              {getCaseMoveCopy(fieldCase.status)}
                              <ArrowRight size={13} />
                            </button>
                          ) : (
                            <button className="case-move-action case-view-action" type="button" onClick={() => onSelectCase(fieldCase.id)}>
                              View case
                              <ArrowRight size={13} />
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="case-column-empty">No matching cases</div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {isDetailOpen ? (
        <div className="case-drawer-layer" role="presentation" onMouseDown={onCloseCase}>
          <aside
            ref={drawerRef}
            className="case-detail-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-detail-title"
            aria-describedby="case-detail-description"
            onKeyDown={handleDrawerKeyDown}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="case-drawer-header">
              <div>
                <span>Case details</span>
                <h2 id="case-detail-title">{selectedCase.id}</h2>
                <p id="case-detail-description">
                  Customer, meter, flag reason, checklist, evidence, and recovery status.
                </p>
              </div>
              <button ref={closeButtonRef} className="icon-button" type="button" aria-label="Close case details" onClick={onCloseCase}>
                <X size={20} />
              </button>
            </div>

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
                    <button className="secondary-action" type="button" onClick={() => onAddEvidence(selectedCase.id)}>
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
          </aside>
        </div>
      ) : null}
    </div>
  );
}
