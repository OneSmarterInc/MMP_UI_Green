import { route, type Id } from "../routes";
import type { Preview, Row } from "../services";
import { db, member, members, usd, removed } from "./data";
import { payments, row, summary, table } from "./tables";
import { detail } from "./details";

export function preview(title: string, subtitle: string, rows: Row[]): Preview {
  return { title, subtitle, ...table(rows) };
}
export function report(page: Id, record?: string): Preview {
  const m = member(record);
  const title = route(page).title;
  const cycle =
    db.cycle + " · " + db.period.slice(0, 2) + "/" + db.period.slice(2);
  const batch = (rows: Row[]) => preview(title, cycle, rows);
  const annual = (rows: Row[]) => preview(title, "Tax year " + db.year, rows);
  const settings = db.edits["register"] || {};
  switch (page) {
    case "CheckRegisterSUB": {
      const data = members.filter(
        (p) =>
          !settings["Payment type"] ||
          settings["Payment type"] === "Both" ||
          settings["Payment type"] === p.method,
      );
      return preview(
        title,
        settings["From date"]
          ? settings["From date"] + " – " + settings["To date"]
          : cycle,
        data.map((p) =>
          row(p.rpn, {
            "Check number": String(p.check),
            ...summary(p),
            Method: p.method,
            Gross: usd(p.gross),
            Net: usd(p.net),
          }),
        ),
      );
    }
    case "EFTNoticeSUB":
      return batch(
        members
          .filter((p) => p.method === "EFT")
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              Bank: p.bank,
              Account: "•••• " + p.account,
              Deposit: usd(p.net),
            }),
          ),
      );
    case "PrenoteListSUB":
      return batch(
        members
          .filter((p) => p.method === "EFT" && p.i % 3 === 0)
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              Bank: p.bank,
              Account: "•••• " + p.account,
              Status: p.i ? "Verified" : "Pending",
            }),
          ),
      );
    case "ProofBalancingSUB":
      return batch(
        ["EFT", "Check"].map((Method) => {
          const group = members.filter((p) => p.method === Method);
          const total = group.reduce((a, p) => a + p.gross, 0),
            net = group.reduce((a, p) => a + p.net, 0);
          return row(Method, {
            Method,
            Payments: String(group.length),
            Gross: usd(total),
            Deductions: usd(total - net),
            Net: usd(net),
          });
        }),
      );
    case "ProofListErrorsSUB":
      return batch([
        row("1", {
          ...summary(members[0]),
          Issue: "Prenote pending",
          Status: "Open",
        }),
        row("2", {
          ...summary(members[5]),
          Issue: "Review mailing address",
          Status: "In review",
        }),
      ]);
    case "ProofListSUB":
      return batch(
        members.map((p) =>
          row(p.rpn, {
            ...summary(p),
            Gross: usd(p.gross),
            Federal: usd(p.fed),
            State: usd(p.local),
            Medical: usd(p.medical),
            Net: usd(p.net),
          }),
        ),
      );
    case "VoidCheckListSUB":
      return batch(
        members
          .filter((p) => p.i % 4 === 1)
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              "Voided check": String(p.check - 1200),
              Amount: usd(p.net),
              Reason: p.i === 1 ? "Returned mail" : "Damaged stock",
            }),
          ),
      );
    case "PaymentHistoryReportSUB": {
      const from = db.range["From date"],
        to = db.range["To date"];
      return preview(
        title,
        m.name + " · " + from + " – " + to,
        payments(m).filter(
          (r) => (!from || r.cells.Date >= from) && (!to || r.cells.Date <= to),
        ),
      );
    }
    case "1099RegisterSUB":
      return annual(
        members.map((p) =>
          row(p.rpn, {
            ...summary(p),
            "Gross distribution": usd(p.gross * 12),
            "Federal withheld": usd(p.fed * 12),
            "State withheld": usd(p.local * 12),
          }),
        ),
      );
    case "1099RSub":
      return annual(
        [
          ["Recipient", m.name],
          ["Recipient ID", m.rpn],
          ["Gross distribution", usd(m.gross * 12)],
          ["Taxable amount", usd(m.gross * 12)],
          ["Federal income tax withheld", usd(m.fed * 12)],
          ["State tax withheld", usd(m.local * 12)],
        ].map(([Field, Value]) => row(Field, { Field, Value })),
      );
    case "1099FireListingSUB":
      return annual(
        members.map((p) =>
          row(p.rpn, {
            ...summary(p),
            Form: "1099-R",
            Distribution: usd(p.gross * 12),
            Status: "Preview only",
          }),
        ),
      );
    default:
      throw Error("Unknown report");
  }
}
export function special(title: string): Preview {
  if (
    title === "Generate Demand Proof Lists" ||
    title === "Print / Generate Demand Checks"
  )
    return preview(
      title,
      "Demand checks",
      members
        .filter((p) => !removed("DemandCheck", p.rpn))
        .map((p) => {
          const d = detail("DemandCheck", p.rpn);
          return row(p.rpn, {
            ...summary(p),
            Check: d["Check number"],
            Status: d["Change status"],
            Net: d["Net check"],
          });
        }),
    );
  const people =
    title === "Active 65+ Report"
      ? members.filter((p) => p.i % 3 === 2)
      : members;
  return preview(
    title,
    "Maritime Pension",
    people.map((p) => {
      let columns: Record<string, string>;
      switch (title) {
        case "Pension Credit Statements":
          columns = {
            Employer: p.employer,
            Credits: "27.50",
            Vesting: "27.50",
          };
          break;
        case "Employer Pension Report":
          columns = { Employer: p.employer, Vessel: p.vessel, Plan: p.plan };
          break;
        case "Pension Eligibility Lists":
          columns = { Vesting: "27.50", Effective: "2025-01-01" };
          break;
        default:
          columns = { Plan: p.plan, City: p.city, Benefit: usd(p.gross) };
      }
      return row(p.rpn, { ...summary(p), ...columns });
    }),
  );
}
