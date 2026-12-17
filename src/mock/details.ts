import {
  db,
  removed,
  context,
  member,
  money,
  payment,
  pad,
  rowKey,
  lineItems,
  hours,
} from "./data";
import type { Id } from "../routes";
import type { Values } from "../services";

const audit = {
  "Created date": "2025-01-02",
  "Created by": "Morgan Lee",
  "Updated date": "2026-10-15",
  "Updated by": "Casey Hall",
};
export function detail(page: Id, record?: string): Values {
  const key = context(page, record).key,
    m = member(key),
    n = key.split("/")[2],
    i = m.i;
  const saved = db.edits[rowKey(page, key)];
  if (saved === null) throw Error("Removed record");
  const extra = [2500, 0, 5000, 1250, 3500, 0, 10000][i % 7];
  const otherPension = [480000, 0, 360000, 600000][i % 4];
  const withholding = money(m.fed),
    gross = money(m.gross),
    state = money(m.local);
  const filing = ["Married", "Single", "Head of household"][i % 3];
  const cycle = { "Check type": db.cycle, "Payment period": db.period };
  const taxes = { "Tax year": db.year, Plan: m.plan };
  const period = { "Effective date": "2026-01-01", "End date": "" };
  function fields(): Values {
    switch (page) {
      case "Adj40B":
        return {
          Plan: m.plan,
          "Retirement date": "2025-01-01",
          "First payment date": "2025-02-01",
          "Spouse date of birth": m.dob,
          "Beneficiary ID": m.bene,
          "Reciprocal credits": "2.00",
          "Past credits": "9.50",
          "Future credits": "16.00",
          "Total pension credits": "27.50",
          "Vesting credits": "27.50",
          ...Object.fromEntries(
            [1, 2, 3, 4, 5].flatMap((k) => [
              ["Year " + k, String(2019 + k)],
              ["Wage " + k, money(6854000 + 325000 * k + 37500 * i)],
              ["Credit " + k, "1.00"],
            ]),
          ),
        };
      case "Adj40D":
        return {
          Type: "Normal retirement",
          Form:
            ["Joint and survivor", "Single life", "Guaranteed period"][+n] ||
            "Joint and survivor",
          "Future benefit": money(m.gross - 56000),
          "Other benefit": "720.00",
          "Unadjusted benefit": money(m.gross + 16000),
          "QDRO reduction": "0.00",
          "Early reduction": "0.00",
          "Joint and survivor reduction": "160.00",
          "Member benefit": gross,
          "Survivor benefit": money(Math.round(m.gross / 2)),
          "Early factor": "1.000",
          "Joint and survivor factor": "0.954",
          "Late factor": "1.000",
          "Benefit at normal retirement age": gross,
          "Calculated amount": gross,
          "Benefit at pension start date": gross,
          "Selected value": gross,
        };
      case "BeneficiaryDetail":
        return n === "1"
          ? {
              "Beneficiary ID": m.bene,
              Name: m.spouse,
              SSN: "000-00-" + (6101 + i),
              "Date of birth": m.dob,
              Medicare: "Enrolled",
              "Pension status code": "Active",
              ID: "D" + (63000 + i),
              "Address line 1": 118 + i + " Seabreeze Lane",
              City: m.city,
              State: m.state,
              "ZIP code": [
                "21202",
                "23510",
                "98101",
                "33602",
                "02108",
                "07102",
                "97204",
                "31401",
                "94607",
                "77002",
                "36602",
                "98402",
                "29401",
                "92101",
                "33130",
                "10004",
                "77550",
                "70112",
              ][i],
              Phone: "202-555-01" + pad(10 + i),
              Email: "contact" + (i + 1) + "@example.com",
            }
          : { "Beneficiary ID": "B" + n, State: m.state };
      case "CreditDetail":
        return {
          "Year ending": n + "-12-31",
          Employer: m.employer,
          Vessel: m.vessel,
          Local: "Port " + ((i % 4) + 1),
          "Record type": "Regular",
          "Tanker hours": "840",
          "Dry cargo hours": "960",
          "Vesting credits": "1.00",
          "Pension credits": "1.00",
          "Base wages": money(6854000 + 325000 * (+n - 2019) + 37500 * i),
          "COLA wages": "1250.00",
          "School days": "5",
          "Pension days": "225",
          "Vesting days": "225",
        };
      case "HoursDetail":
        return {
          Component: "Employer contribution",
          "Contribution rate": "12.50",
          "Payment amount": money(hours(n) * 1250),
          "Receipt date": n + "-25",
          "Deposit date": n + "-26",
          "Entry date": n + "-27",
          "Type code": "REG",
          "Type description": "Regular service",
          Unit: "Hours",
          "Member employer": m.employer,
          Transaction: "CT-" + n.replace("-", "") + "-" + i,
          "Activity code": "SEA",
          "Activity description": "Sea service",
          "Activity date": n + "-21",
          "Reciprocal transaction": "No",
          "Vesting flag": "Yes",
          "Credit update": "Posted",
          "Units purchased": String(hours(n)),
        };
      case "CheckExtraction":
        return { ...cycle, Plan: m.plan, "Print AS400 proof lists": "yes" };
      case "CheckProofs":
      case "CheckReports":
      case "DemandProofs":
        return cycle;
      case "CheckMasterDetail":
        return {
          RPN: m.rpn,
          "Pension effective date": "2025-01-01",
          "Award date": "2024-12-18",
          "Last check date": "2026-12-01",
          "Payments to date": "23",
          "Pension paid to date": money(m.gross * 23),
          "Guarantee period": "120 months",
          "Guarantee date": "2034-12-31",
          "Beneficiary ID": m.bene,
          "Tax exclusion amount": "0.00",
          "Unadjusted amount": money(m.gross + 16000),
          Reductions: "160.00",
          "Current benefit": gross,
          "Last amount": gross,
          "Beneficiary effective date": "2025-01-01",
          "Early retirement factor": "1.000",
          "Early reduction amount": "0.00",
          "Joint and survivor reduction": "160.00",
          "Lump sum reduction": "0.00",
          "Lump sum percentage": "0.00",
          "QDRO reduction": "0.00",
          "Social Security benefit": "1650.00",
          "Social Security age": "67",
        };
      case "CheckPrint":
        return {
          "First check number": "850101",
          "Last check number": "850118",
          "Check date": "2026-12-01",
        };
      case "CheckRegisters":
        return {
          "From date": "2026-12-01",
          "To date": "2026-12-31",
          Copies: "1",
          "Check source": "Regular",
          "Payment type": "Both",
          "Sort by": "Check",
          Format: "Detail",
        };
      case "CheckPrintUpdate":
        return { Copies: "1", "Report format": "Summary" };
      case "DemandCheck":
        return payment(m, 12, true);
      case "DemandED":
      case "EarnAndDedDtl": {
        const [code, amount] = lineItems(m, page === "DemandED")[+n] ?? [
          "",
          "",
        ];
        return {
          ...period,
          ...audit,
          "Check sequence": "1",
          "Detail sequence": String(+n + 1),
          "Earning or deduction code": code,
          Amount: amount,
          "Federal taxable": n === "0" ? "yes" : "",
          "State taxable": n === "0" ? "yes" : "",
        };
      }
      case "DemandEDList":
      case "EarnAndDedList": {
        const demand = page === "DemandEDList";
        const amounts = lineItems(m, demand).map((_, j) =>
          removed(
            demand ? "DemandED" : "EarnAndDedDtl",
            m.rpn + "/" + (demand ? "ded" : "ed") + "/" + j,
          )
            ? 0
            : Number(
                detail(
                  demand ? "DemandED" : "EarnAndDedDtl",
                  m.rpn + "/" + (demand ? "ded" : "ed") + "/" + j,
                ).Amount || 0,
              ),
        );
        return {
          "As of date": "2026-12-01",
          Earnings: amounts[0].toFixed(2),
          Deductions: amounts
            .slice(1)
            .reduce((a, b) => a + b, 0)
            .toFixed(2),
          "Gross amount": amounts[0].toFixed(2),
        };
      }
      case "PaymentDetail":
      case "PaymentDetailED":
        return payment(m, +n);
      case "PaymentHistoryReports":
        return db.range;
      case "PaymentMethods":
        return {
          ...period,
          ...audit,
          "Gross amount": gross,
          Tax: money(m.fed + m.local),
          "Net amount": money(m.net),
          "Account number": m.method === "EFT" ? "000000" + m.account : "",
          "Partial EFT amount": "0.00",
          "Prenote date": m.method === "EFT" ? "2025-12-15" : "",
          Allocation: "Remaining funds",
          "Bank ID": "DEMO-" + (101 + i),
          "Bank name": m.bank,
          "Address line 1": "20 Pier Avenue",
          City: m.city,
          "ZIP code": "00000",
          "Routing number": "000000000",
          Status: "Active",
        };
      case "Tax":
        return {
          ...audit,
          ...period,
          "Gross amount": gross,
          "Taxable gross amount": gross,
          "Federal allowance": "1",
          "Federal tax amount": money(m.fed - extra),
          "Federal additional amount": money(extra),
          "Total federal tax": withholding,
          "Federal marital status": filing,
          "Calculate federal tax": "yes",
          "State allowance": "1",
          "State tax amount": state,
          "State additional amount": "0.00",
          "Total state tax": state,
          "State marital status": filing,
        };
      case "W4PSearch":
        return { "Tax year": "2026" };
      case "W4PForm":
        return {
          SSN: "000-00-" + m.account,
          RPN: m.rpn,
          Name: m.name,
          "Tax year": n,
          "Gross earnings": gross,
          "Filing status": m.filing,
          "Income from jobs": "0.00",
          "Income from pensions": money(otherPension),
          "Step 2 total": money(otherPension),
          "Children under 17": "0",
          "Other dependents": "0",
          "Other credits": "0.00",
          "Step 3 total": "0.00",
          "Other income": "1200.00",
          Deductions: "0.00",
          "Extra withholding": money(
            n === "2026" ? extra : n === "2025" ? [0, 1500, 2500][i % 3] : 0,
          ),
          "Federal tax amount": withholding,
          "Calculate federal tax": "yes",
        };
      case "1099Extraction":
        return { ...taxes, "Sort by": "Recipient name", "Print report": "yes" };
      case "1099Print":
        return taxes;
      case "1099Gen":
        return { ...taxes, "File name": "MMP-1099R-" + db.year + "-DEMO.csv" };
      case "EOYReports":
        return {
          ...db.range,
          "1099 Register year": db.year,
          "FIRE Summary year": db.year,
        };
      case "ReportGenerator":
        return { age: "65" };
      default:
        return {};
    }
  }
  return { ...fields(), ...saved };
}
