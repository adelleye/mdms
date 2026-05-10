import { Database, UploadCloud } from "lucide-react";
import { uploadTypes } from "../../data";
import type { UploadResult } from "../../types";
import { PanelTitle, ResultMetric } from "../ui";

export function DataUploadPage({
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
