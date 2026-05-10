import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  ArrowRight,
  ClipboardList,
  Clock3,
  DollarSign,
  FileText,
  MapPin,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { reports } from "../../data";
import type { ReportCard } from "../../types";

type ReportFormat = "ai" | "pdf" | "excel";

type ReportExport = ReportCard & {
  displayTitle: string;
  format: ReportFormat;
  metricValue: string;
  metricLabel?: string;
  footer: string;
  icon: LucideIcon;
};

const reportExports: ReportExport[] = [
  {
    ...reports[0],
    displayTitle: "Executive summary",
    description: "Plain-English loss, revenue, recovery, and field-action narrative for leadership.",
    format: "ai",
    metricValue: "2",
    metricLabel: "min read",
    footer: "Generated weekly",
    icon: FileText,
  },
  {
    ...reports[1],
    displayTitle: "Top leakage zones",
    description: "Ranked transformer zones by suspicious MWh, loss percentage, and estimated value.",
    format: "pdf",
    metricValue: "12",
    metricLabel: "zones",
    footer: "Last run · today",
    icon: MapPin,
  },
  {
    ...reports[2],
    displayTitle: "Suspicious customers",
    format: "excel",
    metricValue: "20",
    metricLabel: "flagged",
    footer: "Last run · 2 hrs ago",
    icon: Users,
  },
  {
    ...reports[3],
    displayTitle: "Field case summary",
    description: "Case movement from new to recovered, including unresolved field workload.",
    format: "pdf",
    metricValue: "15",
    metricLabel: "cases",
    footer: "Last run · today",
    icon: ClipboardList,
  },
  {
    ...reports[4],
    displayTitle: "Recovered revenue",
    format: "excel",
    metricValue: "₦31.2M",
    footer: "Last run · today",
    icon: DollarSign,
  },
  {
    ...reports[5],
    displayTitle: "Data quality issues",
    format: "pdf",
    metricValue: "30",
    metricLabel: "checks",
    footer: "Last run · yesterday",
    icon: TriangleAlert,
  },
];

function ReportMeta({ format, metricLabel, metricValue }: Pick<ReportExport, "format" | "metricLabel" | "metricValue">) {
  return (
    <span className="report-export-meta" data-format={format}>
      {format !== "ai" ? (
        <>
          <span>{format}</span>
          <span aria-hidden="true">·</span>
        </>
      ) : null}
      <strong>{metricValue}</strong>
      {metricLabel ? <span>{metricLabel}</span> : null}
    </span>
  );
}

export function ReportsPage({ onReportAction }: { onReportAction: (report: ReportCard, action?: string) => void }) {
  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "lg"));
  const viewMode = isPhone ? "phone" : isTablet ? "tablet" : "desktop";

  return (
    <Box component="section" className="reports-page reports-revamp page-enter" data-view={viewMode}>
      <Box component="header" className="reports-section-head">
        <div>
          <Typography component="h2" variant="h2" className="reports-section-title">
            Operational reports
          </Typography>
          <Typography component="p" variant="body2" className="reports-section-copy">
            Six standard exports kept up to date for the selected feeder and month. Generate any one in seconds.
          </Typography>
        </div>

        <Box component="p" className="reports-section-meta" sx={{ display: "flex", alignItems: "center" }}>
          <span className="reports-count">6 reports</span>
          {!isPhone ? <span aria-hidden="true">·</span> : null}
          <span>{isPhone ? "Updated now" : "Updated just now"}</span>
        </Box>
      </Box>

      <Box
        className="report-export-grid"
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: {
            xs: "14px",
            md: "16px",
          },
        }}
      >
        {reportExports.map((report) => {
          const Icon = report.icon;

          return (
            <article className="report-export-card" key={report.title}>
              <div className="report-export-body">
                <div className="report-export-head">
                  <span className="report-export-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.9} />
                  </span>
                  <ReportMeta format={report.format} metricLabel={report.metricLabel} metricValue={report.metricValue} />
                </div>

                <div className="report-export-copy">
                  <h3>{report.displayTitle}</h3>
                  <p>{report.description}</p>
                </div>
              </div>

              <div className="report-export-foot">
                <span className="report-export-time">
                  <Clock3 size={14} strokeWidth={2} />
                  {report.footer}
                </span>
                <ButtonBase
                  className="report-generate-button"
                  type="button"
                  aria-label={`Generate ${report.displayTitle}`}
                  onClick={() => onReportAction(report, "Generate")}
                >
                  Generate
                  <ArrowRight size={15} strokeWidth={2.1} />
                </ButtonBase>
              </div>
            </article>
          );
        })}
      </Box>
    </Box>
  );
}
