import { useState } from "react";
import { Download, SlidersHorizontal } from "lucide-react";
import { customerSortOptions } from "../../app/constants";
import { activeQueries, fieldsMatchQueries, getActiveCaseForCustomer, sortCustomers } from "../../app/helpers";
import type { CustomerSortKey } from "../../app/types";
import type { Customer, FieldCase } from "../../types";
import { changePercent, formatKwh, formatNaira, isSuddenDrop, riskFromScore } from "../../utils";
import { FieldCaseActionButton, SortControl, TableSearchControl } from "../controls";
import { IssuePill, MetricPill, TableShellHeader } from "../ui";

export function SuspiciousCustomersPage({
  customers,
  searchQuery,
  cases,
  onExport,
  onCreateCase,
}: {
  customers: Customer[];
  searchQuery: string;
  cases: FieldCase[];
  onExport: () => void;
  onCreateCase: (customer: Customer) => void;
}) {
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [tableQuery, setTableQuery] = useState("");
  const [sortKey, setSortKey] = useState<CustomerSortKey>("risk-desc");
  const queries = activeQueries(searchQuery, tableQuery);
  const filteredCustomers = sortCustomers(
    customers.filter((customer) => {
      const riskMatches = !criticalOnly || riskFromScore(customer.riskScore) === "Critical";
      const searchMatches = fieldsMatchQueries(
        [
          customer.id,
          customer.name,
          customer.meterNumber,
          customer.address,
          customer.transformerId,
          customer.issueType,
          customer.recommendedAction,
          riskFromScore(customer.riskScore),
        ],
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
            <strong>{filteredCustomers.length}</strong> rows
          </span>
        }
      >
        <TableSearchControl
          label="Search suspicious customers"
          value={tableQuery}
          onChange={setTableQuery}
          placeholder="Search customer, meter, transformer"
        />
        <SortControl
          label="Sort"
          value={sortKey}
          options={customerSortOptions}
          onChange={(value) => setSortKey(value as CustomerSortKey)}
        />
        <button
          className={`secondary-action ${criticalOnly ? "is-active" : ""}`}
          type="button"
          aria-pressed={criticalOnly}
          onClick={() => setCriticalOnly((current) => !current)}
        >
          <SlidersHorizontal size={16} />
          {criticalOnly ? "Show all risks" : "Critical only"}
        </button>
        <button className="secondary-action" type="button" onClick={onExport}>
          <Download size={16} />
          Export list
        </button>
      </TableShellHeader>

      <div className="always-table">
        <div className="table-scroll">
          {filteredCustomers.length ? (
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
                {filteredCustomers.map((customer) => {
                  const existingCase = getActiveCaseForCustomer(cases, customer.id);

                  return (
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
                        <FieldCaseActionButton existingCase={existingCase} onClick={() => onCreateCase(customer)} subjectName={customer.name} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="issue-empty">No suspicious customers match the current search and filter.</div>
          )}
        </div>
      </div>
    </section>
  );
}
