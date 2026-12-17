import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Context } from "./forms";
import { IconButton, Dialog, Button } from "./ui";
import { Report } from "./records";
import { ReportTable } from "./Preview";
import { pages } from "./pages";
import { Offline, service, type Values, type Outcome } from "./services";
import { route, type Id } from "./routes";

export function Work({ id }: { id: Id }) {
  const [values, update] = useState<Values>({}),
    [confirmPrint, setConfirmPrint] = useState(false),
    [confirm, ask] = useState(""),
    [outcome, show] = useState<Outcome>(),
    [error, say] = useState(""),
    [revision, refresh] = useState(0),
    [busy, wait] = useState(false);
  const nav = useNavigate(),
    selected = useLocation().state?.record,
    sample = service.demo?.context(id, selected),
    record: string | undefined = sample?.key ?? selected,
    info = route(id),
    Page = info.report ? Report : pages[id];
  const [state, status] = useState(record ? "loading" : "ready");
  useEffect(() => {
    if (!record) return;
    let active = true;
    status("loading");
    service.detail(id, record).then(
      (data) => {
        if (active) {
          update(data);
          status("ready");
        }
      },
      () => {
        if (active) status("failed");
      },
    );
    return () => {
      active = false;
    };
  }, [id, record]);
  const back = () => (window.history.state?.idx > 0 ? nav(-1) : nav("/"));
  function follow(result: Outcome) {
    if (result.next)
      nav(route(result.next).path, {
        state: { record: result.record ?? record },
        replace: result.deleted,
      });
  }
  function dismiss() {
    show(undefined);
    say("");
    if (outcome?.deleted) follow(outcome);
  }
  async function execute(action: string, selectedKey?: string) {
    ask("");
    wait(true);
    say("");
    show(undefined);
    try {
      const result = await service.command(
        id,
        action,
        values,
        selectedKey ?? record,
      );
      setConfirmPrint(result?.requestPrintConfirmation === true);
      if (result?.values) update((old) => ({ ...old, ...result.values }));
      if (result?.message || result?.preview) show(result);
      else if (result?.next) follow(result);
      if (["Save", "Submit"].includes(action) && result?.message)
        refresh((x) => x + 1);
    } catch (error) {
      say(
        error instanceof Offline
          ? action + " is currently unavailable. No changes were made."
          : "The result could not be confirmed. Check the record before retrying.",
      );
    } finally {
      wait(false);
    }
  }
  const run = (action: string, selectedKey?: string) =>
    ["Delete", "Archive"].includes(action) ||
    (service.demo && action === "Review")
      ? ask(action)
      : void execute(action, selectedKey);
  return (
    <Context.Provider
      value={{
        id,
        values,
        record,
        confirmPrint,
        set: (k, v) => update((old) => ({ ...old, [k]: v })),
        reset: () => update({}),
        back,
        run,
      }}
    >
      <div className="pageTitle">
        <IconButton label="Back" icon={ArrowLeft} onClick={back} />
        <h1>{info.title}</h1>
        {sample && <span className="sampleContext">{sample.label}</span>}
      </div>
      {state === "loading" ? (
        <p role="status">Loading record…</p>
      ) : state === "failed" ? (
        <p role="alert">
          {sample
            ? "This sample record has been removed. Select another record or reset the demo."
            : "Record unavailable."}
        </p>
      ) : (
        Page && <Page key={revision} />
      )}
      {!info.report && !sample && (
        <small className="offline">
          Offline preview · Record services and processing are unavailable.
        </small>
      )}
      {confirm && (
        <Dialog title={confirm} close={() => ask("")}>
          <p>
            {confirm === "Delete"
              ? "Delete the selected record?"
              : confirm === "Review"
                ? "Save these changes in the current demo session?"
                : "Archive the year-end records?"}
          </p>
          <div className="actions">
            <Button onClick={() => ask("")}>Cancel</Button>
            <Button
              variant={confirm === "Review" ? "primary" : "danger"}
              onClick={() => execute(confirm)}
            >
              {confirm === "Review" ? "Save" : confirm}
            </Button>
          </div>
        </Dialog>
      )}
      {(error || outcome || busy) && (
        <Dialog
          title={
            busy
              ? "Processing"
              : error
                ? "Service unavailable"
                : sample
                  ? "Demo result"
                  : "Result"
          }
          close={dismiss}
        >
          {(error || outcome?.message || busy) && (
            <p role="status">{error || outcome?.message || "Please wait…"}</p>
          )}
          {outcome?.preview && <ReportTable data={outcome.preview} />}
          {!busy && (
            <div className="actions">
              {!outcome?.deleted && <Button onClick={dismiss}>OK</Button>}
              {outcome?.next && (
                <Button variant="primary" onClick={() => follow(outcome)}>
                  {route(outcome.next).title}
                </Button>
              )}
            </div>
          )}
        </Dialog>
      )}
    </Context.Provider>
  );
}
