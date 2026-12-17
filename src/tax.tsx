import { Actions, Fields, Panel } from "./forms";
import { Records, Related } from "./records";
import { Audit } from "./demand";
function Tax() {
  return (
    <>
      <Panel title="Tax period">
        <Fields items="Effective date:date|End date:date|Gross amount:read|Taxable gross amount:read" />
      </Panel>
      <Panel title="Federal withholding" half>
        <Fields items="Federal allowance:number|Federal tax amount:number|Federal additional amount:number|Total federal tax:read|Federal marital status:select|Calculate federal tax:check" />
      </Panel>
      <Panel title="State withholding" half>
        <Fields items="State allowance:number|State tax amount:number|State additional amount:number|Total state tax:read|State marital status:select" />
      </Panel>
      <Audit />
      <Actions labels="Delete|Cancel|Calc|Review" />
    </>
  );
}
function W4P() {
  return (
    <>
      <Panel title="Recipient information">
        <Fields
          layout="recipient"
          items="SSN:password|RPN|Name|Tax year:year|Gross earnings:number|Filing status:select"
        />
      </Panel>
      <Panel half title="Jobs and pensions">
        <Fields items="Income from jobs:number|Income from pensions:number|Step 2 total:read" />
      </Panel>
      <Panel half title="Dependents and credits">
        <Fields items="Children under 17:number|Other dependents:number|Other credits:number|Step 3 total:read" />
      </Panel>
      <Panel title="Adjustments and withholding">
        <Fields items="Other income:number|Deductions:number|Extra withholding:number|Federal tax amount:read|Calculate federal tax:check" />
      </Panel>
      <Actions labels="Delete|Cancel|Calc|Review" />
    </>
  );
}
export const tax = {
  Tax,
  TaxList: () => (
    <>
      <Records title="Withholding records" target="Tax" />
      <Related ids={["Tax"]} />
    </>
  ),
  W4PForm: W4P,
  W4PSearch: () => (
    <Records title="Find a W-4P record" search year target="W4PForm" />
  ),
};
