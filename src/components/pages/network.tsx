import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ArrowRight, Download, Filter, Search, X } from "lucide-react";
import { activeQueries, fieldsMatchQueries, getActiveCaseForCustomer, sortZones } from "../../app/helpers";
import { transformers } from "../../data";
import { useDialogFocusTrap } from "../../hooks/useDialogFocusTrap";
import type { Customer, FieldCase, RiskLevel, TransformerZone } from "../../types";
import {
  changePercent,
  estimatedValueNaira,
  formatKwh,
  formatMwh,
  formatNaira,
  riskFromScore,
  suspiciousLossMwh,
  suspiciousLossPercent,
  transformerRisk,
} from "../../utils";
import { FieldCaseActionButton, TableSearchControl } from "../controls";
import { RiskBadge, TableShellHeader } from "../ui";

type RiskFilter = "All" | RiskLevel;

const riskFilters: RiskFilter[] = ["All", "Critical", "High", "Medium", "Low"];

function riskKey(level: RiskLevel) {
  return level.toLowerCase();
}

function feederServiceArea(feeder: string) {
  const feederNumber = feeder.match(/(\d+)$/)?.[1];
  return feederNumber ? `Service area F-A${feederNumber}` : feeder;
}

function customerIssueSummary(customer: Customer) {
  if (customer.issueType === "Sudden Consumption Drop") {
    return `${customer.issueType} · ${Math.abs(changePercent(customer)).toFixed(0)}% below baseline`;
  }

  if (customer.issueType === "Zero Consumption" || customer.issueType === "Meter Not Reporting") {
    return `${customer.issueType} · ${formatKwh(customer.currentMonthKwh)} current`;
  }

  if (customer.issueType === "High Collection Gap") {
    return `${customer.issueType} · ${formatNaira(Math.max(0, customer.amountBilled - customer.amountCollected))} gap`;
  }

  return customer.issueType;
}

