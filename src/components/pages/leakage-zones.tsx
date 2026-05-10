import { useState } from "react";
import { Filter } from "lucide-react";
import { zoneSortOptions } from "../../app/constants";
import { activeQueries, fieldsMatchQueries, getActiveCaseForCustomer, selectCaseCandidate, sortZones } from "../../app/helpers";
import type { ZoneSortKey } from "../../app/types";
import type { FieldCase, TransformerZone } from "../../types";
import {
  estimatedValueNaira,
  expectedTechnicalLossMwh,
  formatMwh,
  formatNaira,
  suspiciousLossMwh,
  suspiciousLossPercent,
  transformerRisk,
} from "../../utils";
import { FieldCaseActionButton, SortControl, TableSearchControl } from "../controls";
import { RiskBadge, TableShellHeader } from "../ui";

export function LeakageZonesPage({
  zones,
  searchQuery,
  cases,
  onCreateCase,
  onReviewZone,
}: {
  zones: TransformerZone[];
  searchQuery: string;
  cases: FieldCase[];
  onCreateCase: (zone: TransformerZone) => void;
  onReviewZone: (transformerId: string) => void;
}) {
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [tableQuery, setTableQuery] = useState("");
  const [sortKey, setSortKey] = useState<ZoneSortKey>("loss-desc");
  const queries = activeQueries(searchQuery, tableQuery);
  const filteredZones = sortZones(
    zones.filter((zone) => {
      const riskMatches = !criticalOnly || transformerRisk(zone) === "Critical";
      const searchMatches = fieldsMatchQueries(
        [zone.id, zone.location, zone.feeder, zone.customers, transformerRisk(zone)],
        queries,
      );

      return riskMatches && searchMatches;
    }),
    sortKey,
  );

  return (
    <section className="panel full-panel issue-page table-page page-enter">
      <TableShellHeader
        meta={
          <span>
            <strong>{filteredZones.length}</strong> rows
          </span>
        }
      >
        <TableSearchControl
          label="Search leakage zones"
          value={tableQuery}
          onChange={setTableQuery}
          placeholder="Search zone, feeder, location"
        />
        <SortControl
          label="Sort"
          value={sortKey}
          options={zoneSortOptions}
          onChange={(value) => setSortKey(value as ZoneSortKey)}
        />
        <button
          className={`secondary-action ${criticalOnly ? "is-active" : ""}`}
          type="button"
          aria-pressed={criticalOnly}
          onClick={() => setCriticalOnly((current) => !current)}
        >
          <Filter size={16} />
          {criticalOnly ? "Show all zones" : "Critical zones only"}
        </button>
      </TableShellHeader>

      <div className="always-table">
        <div className="table-scroll">
          {filteredZones.length ? (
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
                  <th>Case</th>
                </tr>
              </thead>
              <tbody>
                {filteredZones.map((zone) => {
                  const candidate = selectCaseCandidate(zone);
                  const existingCase = getActiveCaseForCustomer(cases, candidate.id);

                  return (
                    <tr key={zone.id}>
                      <td>
                        <button className="text-link" type="button" onClick={() => onReviewZone(zone.id)}>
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
                        <FieldCaseActionButton
                          className="row-action"
                          existingCase={existingCase}
                          onClick={() => onCreateCase(zone)}
                          subjectName={candidate.name}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="issue-empty">No leakage zones match the current search and filter.</div>
          )}
        </div>
      </div>
    </section>
  );
}
