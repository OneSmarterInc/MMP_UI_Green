import type { ComponentType } from "react";
import { taxAndYearEndEnabled, type Id } from "./routes";
import { benefits } from "./benefits";
import { checks } from "./checks";
import { demand } from "./demand";
import { payments } from "./payments";
import { yearEnd } from "./yearEnd";
import { tax } from "./tax";
export const pages: Partial<Record<Id, ComponentType>> = {
  ...benefits,
  ...checks,
  ...demand,
  ...payments,
  ...(taxAndYearEndEnabled && { ...yearEnd, ...tax }),
};

// Keep the title, form and footer on the same track for shorter tasks.
const layouts: Partial<Record<Id, "short" | "medium" | "reports" | "detail">> =
  {
    DemandCheck: "detail",
    PaymentDetail: "detail",
    CheckAlign: "short",
    CheckPrint: "medium",
    CheckPrintUpdate: "medium",
    CheckExtraction: "medium",
    CheckProofs: "medium",
    CheckReports: "short",
    CheckRegisters: "medium",
    DemandProofs: "short",
    DemandED: "medium",
    PaymentHistoryReports: "short",
    ReportsList: "medium",
    EOYMenu: "short",
    EOYReports: "reports",
    "1099Extraction": "short",
    "1099Gen": "short",
    "1099Print": "short",
    "1099RSub": "medium",
  };
export function layoutFor(id: Id) {
  return layouts[id] ?? "full";
}