export function NetworkPage({
  selectedTransformer,
  selectedCustomers,
  cases,
  onSelectTransformer,
  onCreateCase,
  onExportZone,
}: {
  selectedTransformer: TransformerZone;
  selectedCustomers: Customer[];
  cases: FieldCase[];
  onSelectTransformer: (transformerId: string) => void;
  onCreateCase: (zone: TransformerZone, customer?: Customer) => void;
  onExportZone: (zone: TransformerZone) => void;
}) {
  const [zoneQuery, setZoneQuery] = useState("");
  const [zoneRiskFilter, setZoneRiskFilter] = useState<RiskFilter>("All");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerRiskFilter, setCustomerRiskFilter] = useState<RiskFilter>("All");
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const zoneQueries = activeQueries(zoneQuery);
  const visibleTransformers = sortZones(
    transformers.filter((transformer) => {
      const risk = transformerRisk(transformer);
      const riskMatches = zoneRiskFilter === "All" || risk === zoneRiskFilter;
      const searchMatches = fieldsMatchQueries(
        [transformer.id, transformer.location, transformer.feeder, transformer.capacityKva, transformer.customers, risk],
        zoneQueries,
      );

      return riskMatches && searchMatches;
    }),
    "loss-desc",
  );
  const suspiciousLossTotal = visibleTransformers.reduce((sum, transformer) => sum + suspiciousLossMwh(transformer), 0);
  const selectedLoss = suspiciousLossMwh(selectedTransformer);
  const selectedLossPercent = suspiciousLossPercent(selectedTransformer);
  const customerQueries = activeQueries(customerQuery);
  const customerRiskCounts = riskFilters.reduce(
    (counts, risk) => {
      if (risk === "All") {
        counts.All = selectedCustomers.length;
      } else {
        counts[risk] = selectedCustomers.filter((customer) => riskFromScore(customer.riskScore) === risk).length;
      }
      return counts;
    },
    { All: 0, Critical: 0, High: 0, Medium: 0, Low: 0 } as Record<RiskFilter, number>,
  );
  const visibleCustomers = selectedCustomers.filter((customer) => {
    const risk = riskFromScore(customer.riskScore);
    const riskMatches = customerRiskFilter === "All" || risk === customerRiskFilter;
    const searchMatches = fieldsMatchQueries(
      [customer.name, customer.id, customer.meterNumber, customer.issueType, customer.address, customer.recommendedAction, risk],
      customerQueries,
    );

    return riskMatches && searchMatches;
  });

  const handleDrawerKeyDown = useDialogFocusTrap({
    containerRef: drawerRef,
    initialFocusRef: closeButtonRef,
    isOpen: isDrawerOpen,
    onClose: () => setIsDrawerOpen(false),
  });

  function openTransformerDrawer(transformer: TransformerZone) {
    onSelectTransformer(transformer.id);
    setCustomerQuery("");
    setCustomerRiskFilter("All");
    setIsDrawerOpen(true);
  }

  function handleRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, transformer: TransformerZone) {
    if (event.key !== "Enter" && event.key !== " ") return;

    event.preventDefault();
    openTransformerDrawer(transformer);
  }

  return (
    <div className="network-layout network-view-refresh">
      <section className="panel issue-page table-page network-zone-panel">
        <TableShellHeader
          meta={
            <>
              <span>
                <strong>{visibleTransformers.length}</strong> zones
              </span>
              <span className="loss-pill">{formatMwh(suspiciousLossTotal, 1)} suspicious loss</span>
            </>
          }
        >
          <TableSearchControl
            label="Search transformer zones"
            value={zoneQuery}
            onChange={setZoneQuery}
            placeholder="Search by transformer, location, or feeder code"
          />
          <label className="table-sort-control">
            <Filter size={15} />
            <span>Risk</span>
            <select value={zoneRiskFilter} aria-label="Filter transformer zones by risk" onChange={(event) => setZoneRiskFilter(event.target.value as RiskFilter)}>
              {riskFilters.map((risk) => (
                <option key={risk} value={risk}>
                  {risk === "All" ? "All risks" : risk}
                </option>
              ))}
            </select>
          </label>
        </TableShellHeader>
        <div className="always-table">
          <div className="table-scroll zone-table-card">
          <table className="data-table network-zone-table">
            <thead>
              <tr>
                <th>Transformer</th>
                <th>Location</th>
                <th className="right">Customers</th>
                <th className="right">Received</th>
                <th className="right">Billed</th>
                <th className="right">Loss</th>
                <th className="center">Risk</th>
                <th aria-label="Open zone details" />
              </tr>
            </thead>
            <tbody>
              {visibleTransformers.map((transformer) => {
                const risk = transformerRisk(transformer);
                const loss = suspiciousLossMwh(transformer);
                const lossPercent = suspiciousLossPercent(transformer);

                return (
                  <tr
                    key={transformer.id}
                    className={selectedTransformer.id === transformer.id ? "is-selected" : ""}
                    data-risk={riskKey(risk)}
                    tabIndex={0}
                    onClick={() => openTransformerDrawer(transformer)}
                    onKeyDown={(event) => handleRowKeyDown(event, transformer)}
                  >
                    <td>
                      <div className="zone-id">
                        <span className="code">{transformer.id}</span>
                        <span className="capacity">{transformer.capacityKva} kVA</span>
                      </div>
                    </td>
                    <td>
                      <div className="zone-location">{transformer.location}</div>
                      <div className="zone-feeder">{transformer.feeder}</div>
                    </td>
                    <td className="right">
                      <span className="num-strong">{transformer.customers}</span>
                    </td>
                    <td className="right">
                      <span className="num-strong">{formatMwh(transformer.energyReceivedMwh).replace(" MWh", "")}</span>
                      <span className="num-unit">MWh</span>
                    </td>
                    <td className="right">
                      <span className="num-strong">{formatMwh(transformer.customerBilledMwh).replace(" MWh", "")}</span>
                      <span className="num-unit">MWh</span>
                    </td>
                    <td className="right">
                      <div className="loss-cell">
                        <div className="loss-row">
                          <span className="num-strong loss-val">{formatMwh(loss, 1).replace(" MWh", "")}</span>
                          <span className="num-unit">MWh</span>
                        </div>
                        <div className="loss-row">
                          <span className="loss-bar" aria-hidden="true">
                            <span style={{ width: `${Math.min(100, Math.max(0, lossPercent))}%` }} />
                          </span>
                          <span className="loss-pct">{lossPercent.toFixed(0)}%</span>
                        </div>
                      </div>
                    </td>
                    <td className="center">
                      <RiskBadge level={risk} />
                    </td>
                    <td className="right">
                      <span className="row-arrow" aria-hidden="true">
                        <ArrowRight size={16} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visibleTransformers.length ? <div className="issue-empty">No transformer zones match this search.</div> : null}
          </div>
          <div className="network-table-foot">
            <span className="selection-hint">
              <ArrowRight size={13} />
              Click any transformer to see the customers behind it
            </span>
            <span>Showing {visibleTransformers.length} of {transformers.length} zones</span>
          </div>
        </div>
      </section>

      {isDrawerOpen ? (
        <div className="case-drawer-layer network-drawer-layer" role="presentation" onMouseDown={() => setIsDrawerOpen(false)}>
          <aside
            ref={drawerRef}
            className="case-detail-drawer network-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="network-drawer-title"
            aria-describedby="network-drawer-description"
            onKeyDown={handleDrawerKeyDown}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="network-drawer-head">
              <div className="network-drawer-head-top">
                <div>
                  <div className="network-drawer-eyebrow">
                    <span className="dot" aria-hidden="true" />
                    <span>{selectedTransformer.id}</span>
                    <span className="separator">·</span>
                    <span>{selectedTransformer.capacityKva} kVA</span>
                  </div>
                  <h2 id="network-drawer-title">{selectedTransformer.location}</h2>
                  <p id="network-drawer-description">
                    {selectedTransformer.feeder} · {feederServiceArea(selectedTransformer.feeder)}
                  </p>
                </div>
                <button ref={closeButtonRef} className="icon-button" type="button" aria-label="Close transformer details" onClick={() => setIsDrawerOpen(false)}>
                  <X size={18} />
                </button>
              </div>

              <div className="network-drawer-stats">
                <div>
                  <span>Customers</span>
                  <strong>{selectedTransformer.customers}</strong>
                </div>
                <div>
                  <span>Received</span>
                  <strong>{formatMwh(selectedTransformer.energyReceivedMwh)}</strong>
                </div>
                <div>
                  <span>Loss</span>
                  <strong className="negative">{formatMwh(selectedLoss, 1)}</strong>
                </div>
                <div>
                  <span>Est. value</span>
                  <strong className="negative">{formatNaira(estimatedValueNaira(selectedTransformer))}</strong>
                </div>
              </div>
            </header>

            <div className="network-drawer-toolbar">
              <label className="network-drawer-search">
                <Search size={15} />
                <input
                  type="text"
                  value={customerQuery}
                  placeholder="Search customers, account ID, issue"
                  aria-label="Search customers in this zone"
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => setCustomerQuery(event.target.value)}
                />
                {customerQuery ? (
                  <button type="button" aria-label="Clear customer search" onClick={() => setCustomerQuery("")}>
                    <X size={14} />
                  </button>
                ) : null}
              </label>
            </div>

            <div className="network-risk-tabs" role="tablist" aria-label="Filter customers by risk">
              {riskFilters.map((risk) => (
                <button
                  key={risk}
                  className={`network-risk-tab ${customerRiskFilter === risk ? "is-active" : ""}`}
                  type="button"
                  role="tab"
                  aria-selected={customerRiskFilter === risk}
                  data-risk={risk === "All" ? undefined : riskKey(risk)}
                  onClick={() => setCustomerRiskFilter(risk)}
                >
                  {risk !== "All" ? <span className="dot" aria-hidden="true" /> : null}
                  {risk}
                  <span className="count">{customerRiskCounts[risk]}</span>
                </button>
              ))}
            </div>

            <div className="network-drawer-body">
              {visibleCustomers.length ? (
                visibleCustomers.map((customer) => {
                  const customerRisk = riskFromScore(customer.riskScore);
                  const existingCase = getActiveCaseForCustomer(cases, customer.id);

                  return (
                    <article key={customer.id} className="network-customer-row" data-risk={riskKey(customerRisk)}>
                      <div className="network-customer-main">
                        <div className="network-customer-top">
                          <strong>{customer.name}</strong>
                          <span>{customer.meterNumber}</span>
                        </div>
                        <p>{customerIssueSummary(customer)}</p>
                        <div className="network-customer-meta">
                          <span>
                            Current <strong>{formatKwh(customer.currentMonthKwh)}</strong>
                          </span>
                          <span>
                            Baseline <strong>{formatKwh(customer.previousThreeMonthAverageKwh)}</strong>
                          </span>
                        </div>
                      </div>
                      <div className="network-customer-side">
                        <RiskBadge level={customerRisk} />
                        <FieldCaseActionButton
                          className={`network-customer-action ${existingCase ? "is-primary" : ""}`}
                          existingCase={existingCase}
                          iconSize={13}
                          onClick={() => onCreateCase(selectedTransformer, customer)}
                          subjectName={customer.name}
                        />
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="issue-empty">No customers match this search and risk filter.</div>
              )}
            </div>

            <footer className="network-drawer-foot">
              <span>
                Showing {visibleCustomers.length} of {selectedCustomers.length} customers
              </span>
              <button className="secondary-action" type="button" onClick={() => onExportZone(selectedTransformer)}>
                <Download size={14} />
                Export
              </button>
            </footer>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
