import { MenuPanel } from "./menu";
import { Related } from "./records";
import { Actions, Panel, Field, Fields, Choices, useWork } from "./forms";
import { Button } from "./ui";
function Menu() {
  return (
    <>
      <MenuPanel
        title="1099-R operations"
        half={false}
        entries={[
          ["Extract", "1099Extraction"],
          ["Reports", "EOYReports"],
          ["Print", "1099Print"],
          ["Generate", "1099Gen"],
          ["Archive"],
        ]}
      />
      <Actions labels="Close" />
    </>
  );
}
function Extract() {
  return (
    <Panel title="Extraction options">
      <Fields items="Plan:read|Tax year:year" />
      <div className="optionRow">
        <Choices
          title="Sort by"
          options={["Recipient name", "Recipient SSN"]}
        />
        <Field label="Print report" kind="check" />
      </div>
      <Actions labels="Cancel|Extract" />
    </Panel>
  );
}
function Reports() {
  const { run } = useWork();
  return (
    <>
      {["1099 Register", "Payment History", "FIRE Summary"].map((title) => (
        <Panel title={title} key={title}>
          <div className="filters">
            {title === "Payment History" ? (
              <>
                <Field label="From date" kind="date" />
                <Field label="To date" kind="date" />
              </>
            ) : (
              <Field name={title + " year"} label="Tax year" kind="year" />
            )}
            <Button
              variant="primary"
              aria-description={title}
              onClick={() => run("Print " + title)}
            >
              Print
            </Button>
          </div>
        </Panel>
      ))}
      <Related
        ids={[
          "1099RegisterSUB",
          "PaymentHistoryReportSUB",
          "1099FireListingSUB",
        ]}
      />
    </>
  );
}
function Print() {
  const { confirmPrint } = useWork();
  return (
    <>
      {!confirmPrint ? (
        <Panel title="Print options">
          <Fields items="Plan:read|Tax year:year" />
          <Actions labels="Cancel|Print" />
        </Panel>
      ) : (
        <Panel title="Print confirmation">
          <Choices
            title="Did the forms print successfully?"
            options={["Yes", "No"]}
          />
          <Actions labels="Submit" />
        </Panel>
      )}
      <Related ids={["1099RSub"]} />
    </>
  );
}
export const yearEnd = {
  EOYMenu: Menu,
  EOYReports: Reports,
  "1099Extraction": Extract,
  "1099Print": Print,
  "1099Gen": () => (
    <Panel title="1099-R output">
      <Fields layout="file" items="Tax year:year|File name" />
      <Actions labels="Cancel|Generate" />
    </Panel>
  ),
};
