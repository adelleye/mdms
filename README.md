# GridLeak

GridLeak is a React/Vite demo for electricity revenue assurance.

It helps an operator see where power entered the network, where billing or collections dropped, which customers look suspicious, and which field cases should recover money.

For the business explanation, read [explainer.md](./explainer.md).

## Stack

- React
- TypeScript
- Vite
- MUI
- Lucide icons

## Run Locally

Install dependencies:

```bash
npm install
```

Start the dev server:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:5173/
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Main Files

| File | Purpose |
| --- | --- |
| `src/App.tsx` | Main app state, navigation, search, toasts, and page routing. |
| `src/data.ts` | Demo transformer, customer, case, upload, and report data. |
| `src/components/layout.tsx` | Sidebar, top header, page header, search UI, and context controls. |
| `src/components/pages/` | One component per app page. |
| `src/styles.css` | Global stylesheet entry point. |
| `src/styles/reference-refresh.css` | Shared visual system, colors, layout, and type tokens. |
| `src/styles/reports-revamp.css` | Reports page-specific polish. |
| `src/theme.ts` | MUI breakpoints, typography scale, and component defaults. |

## Pages

- Dashboard: leadership view of energy, billing, collection, leakage, and recovery.
- Network View: transformer-level view with connected customers.
- Leakage Zones: ranked transformer zones by suspicious loss.
- Suspicious Customers: accounts with usage, meter, or collection problems.
- Field Cases: inspection workflow for flagged issues.
- Data Upload: demo upload flow and data quality checks.
- Reports: exports for management and operations.
- Settings: prototype thresholds and preferences.

## Notes

- This is a frontend prototype. There is no backend.
- Most interactions update local React state only.
- Keep business copy short. The target reader is busy and non-technical.
- Use shared tokens in `reference-refresh.css` and `theme.ts` before adding new one-off styles.
- Use MUI breakpoints for tablet and phone behavior.
- Run `npm run build` before handing off changes.
