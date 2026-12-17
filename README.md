# MMP

React and TypeScript frontend for Pension Operations. The BankCo overview links to real tasks. The green demo has 48 active Pension Operations screens. Tax and Year-End routes are disabled.

**Demo data is enabled by default.** No authenticated .NET service or Web Forms code-behind was available in this workspace. Use fictional inputs only. Edits are stored in browser session storage and downloaded files remain on the computer.

## Try the demo

The header's **Demo data** menu lets you switch between 18 fictional recipients, inspect recent simulated actions and reset the dataset. To start over choose **Reset demo** then **Restore records**. This resets demo state in the current tab and returns to the overview. It leaves navigation bookmarks alone. Saved edits normally survive a refresh. Unsaved form changes are discarded on navigation.

| Workflow | Try this |
|---|---|
| Benefits | Search for Eleanor in Beneficiary Search. Select the member to see Martin Hayes. Add a fictional beneficiary and save. In Adjudication 40B try Quote and open the sample breakdown. |
| Payments | Search for Reed in Payment Inquiry. Export the filtered rows or select a recipient. Open a monthly payment, enter an activity date, select Reissue and submit. Check Payment Details and history. |
| Checks | Use Check Menu to open Check Extraction. Choose Mid-Month, enter 102026, extract and follow the link to Check Proofs. Open Proof List and export its sample CSV. |
| Demand checks | Choose a record in Demand Check Maintenance, change its status and save. Inspect the linked totals and edit a deduction. |

The demo includes monthly payments for 2026, work history and eight sample report viewers. Search results load on entry. Sample reports, bank details and tax fields are illustrative. CSV export downloads the filtered results across all pages. No file is sent to a bank, printer or tax authority.

## Data source and replacement

- `src/services.ts` exposes the shared `PensionService` interface and selects the adapter during initialization. `src/mock/` contains the cohort and session store in `data.ts`, form data in `details.ts`, lists in `tables.ts`, sample outputs in `reports.ts` and command handling in `service.ts`. Components do not import the fixture files.
- Demo data loads when `VITE_DATA_SOURCE` is unset or equals `demo`. Set `VITE_DATA_SOURCE=offline` in `.env.local` and restart Vite or rebuild to exclude demo records and restore the unavailable service. Other unrecognized modes also stay offline. Vite embeds this choice at build time.
- For integration implement an authenticated adapter matching `PensionService`, add an explicit API branch in `initialize()`, and build with that mode. Omit the optional demo controls. Map the UI field names, record keys, lookup lists, navigation outcomes and report responses to verified server contracts. Never fall back to demo records on an API error.
- The mock uses the session key `mmp.demo.v1` and falls back to memory if browser storage is blocked. No demo data is written to a server. Local actions exercise screen states. Quotes and tax calculations use preset examples. Changing inputs does not run financial rules. Sample reports and check batches use representative rows and do not implement every filter, approval dependency or downstream posting effect.

## Deploy on Vercel

Import OneSmarterInc/MMP_UI_Green using main and the repository root. The included vercel.json builds the Vite app and serves dist with client-side routing. Leave VITE_DATA_SOURCE unset for the static demo.

## Run locally

Use Node.js 24 with npm. In PowerShell run the following from the project folder. Skip installation if dependencies are already present.

```powershell
Set-Location D:\MMP_Frontend
npm.cmd ci
npm.cmd run dev
```

Open the local address Vite prints, normally [localhost on port 5173](http://localhost:5173). The left navigation groups all 48 workbook options, including report previews. On a narrow display choose **Open menu**. Use Ctrl+K to find a task. Click a bookmark to keep a shortcut in this browser. Press Ctrl+C to stop the server.

## Build and verify

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run preview
```

The build runs TypeScript checks and produces `dist/`. The test suite launches installed Microsoft Edge through Playwright Core. Set `$env:MMP_BROWSER = "chrome"` to use installed Chrome instead. Run the build before the tests. For a single batch run `node tests/review.mjs 3` with a number from 1 to 7. Production hosting must serve only the build output and fall back to `index.html` for client routes. Keep the analysis directory and test files private.

The full build and test suite passed locally with Edge and Node 24. Vite reported two ignored React Router module directives during bundling.

- `tests/review.mjs` opens the built overview and all 48 active routes, checks desktop and narrow layouts, and exercises representative controls and report viewers. Screenshots go to `.test-output/`.
- `tests/records.mjs` uses the same demo adapter in an isolated Edge context. It covers search, sorting, pagination, record selection, save, refresh, delete, payment activity, CSV export, beneficiaries, demand checks, proof reports, recipient switching and reset. Run the tests against a demo build.

## Integration work remaining

`src/routes.ts` and `src/pages.ts` register the screens. `src/Work.tsx`, `src/forms.tsx`, `src/records.tsx`, `src/menu.tsx` and `src/ui.tsx` supply shared behavior. Feature files define the layouts. `src/services.ts` defines a frontend boundary for detail, query, command and report calls. The separate offline adapter rejects requests when demo mode is disabled. Display labels and string-valued form state are internal to this preview and require mapping to verified contracts.

1. Inspect the running .NET application, code-behind, existing endpoints, session and authorization behavior. Verify server-side record access, role-dependent navigation, masking, auditing and validation before enabling data access. The browser must communicate only with the authenticated .NET API. No direct database access or schema changes were made.
2. Bind member and recipient context, record identifiers, lookups, detail fields, search keys, grid columns, paging, report parameters and message responses. Verify row destinations and related links against actual handlers. Preserve identifier formatting, nulls, dates and decimal precision.
3. Reuse validated server methods for adjudication, calculation, tax, review, save, deletion and payment changes. Confirm print and posting boundaries, job status, retries and confirmation conditions for checks, demand checks, proofs, positive pay and year-end processing. Add authenticated report, export and file delivery.
4. Replace the offline adapter and preview notices alongside verified success, validation, error and session states. Run parity tests with authorized non-production data. Verify conditional controls, read-only rules and server defaults per screen.


## Decisions awaiting confirmation

The overview uses shortcuts in place of metrics. Related links provide access to supporting screens without executing jobs. The report generator retains a neutral Value label until its meaning is verified. The ambiguous Check Master field `txtPCMAN` is omitted pending a reliable label. Confirm W-4P federal tax checkbox polarity, Check Master dialog triggers, report destinations, lookups and field editability against the running application. The static references cannot establish complete workflow parity.
