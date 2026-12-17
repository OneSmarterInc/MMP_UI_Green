import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import {
  PanelLeft,
  House,
  ChevronRight,
  Search,
  ReceiptText,
  Wallet,
  FileChartColumn,
  Users,
  CalendarDays,
  Banknote,
  FileCheck2,
  CalendarRange,
  Bookmark,
  Menu,
  X,
} from "lucide-react";
import { routes } from "./routes";
import { IconButton, Dialog } from "./ui";
import { Work } from "./Work";
import { layoutFor } from "./pages";
import { Home } from "./Home";
import { initialize, service } from "./services";
import { DemoMenu } from "./DemoMenu";
import "@fontsource-variable/urbanist";
import "./style.css";
import "./details.css";
import "./compact.css";
import "./demo.css";
const groups = [...new Set(routes.map((r) => r.group))];
const icons = [
  Users,
  ReceiptText,
  Banknote,
  Wallet,
  FileChartColumn,
  CalendarRange,
  FileCheck2,
];
function App() {
  const { pathname, key } = useLocation(),
    active = routes.find((r) => r.path === pathname);
  const [open, toggle] = useState(""),
    [drawer, slide] = useState(false),
    [collapsed, fold] = useState(false);
  const [popup, pop] = useState(""),
    [term, filter] = useState("");
  const [saved, save] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem("mmp.favorites") || "[]"),
  );
  function close() {
    pop("");
    filter("");
  }
  useEffect(() => {
    close();
    slide(false);
    toggle(active?.group || "");
    window.scrollTo(0, 0);
    document.title = (active?.title || "Overview") + " | MMP";
  }, [pathname, active]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") slide(false);
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        pop("Find a task");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const matches = routes.filter((r) =>
    popup === "Bookmarks"
      ? saved.includes(r.path)
      : [r.title, r.group]
          .join(" ")
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
  );
  const marked = saved.includes(pathname);
  return (
    <div className={(drawer ? "drawer " : "") + (collapsed ? "folded" : "")}>
      {drawer && <div className="shade" onClick={() => slide(false)} />}
      <aside>
        <div className="brand">
          <Link to="/">
            <svg width="37" height="36" viewBox="0 0 38 36">
              <path
                fill="#23c55e"
                d="M2 31V13a10 10 0 0 1 20 0v18h-7V13a3 3 0 0 0-6 0v18Z"
              />
              <path
                fill="#1a202c"
                d="M15 31V16a10.5 10.5 0 0 1 21 0v15h-7V16a3.5 3.5 0 0 0-7 0v15Z"
              />
            </svg>
            MMP
          </Link>
          <IconButton
            className="mobile"
            icon={X}
            label="Close menu"
            onClick={() => slide(false)}
          />
        </div>
        <nav>
          <Link to="/" className={!active ? "current" : ""}>
            <House />
            Overview
          </Link>
          {groups.map((g, i) => {
            const I = icons[i];
            return (
              <div key={g}>
                {(i === 0 || i === 5) && (
                  <div className="caption">
                    {i === 0 ? "Pension operations" : "Tax & year-end"}
                  </div>
                )}
                <button
                  className={active?.group === g ? "current" : ""}
                  aria-expanded={open === g}
                  onClick={() => toggle(open === g ? "" : g)}
                >
                  <I />
                  {g}
                  <ChevronRight className="caret" />
                </button>
                {open === g && (
                  <div className="sub">
                    {routes
                      .filter((r) => r.group === g && !r.report)
                      .map((r) => (
                        <Link
                          key={r.id}
                          to={r.path}
                          aria-current={r === active ? "page" : undefined}
                          onClick={() => slide(false)}
                        >
                          {r.title}
                        </Link>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="caption">Personal</div>
          <button onClick={() => pop("Bookmarks")}>
            <Bookmark />
            Bookmarks
          </button>
        </nav>
      </aside>
      <div className="workspace">
        <header>
          <IconButton
            className="desktop"
            label={collapsed ? "Show sidebar" : "Hide sidebar"}
            icon={PanelLeft}
            onClick={() => fold(!collapsed)}
          />
          <IconButton
            icon={Menu}
            className="mobile"
            label="Open menu"
            onClick={() => slide(true)}
          />
          <div className="crumb">
            <Link to="/">Overview</Link>
            {active && (
              <>
                <ChevronRight size={15} />
                <span>{active.group}</span>
                <ChevronRight size={15} />
                <b>{active.title}</b>
              </>
            )}
          </div>
          <button className="find" onClick={() => pop("Find a task")}>
            <Search size={17} />
            Find a task<kbd>Ctrl K</kbd>
          </button>
          {service.demo && <DemoMenu demo={service.demo} />}
          {active ? (
            <IconButton
              icon={Bookmark}
              className={marked ? "marked" : ""}
              label={marked ? "Remove bookmark" : "Bookmark task"}
              onClick={() => {
                const next = marked
                  ? saved.filter((p) => p !== pathname)
                  : [...saved, pathname];
                save(next);
                localStorage.setItem("mmp.favorites", JSON.stringify(next));
              }}
            />
          ) : (
            <div className="date">
              <CalendarDays size={17} />
              {new Intl.DateTimeFormat("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              }).format(new Date())}
            </div>
          )}
        </header>
        <main data-layout={active && layoutFor(active.id)}>
          <Routes>
            <Route path="/" element={<Home />} />
            {routes.map((r) => (
              <Route
                key={r.id}
                path={r.path}
                element={<Work id={r.id} key={key} />}
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      {popup && (
        <Dialog title={popup} close={close}>
          {popup !== "Bookmarks" && (
            <input
              autoFocus
              ref={(el) => {
                el?.focus();
              }}
              aria-label="Find a task"
              placeholder="Search by task or section"
              value={term}
              onChange={(e) => filter(e.target.value)}
            />
          )}
          <div className="matches">
            {matches.map((r) => (
              <Link
                to={r.path}
                key={r.id}
                onClick={() => {
                  close();
                  slide(false);
                }}
              >
                {r.title}
                <small>{r.group}</small>
              </Link>
            ))}
            {!matches.length && (
              <p>
                {popup === "Bookmarks"
                  ? "Use the bookmark in the header to save a task."
                  : "No matching tasks."}
              </p>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
initialize().then(() =>
  createRoot(document.getElementById("root")!).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  ),
);
