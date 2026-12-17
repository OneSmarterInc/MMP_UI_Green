import { route, type Id } from "../routes";
import type { PensionService, Outcome, Values } from "../services";
import {
  context,
  db,
  member,
  members,
  options,
  persist,
  reset,
  rowKey,
  usd,
  removed,
} from "./data";
import { detail } from "./details";
import { query } from "./tables";
import { report, special } from "./reports";

const parent: Partial<Record<Id, Id>> = {
  W4PForm: "W4PSearch",
  Tax: "TaxList",
  PaymentMethods: "PaymentMethodsList",
  BeneficiaryDetail: "BeneficiarySearch",
  CreditDetail: "History",
  CheckMasterDetail: "CheckSearch",
  DemandCheck: "DemandList",
  DemandED: "DemandEDList",
  EarnAndDedDtl: "EarnAndDedList",
};
const output: Record<string, Id> = {
  "Print Proof Lists": "ProofListSUB",
  "Proof List": "ProofListSUB",
  "Balancing Report": "ProofBalancingSUB",
  "Error Report": "ProofListErrorsSUB",
  "Generate Prenotes": "PrenoteListSUB",
  "Generate Positive Pay for Void Checks": "VoidCheckListSUB",
  "Print 1099 Register": "1099RegisterSUB",
  "Print Payment History": "PaymentHistoryReportSUB",
  "Print FIRE Summary": "1099FireListingSUB",
};
const print: Partial<Record<Id, Id>> = {
  CheckRegisters: "CheckRegisterSUB",
  CheckReports: "ProofListSUB",
  PaymentHistoryReports: "PaymentHistoryReportSUB",
};
function command(
  page: Id,
  action: string,
  v: Values,
  record?: string,
): Outcome {
  const { key } = context(page, record),
    m = member(key);
  const slot = rowKey(page, key);
  const finish = (result: Outcome) => {
    persist(route(page).title + " · " + action);
    return result;
  };
  if (action === "Delete") {
    db.edits[slot] = null;
    return finish({
      message: "Record removed from this demo session.",
      deleted: true,
      next: parent[page],
      record: m.rpn,
    });
  }
  if (action === "Save" || action === "Review") {
    const data = { ...v };
    if (page === "DemandCheck")
      data["Check status"] = data["Status description"] = data["Change status"];
    if (page === "PaymentMethods" && action === "Save") {
      const bank = detail(page, key);
      for (const k of [
        "Bank ID",
        "Bank name",
        "Address line 1",
        "Address line 2",
        "City",
        "ZIP code",
        "ZIP extension",
        "Routing number",
        "Status",
      ])
        bank[k] = data[k];
      db.edits[slot] = bank;
    } else db.edits[slot] = data;
    return finish({
      message:
        page === "PaymentMethods" && action === "Save"
          ? "Bank details saved in this demo session."
          : "Changes saved in this demo session.",
      values: data,
      next: parent[page],
      record: m.rpn,
    });
  }
  if (action === "Calc") {
    const preset = detail(page, key);
    const fields =
      page === "Tax"
        ? ["Total federal tax", "Total state tax"]
        : page === "W4PForm"
          ? ["Step 2 total", "Step 3 total", "Federal tax amount"]
          : ["Net check"];
    return finish({
      message:
        "Sample result for " +
        m.name +
        ". These fixed examples do not recalculate from edits.",
      values: Object.fromEntries(fields.map((f) => [f, preset[f]])),
    });
  }
  if (action === "Add" || action === "Add Beneficiary")
    return {
      next: "BeneficiaryDetail",
      record: m.rpn + "/bene/" + String(Date.now()).slice(-7),
    };
  if (page === "Adj40B") {
    db.edits[slot] = { ...v };
    return finish({
      message:
        "Sample monthly benefit for " +
        m.name +
        " is " +
        usd(m.gross) +
        ". This is a preset quote.",
      next: action === "Quote" ? "Adj40D" : "Adj40C",
    });
  }
  if (page === "PaymentHistory") {
    const target = rowKey("PaymentDetail", record || key);
    db.edits[target] = {
      ...db.edits[target],
      "Check status": v.Reissue ? "Reissue requested" : "Reviewed",
      "Status date": v["Activity date"],
    };
    return finish({
      message: "Payment activity saved for check " + v["Check number"] + ".",
      next: "PaymentDetail",
      record,
    });
  }
  if (
    page === "CheckMasterDetail" &&
    ["Supplemental", "Death Benefit", "Retro"].includes(action)
  )
    return finish({
      message: "Open the sample demand check for " + m.name + ".",
      next: "DemandCheck",
    });
  if (
    page === "CheckExtraction" ||
    page === "CheckProofs" ||
    page === "CheckReports" ||
    page === "DemandProofs"
  ) {
    db.period = v["Payment period"] || db.period;
    db.cycle = v["Check type"] || db.cycle;
  }
  if (page === "CheckExtraction" && action.includes("Extract"))
    return finish({
      message:
        db.cycle +
        " extraction staged for " +
        db.period.slice(0, 2) +
        "/" +
        db.period.slice(2) +
        ". No checks issued.",
      next: "CheckProofs",
    });
  if (page === "CheckPrint")
    return finish({
      message:
        "Simulated print range " +
        v["First check number"] +
        " – " +
        v["Last check number"] +
        ". No printer was contacted.",
      next: "CheckPrintUpdate",
    });
  if (
    page === "CheckPrintUpdate" ||
    (page === "1099Print" && action === "Submit")
  ) {
    const choice =
      v[
        page === "CheckPrintUpdate"
          ? "Did the checks print successfully?"
          : "Did the forms print successfully?"
      ];
    if (!choice)
      return {
        message: "Choose Yes or No to continue.",
        requestPrintConfirmation: page === "1099Print",
      };
    return finish({
      message:
        choice === "Yes"
          ? "Print confirmation recorded for this session."
          : "Print marked for retry.",
      next:
        page === "1099Print"
          ? "EOYMenu"
          : choice === "Yes"
            ? "CheckRegisters"
            : "CheckPrint",
    });
  }
  if (page === "1099Print") {
    db.year = v["Tax year"] || db.year;
    return finish({
      requestPrintConfirmation: true,
      values: { "Did the forms print successfully?": "" },
    });
  }
  if (page === "1099Extraction" || page === "1099Gen") {
    db.year = v["Tax year"] || db.year;
    if (page === "1099Extraction")
      return finish({
        message: "Sample distributions prepared for " + db.year + ".",
        next: "EOYReports",
      });
    return finish({
      message:
        "File preview for " +
        v["File name"] +
        ". Nothing has been filed or transmitted.",
      preview: report("1099FireListingSUB", key),
    });
  }
  if (page === "EOYReports" && action !== "Print Payment History")
    db.year = v[action.slice(6) + " year"] || db.year;
  if (page === "PaymentHistoryReports" || action === "Print Payment History")
    db.range = { "From date": v["From date"], "To date": v["To date"] };
  if (page === "CheckRegisters") db.edits.register = v;
  if (page === "DemandProofs" || action === "Print / Generate Demand Checks")
    return finish({
      preview: special(
        page === "DemandProofs" ? "Generate Demand Proof Lists" : action,
      ),
    });
  const destination = action === "Print" ? print[page] : output[action];
  if (destination) return finish({ next: destination });
  if (page === "ReportsList") return finish({ preview: special(action) });
  if (page === "PaymentDetail" && action === "Edit")
    return {
      message: "Select a payment to review its activity.",
      next: "PaymentHistory",
    };
  if (page === "History" && action === "Edit") return { next: "CreditDetail" };
  if (action === "Archive")
    return finish({
      message:
        "Tax year " +
        db.year +
        " marked as archived in this demo session. No files were moved.",
    });
  return finish({
    message: action + " simulated. No external action was taken.",
  });
}
export const demoService: PensionService = {
  demo: {
    reset,
    history: () => db.log,
    context,
    recipients: members.map(({ name, rpn }) => ({ name, rpn })),
    current: () => db.current,
    choose(rpn) {
      db.current = member(rpn).rpn;
      persist();
    },
  },
  options,
  async detail(page, record) {
    const m = member(record);
    if (db.current !== m.rpn) {
      db.current = m.rpn;
      persist();
    }
    return detail(page, record);
  },
  async query(page, grid, filters, record) {
    return query(page, grid, filters, record);
  },
  async command(page, action, values, record) {
    if (removed(page, context(page, record).key))
      return {
        message: "This record has been removed. Reset the demo to restore it.",
      };
    return command(page, action, values, record);
  },
  async report(page, record) {
    return report(page, record);
  },
};
