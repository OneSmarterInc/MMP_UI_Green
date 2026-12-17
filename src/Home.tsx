import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ChevronRight,
  Wallet,
  Users,
  FileSearch,
  ReceiptText,
  Calculator,
  Files,
  Landmark,
  CalendarDays,
  ScrollText,
  BookOpen,
  type LucideIcon,
} from "lucide-react";
import { route, taxAndYearEndEnabled, type Id } from "./routes";
type Task = [Id, LucideIcon, string, string];
const quick: Task[] = [
  [
    "CheckMenu",
    ReceiptText,
    "Check Menu",
    "Open check processing, proofs and printing.",
  ],
  [
    "PaymentSearch",
    Wallet,
    "Payment Inquiry",
    "Find a payment and review its details.",
  ],
  [
    "BeneficiarySearch",
    Users,
    "Beneficiary Search",
    "Find a member and view linked beneficiaries.",
  ],
];
const tasks: Task[] = [
  [
    "Adj40B",
    Calculator,
    "Adjudication 40B",
    "Review wage history and service credits",
  ],
  ["DemandList", Files, "Demand Check Maintenance", "Select a demand check"],
  [
    "PaymentMethodsList",
    Landmark,
    "Payment Methods",
    "Review payment arrangements",
  ],
];
const reports: Task[] = [
  ["ReportsList", BookOpen, "Pension Reports", "Choose a report"],
  [
    "CheckRegisters",
    ScrollText,
    "Check Registers",
    "Set date range and print options",
  ],
];
if (taxAndYearEndEnabled) {
  quick.push([
    "W4PSearch",
    FileSearch,
    "W-4P Search",
    "Look up withholding records by tax year.",
  ]);
  reports.push(["EOYMenu", CalendarDays, "Year-End Menu", "Open 1099-R tasks"]);
}
function TaskPanel({ title, items }: { title: string; items: Task[] }) {
  return (
    <section className="panel half task">
      <h2>{title}</h2>
      {items.map(([id, Icon, name, desc]) => (
        <Link key={id} to={route(id).path}>
          <i>
            <Icon size={20} />
          </i>
          <div>
            <strong>{name}</strong>
            <small>{desc}</small>
          </div>
          <ChevronRight size={17} />
        </Link>
      ))}
    </section>
  );
}
export function Home() {
  return (
    <>
      <div className="hero">
        <div>
          <h1>Pension Operations</h1>
          <p>Open a pension task, find a payment or prepare a report.</p>
        </div>
      </div>
      <h2 className="quickTitle">Quick access</h2>
      <div className="quick">
        {quick.map(([id, Icon, name, desc]) => (
          <Link key={id} to={route(id).path}>
            <i>
              <Icon size={22} />
            </i>
            <ArrowUpRight size={19} />
            <strong>{name}</strong>
            <small>{desc}</small>
          </Link>
        ))}
      </div>
      <TaskPanel title="Pension tasks" items={tasks} />
      <TaskPanel
        title={taxAndYearEndEnabled ? "Reports and year-end" : "Reports"}
        items={reports}
      />
    </>
  );
}
