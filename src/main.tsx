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
  History,
  Calculator,
  Bookmark,
  Menu,
  X,
} from "lucide-react";
import { route, routes } from "./routes";
import { pensionOptions } from "./pensionOptions";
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
const icons = [
  History,
  FileChartColumn,
  Calculator,
  Users,
  ReceiptText,
  Wallet,
  Banknote,
];
function App() {
  const { pathname, key } = useLocation(),
    active = routes.find((r) => r.path === pathname);
  const activeGroup = pensionOptions.find((group) =>
    group.options.some(([, id]) => id === active?.id),
  )?.title;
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
    toggle(activeGroup || "");
    window.scrollTo(0, 0);
    document.title = (active?.title || "Overview") + " | MMP";
  }, [pathname, active, activeGroup]);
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
        <nav aria-label="Pension screens">
          <Link to="/" className={!active ? "current" : ""}>
            <House />
            Overview
          </Link>
          <div className="caption">Pension operations</div>
          {pensionOptions.map(({ title, options }, i) => {
            const Icon = icons[i];
            return (
              <div key={title}>
                <button
                  className={activeGroup === title ? "current" : ""}
                  aria-expanded={open === title}
                  onClick={() => toggle(open === title ? "" : title)}
                >
                  <Icon />
                  {title}
                  <ChevronRight className="caret" />
                </button>
                {open === title && (
                  <div className="sub">
                    {options.map(([, id]) => {
                      const screen = route(id);
                      return (
                        <Link
                          key={id}
                          to={screen.path}
                          aria-current={id === active?.id ? "page" : undefined}
                          onClick={() => slide(false)}
                        >
                          {screen.title}
                        </Link>
                      );
                    })}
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
                <span>{activeGroup}</span>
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
