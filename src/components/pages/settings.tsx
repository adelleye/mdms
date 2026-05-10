import { averageTariffPerKwh } from "../../data";
import { PanelTitle, SettingRow, ToggleRow } from "../ui";

export function SettingsPage() {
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
