# Guide for coding agents

This repo is a demo client of the Kick Platform API. Read this before making
changes — it captures the non-obvious decisions and gotchas.

## Commands

All commands run from the repo root; a single `npm install` covers all
workspaces.

| Command             | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `npm install`       | Install all workspaces (npm workspaces monorepo)          |
| `npm run dev`       | Backend (tsx watch, :4001) + frontend (Vite, :5173)       |
| `npm run typecheck` | `tsc --noEmit` in every workspace — the main quality gate |
| `npm run build`     | Production build of the frontend (includes typecheck)     |
| `npm run format`    | Prettier over the whole repo                              |

There is no test harness or eslint yet; keep `typecheck`, `build`, and
`format:check` green.

## CI

`.github/workflows/typecheck.yml` runs `npm ci && npm run typecheck` on every
pull request and on pushes to `main`. It is the only automated gate, so a PR
that does not typecheck will fail CI.

## Environment

- `KICK_PLATFORM_API_TOKEN` (required): a `kick_org_...` organization access
  token. In Cursor Cloud Agent environments it is injected as a secret env
  var; locally it can go in `.env` at the repo root (see `.env.example`).
  The backend exits at startup if it is missing and warns if it does not look
  like a `kick_org_...` token.
- `KICK_API_BASE_URL` (default `https://use-dev.kick.co/api`).
- **Gotcha:** the Kick backend serves everything under an `api` global prefix.
  The Platform API therefore lives at `https://use-dev.kick.co/api/platform/v1/...`
  — hitting `/platform/v1/...` without `/api` returns the SPA's index.html
  with status 200.
- Auth is `Authorization: Bearer <token>`. Only the backend ever holds the
  token; never expose it to frontend code.
- `PLAID_CLIENT_ID` / `PLAID_SECRET` (optional, plus `PLAID_ENV` and
  `PLAID_PRODUCTS`): the demo's own Plaid credentials for the Link flow. They
  are optional by design — `config.plaid` is `null` without them and only the
  Link flow switches off, so never make them `requireEnv`.
- `KICK_WEBHOOK_SIGNING_SECRET` (optional): the `whsec_...` secret of a webhook
  endpoint registered in Kick's webhooks portal. Optional for the same reason —
  without it deliveries are logged unverified instead of refused.

## Architecture

One vendored ts-rest contract mirroring the Platform API, used on both hops,
plus small demo-only contracts for the Plaid Link and accounting-migration
flows:

- `shared/src/contracts/platform.contract.ts` mirrors the upstream contract
  paths exactly (`/platform/v1/organization`, `/platform/v1/workspaces`,
  `/platform/v1/entities`, `/platform/v1/plaid-connections`,
  `/platform/v1/stripe-connections`,
  `/platform/v1/workspaces/:workspaceId/transactions`,
  `/platform/v1/financial-accounts`, `/platform/v1/bank-reconciliations`,
  `/platform/v1/entities/:entityId/chart-of-accounts`,
  `/platform/v1/entities/:entityId/account-groups`,
  `/platform/v1/entities/:entityId/opening-balances`,
  `/platform/v1/entities/:entityId/accounting-migration`,
  `/platform/v1/entities/:entityId/journal-entries`,
  `/platform/v1/entities/:entityId/reports/*`, `/platform/v1/locks`,
  `/platform/v1/workspaces/:workspaceId/tasks`,
  `/platform/v1/workspaces/:workspaceId/task-groups`,
  `/platform/v1/workspaces/:workspaceId/counterparties`,
  `/platform/v1/workspaces/:workspaceId/catalog-items`,
  `/platform/v1/workspaces/:workspaceId/invoices`).
- The backend consumes it twice: `initClient` against Kick
  (`backend/src/kick-client.ts`) and `initServer`/`createExpressEndpoints`
  mounted under `/api` (`backend/src/router.ts`, `backend/src/index.ts`), so
  the BFF exposes byte-identical paths under `http://localhost:4001/api`.
- The frontend uses `initClient` with `baseUrl: "/api"`
  (`frontend/src/api/platform.ts`); the Vite dev server proxies `/api` to the
  backend (`frontend/vite.config.ts`, override target with `BACKEND_URL`, e.g.
  `http://host.docker.internal:4001` when running inside Docker).
- Handlers are pure pass-through. Declared upstream errors
  (400/401/403/404/409/422/429) are forwarded verbatim; anything undeclared becomes
  a 502 via `UpstreamError`. Deleting a Plaid connection, updating a
  transaction dated on or before the entity's lock date, deleting an account
  that has journal entries, a blocked account merge, the accounting-migration
  routes (a second migration, or triggering rule generation twice), a
  financial-account date change blocked by reconciliations or an opening
  balance, deleting a financial account that manual journal entries post to,
  deleting an opening balance once its bank account is reconciled, two
  concurrent opening balance writes to the same account, a blocked
  counterparty create, update, delete or merge, a catalog item write with a
  taken name or a refused price batch, deleting a catalog item used on
  invoices, and an invoice dated in a locked period answer 409 today;
  preparing categorization and generating migration transaction rules for an
  ineligible workspace answer 422, and writes on a workspace on the
  Read-only plan answer 403, as do catalog items and invoices on a plan
  without invoicing and bank reconciliations on a plan without
  reconciliation. The contract declares the same error superset
  on every route. The invoice `send` route alone also declares 503 (Kick
  couldn't run its outbound email check); its handler relays that itself,
  because widening `forwardUpstreamError` to 503 would break the typing of
  every other route.
  Two kinds of 409 body are richer than plain `{ message }`: the account
  merge's carries structured blockers, and the counterparty writes' carries a
  `reason`. Their handlers go through `forwardConflictOrUpstreamError` with
  the route's conflict schema instead of `forwardUpstreamError`, which would
  flatten the body, and the frontend reads the counterparty `reason` off a
  `CounterpartyConflictError`. Kick
  answers a malformed request with a ts-rest validation envelope
  rather than `{ message }`, so `forwardUpstreamError` unwraps that into a
  readable 400 — without it a plain "startDate must be on or before endDate"
  reaches the caller as an opaque 502.
- The BFF runs with `responseValidation: true`, so response bodies are parsed
  through the contract schemas before leaving the backend. Any Kick-internal
  fields the upstream API may include are deliberately not modeled in
  `shared/` and get stripped — keep it that way and do not surface
  Kick-internal concepts in this demo.
- Two contracts are **not** mirrors:
  `shared/src/contracts/plaid-link.contract.ts`
  (`/demo/v1/plaid-link/{config,link-token,connections}`, implemented in
  `backend/src/plaid-link-router.ts`) and
  `shared/src/contracts/accounting-migration.contract.ts`
  (`/demo/v1/accounting-migration/run`, implemented in
  `backend/src/accounting-migration-router.ts` — see
  [The accounting migration flow](#the-accounting-migration-flow)). Keep
  demo-only routes under `/demo/` and out of `platform.contract.ts` so the
  mirror stays a mirror.
- Two routes have no contract at all. The webhook receiver
  (`backend/src/webhook-router.ts`, mounted at `/api/demo/v1/webhooks`) is
  one — see [Receiving webhooks](#receiving-webhooks). The invoice PDF relay
  (`backend/src/invoice-pdf-router.ts`) is the other: it serves upstream's
  `downloadPdf` at the mirrored
  `/api/platform/v1/workspaces/:workspaceId/invoices/:invoiceId/pdf`, but
  outside `platform.contract.ts`, because the ts-rest fetch client decodes
  any non-JSON body as text and would corrupt the PDF bytes. It relays
  `Content-Type` and `Content-Disposition` on a PDF and sends any other
  answer through `forwardUpstreamError`. The frontend
  (`downloadInvoicePdf`) calls it with plain `fetch` for the same reason.

## The Plaid Link flow

Minting a Plaid `processor_token` is the partner's job, not Kick's, so the demo
owns the whole flow:

1. Browser asks the BFF for a link token (`/link/token/create`, filtered to USD
   depository/credit/loan accounts).
2. Plaid Link runs in the browser and returns a public token.
3. The BFF exchanges it (`/item/public_token/exchange`), resolves the account
   details — id, type, subtype, name and number mask — (from Link metadata, or
   by reading the Item when Account Select is off) and the institution id
   (from Link metadata, or by reading the Item when Link reported none), and
   calls `/processor/token/create` with `processor: "kick"` — `kick` is a
   registered Plaid processor.
4. The BFF posts only the processor token — plus the required `institutionId`,
   `accountId` and `accountType` and the optional `accountSubtype`,
   `accountName` and `accountNumberMask` — to
   `POST /platform/v1/plaid-connections`. Kick makes no Plaid account call at
   creation time: the account is created from these declared fields.

Invariants worth preserving: the Plaid access token never leaves the backend,
the browser only ever holds a link token, and Kick only ever receives a
processor token. Plaid SDK rejections are unwrapped by `toPlaidRequestError`
into a readable 400 — without it the caller only sees "Request failed with
status code 400".

## Stripe connections: account id by hand, no Stripe flow

Unlike Plaid, the demo has **no Stripe auth or onboarding flow** for now. It
holds no Stripe credentials, has no Stripe SDK and no `/demo/v1/stripe-*`
routes, and never lists or creates accounts on a Stripe platform. The
"Connect Stripe account" form on the Financial accounts tab takes an existing
`acct_...` id typed in by hand and posts it, with the entity, to
`POST /platform/v1/stripe-connections` unchanged.

That is all the Platform API needs: the partner connects an account of its
**own Stripe platform** by id, and Kick reads it with the Stripe API key
stored in the organization's API settings in the Kick app — there is no OAuth
grant. The key cannot be set through the Platform API, so storing it is a
manual prerequisite; until then `create` answers 400 with Kick's message,
which the BFF forwards verbatim.

## The accounting migration flow

The Platform API has no single "migrate historical books" call: the partner
starts a migration, pushes historical journal entries, then triggers rule
generation. `POST /api/demo/v1/accounting-migration/run`
(`backend/src/accounting-migration-router.ts`) chains the three upstream calls
so the Migration tab's form makes one request:

1. `POST /platform/v1/entities/:entityId/accounting-migration` — while the
   migration is open, Kick pauses automatic transaction enrichment. A 409 here
   is ambiguous (migration already exists, or the entity has opening
   balances), so the handler reads the resource: an existing migration is
   reused — that is what makes a retry after a partial failure work — and
   otherwise the original 409 is forwarded.
2. `POST .../journal-entries/bulk` — atomic upstream, so a validation failure
   creates nothing and leaves only the reusable migration behind.
3. `POST .../accounting-migration/generate-transaction-rules` — queues rule
   generation and answers 202; the migration's `enrichmentRulesSeededAt` flips
   when it finishes, and the frontend polls the mirrored `get` until then.
   Only cash-ledger lines on income/expense accounts dated in the year before
   the entity's bookkeeping start date feed generation, which is why the form
   defaults its dates to the day before that and clamps them with `max`.

The form deliberately does not expose free-form multi-line entries: each row is
one balanced two-line journal entry (debit account, credit account, amount), so
an unbalanced payload is unrepresentable. The line `description` is what rule
generation clusters on — it goes on both lines, plus the entry `memo`.

## Receiving webhooks

`POST /api/demo/v1/webhooks/kick` logs the delivery and does nothing else: no
persistence, no invalidation of a query cache, no refetch of the resource the
event is about. Keep it that way unless the demo grows a story for what a
partner should do with an event; "received something, printed it" is the whole
point of the surface today.

Three constraints hold it together:

1. **It is mounted before `express.json()`** in `backend/src/index.ts`. Kick
   signs the raw request bytes, and the global JSON parser would consume the
   stream before `express.raw()` ever saw it. Adding middleware above it in
   `index.ts` is fine; moving the JSON parser back to the top is not.
2. **It is not a ts-rest route.** Validating the body against a contract would
   reject an event Kick adds later, which is the opposite of logging whatever
   arrives. Deliveries for an event the demo does not vendor are logged as
   `<event> (unknown to this demo)`, bodies that are not an envelope as
   `unrecognized payload`, and both are answered `200`.
3. **Every delivery is wrapped in an envelope**,
   `{ event, version, occurredAt, payload }`, so `identifyKickWebhookEvent` in
   `shared/src/schemas/webhook-event.schema.ts` names an event by its `event`
   field and then checks `payload` against the vendored schema. `version`
   versions the envelope, not a single event. Adding a new event means
   vendoring its payload schema there and listing it in `KICK_WEBHOOK_EVENTS`.
   Every event upstream defines today is vendored: the Plaid connection
   disconnected/reconnected pair, `entity.lock_date.changed`, the four
   `financial_account.*` events and the five `task.*` events, which are
   batched (`{ workspaceId, tasks: [...] }`, up to 100 tasks per delivery).

Signature verification uses the `svix` package with
`KICK_WEBHOOK_SIGNING_SECRET`, per-endpoint and rotatable in Kick's portal.
Deliveries that fail it are answered `400` — the only non-2xx here, since a
non-2xx just makes Svix retry.

## Source of truth for the API

The Platform API itself is the source of truth; `shared/` is a hand-maintained
mirror of it and can drift.

The schemas here describe the **wire** shapes — the JSON that actually crosses
the network, e.g. an entity's `id` as a string and timestamps as ISO strings.
When the Platform API changes, update `shared/` to match.

Enums are vendored as `as const` arrays fed to `z.enum`, which means a value
Kick adds upstream fails the BFF's response validation until it is copied here.
That is the trade for catching drift early; the enums to watch are the account
types and classes in `chart-of-accounts.schema.ts`, the report section enums
in `report.schema.ts`, and the workspace plans in `workspace.schema.ts`
(`WORKSPACE_PLANS`, upstream's `PLATFORM_ASSIGNABLE_PLANS`: Kick filters
workspaces on any other plan out of the surface, so reads and writes share one
list — which of those the organization can actually use comes off the wire as
`allowedPlans` on `GET /platform/v1/organization`, and that list is what every
plan picker offers). `JOURNAL_ENTRY_SOURCE_TYPES` in `report.schema.ts` and
`ACCOUNT_MERGE_BLOCKER_CODES` in `chart-of-accounts.schema.ts` grow with new
accounting features (fixed assets, payroll).

Drift cuts the other way too, and more quietly: an extra value here only breaks
once something writes it. `ACCOUNT_TYPES` carried two types Kick does not have
while the chart was read-only, which went unnoticed until they reached a create
form. `ACCOUNT_TYPE_CLASSES` alongside it is the one piece of derived knowledge
vendored rather than read off the wire — Kick derives an account's class from
its type and never accepts it on a write, so a form offering types has to know
the rollup to group them. The financial account types, sources, sync statuses
and sync error codes in `financial-account.schema.ts` are enums to watch as
well — the source list grows whenever Kick adds an integration, and the error
codes whenever a provider gains a new way to break. `TASK_TYPES` in
`task.schema.ts` is the fastest-moving of them all — Kick adds a task type
with most new task-producing features — with `TASK_STATUSES` next to it. In
`counterparty.schema.ts`, `COUNTERPARTY_SOURCES` grows with Kick's
integrations like the financial account sources, and
`COUNTERPARTY_CONFLICT_REASONS` with every new way a counterparty write can
be blocked; `FEDERAL_TAX_CLASSIFICATIONS` is steadier. `INVOICE_SOURCES` in
`invoice.schema.ts` and `CATALOG_ITEM_SOURCES` in `catalog-item.schema.ts`
grow with Kick's invoicing integrations the same way, and
`INVOICE_EMAIL_STATUSES` in `invoice-email.schema.ts` with Kick's outbound
email checks. `invoice.schema.ts` also
vendors derived knowledge, like `ACCOUNT_TYPE_CLASSES`:
`INVOICE_STATUS_TRANSITIONS`, `PROVIDER_OWNED_INVOICE_SOURCES`,
`DELETABLE_INVOICE_SOURCES` and `SENDABLE_INVOICE_STATUSES` copy the rules
the upstream `update`, `delete` and `send` descriptions state in prose, so
the invoice page only offers writes Kick accepts. Re-read those descriptions when the invoice contract changes.

## Vendored resources and deliberate gaps

Twenty resources are vendored: the organization, workspaces, entities, Plaid
connections, Stripe connections, financial accounts, bank reconciliations,
transactions, the chart of accounts, account
groups, opening balances, counterparties, catalog items, invoices, locks,
tasks, task groups, accounting migrations, journal entries and reports. Some upstream routes are
intentionally left out:

- Workspaces: `list`, `create`, `get` and `update`. `create` requires a `plan`
  and takes an optional `timezone`, frozen afterwards. `update` takes an
  optional `plan` and an optional `metadata` (the "at least one" refine is
  left off like the other top-level refines); changing the plan requires the
  organization to own the workspace billing and takes effect immediately, and
  `metadata` is a client-owned JSON object of at most 1 KB that replaces the
  stored one. The UI only ever changes the plan. The upstream `delete`
  (permanent, with everything in the workspace) is deliberately not vendored:
  too destructive for a demo surface.
- Entities: `list`, `create`, `get` and `update`. The wire shape carries the
  profile (`description`, `website`, `industries`, `industryOther`), a US
  `address`, a read-only `logoUrl` and client-owned `metadata`; `update`
  touches only the fields sent and is vendored for parity and curl use — the
  UI has no profile editor. The upstream `delete` (permanent, with every
  account, transaction and document of the entity) is not vendored, for the
  same reason as the workspace one.
- Financial accounts: the whole upstream surface — `list`, `update`, `move`
  and `delete`; there is no upstream `get`. They sit under
  `/platform/v1/financial-accounts`: `list` names its workspace in a required
  `workspaceId` query param and the other routes address the account by its
  uuid alone. They cover every source
  (integrations, file imports, manual), not just the Plaid connections the
  partner created. The read-only sync fields (`transactionsSyncedAt`,
  `balanceSyncedAt`, `syncStatus`, `syncErrorCode`) are rolled up by Kick
  across every connection feeding the account — `healthy` while any one of
  them syncs — so the UI shows them as reported rather than deriving anything
  per connection. `update` takes only `name` and the two bookkeeping dates
  (null clears one), and changing a date regenerates the account's journal
  entries — 400 out of range, 409 when reconciliations or an opening balance
  block it. `move` stays inside the workspace, keeps the bookkeeping dates and
  is a no-op onto the current entity. `delete` is permanent, takes the
  transactions (and an emptied integration connection) with it, and answers
  409 when manual journal entries post to the account unless
  `forceDeletion=true`, which the UI offers only after that 409. A move or a
  delete changes what other tabs read, so the row invalidates the
  transactions, chart-of-accounts, journal-entry and report queries too.
- Bank reconciliations: the whole upstream surface, `list` and `get`, which
  is read-only (kickapp/kick#20726; until that is deployed both answer 404).
  Like financial accounts they sit under `/platform/v1/bank-reconciliations`:
  `list` names its workspace in a required `workspaceId` query param, with
  optional `entityIds` and `financialAccountIds` (an id outside the workspace
  answers 400), and `get` addresses one reconciliation by its uuid. A row is
  one reconciled statement period and references its account by uuid only,
  so the tab resolves names through `useWorkspaceFinancialAccounts`, which
  walks the whole financial-account listing under a key the financial
  account writes already invalidate. `get` is the only route carrying
  `balances`, so unlike transactions or the chart of accounts the detail page
  calls it rather than reusing the listing row. `bookBalance` reads the
  cash-basis ledger only (consistent with [Cash basis only](#cash-basis-only))
  and is null, with `adjustments`, when the account maps to no ledger line.
  Checks dated within the period count in both `outstandingChecks` and
  `unreconciledTransactions`, so the page derives no difference from them.
- Transactions: `list` and `update`. The upstream `get` is not vendored — the
  listing already carries the whole row, and its `ids` filter is how the task
  page fetches the transactions a task covers. The other list filters
  (`entityIds`, `accountIds`, `accrualAccountIds`, `classIds`, amounts,
  `status`, `types`, `direction`, the reviewed/unreviewed fields) and the
  `reviews`/`pairedTransfer` relations on both routes are vendored for parity
  and curl use; the UI only filters by date. Every transaction carries a
  `counterpartyId`, and the UI always asks for `relations=counterparty` so
  the name comes with the row. Kick reads a counterparty the counterparties
  routes would not show as null, so `counterpartyId` can be null on a
  transaction that has one in the Kick app. The Transactions tab edits it
  inline: `update` with `counterpartyId` assigns one, `null` removes it. The
  picker searches the counterparty listing, which leaves disabled rows out,
  because Kick refuses to assign those (400). A transaction matched to a bill
  or invoice answers 400 too, and a locked one 409; the cell shows Kick's
  message. Descriptions come in three fields: `bankDescription` from the
  provider, an optional `overrideDescription`, and `description` (the
  override when set, otherwise the bank one), which is what the UI shows.
  The Description cell edits the override inline, and `null` (or an empty
  string, which Kick trims to nothing) clears it. On a line of a split
  transaction `overrideDescription` is the line's label, edited only in
  Kick, and writing it answers 400; the wire shape has no split flag, so the
  edit is offered on every row and Kick's message explains a refusal.
- Chart of accounts: everything except `get`, for the same reason as
  transactions — the listing already carries the whole row. Note the asymmetry
  in the write surface: `update` renames and/or moves the account into an
  account group of the same type via `groupId` (type, class and code are fixed
  on creation), `disable`/`enable` archive and restore, `delete`
  is permanent but answers 409 once the account has journal entries, and
  `merge` folds one account into another and deletes the source. The wire
  shape carries no flag for which accounts refuse which write (or which pairs
  can merge), so the UI offers everything and surfaces Kick's message when it
  declines — for a blocked merge that message is built from the 409's
  structured `blockers`. `prepareCategorization` queues the mapping of Kick's
  built-in categories onto a custom chart (202, no body, asynchronous and safe
  to repeat) and answers 422 for an entity on the standard chart. The entity
  wire shape carries no chart-setup flag either, so the button is offered for
  every entity and the 422 message explains a refusal.
- Account groups: everything except `get`, again because the listing carries
  the whole row. A group's type is fixed on creation — `update` renames and/or
  re-parents (null re-roots at the top level) — and `delete` lifts the group's
  accounts and child groups to its parent, so it never answers 409. Group
  membership is not written here: it is the `groupId` field on the account,
  written through the chart-of-accounts `create`/`update` routes.
- Opening balances: the full upstream surface (`list`, `get`, `set`,
  `setAdjustment`, `deleteAdjustment`, `delete`, `bulkSet`). They are keyed by
  account uuid, and each account has two independent parts. Each `set*` route
  replaces one part and leaves the other alone. `delete` removes both parts,
  while `deleteAdjustment` keeps the main one. The listing only carries
  accounts that have at least one part, so the Opening balances tab joins it
  onto the chart instead of calling `get`, which is kept for parity and curl
  use. The upstream bulk refines (an item with neither part, an account listed
  twice) are left off the vendored body like the other top-level refines. The
  bulk form makes both unrepresentable instead: a row needs an amount, and an
  account picked in one row is not offered in another. The adjustment form
  sends no `date`, because the only value Kick accepts is the bookkeeping start
  date, which is also the default. A linked bank account's own start date can
  override the entity's, and the wire shape doesn't show that, so the main
  balance's date input only clamps to the entity's and Kick's 400 explains the
  rest.
- Journal entries: only `list` and the atomic `bulkCreate`. The single
  `get`/`create`/`update`/`delete` are left out — the demo only pushes
  historical entries in bulk during an accounting migration and reads them
  back as a listing, which already carries every line. `classIds` on the write
  shape stays unused: classes themselves are not vendored.
- Accounting migrations: the full upstream surface (`create`, `get`,
  `generateTransactionRules`) is mirrored, but the UI drives the demo's own
  orchestration route instead and uses the mirrored `get` for polling; the
  mirrored writes are kept for parity and curl use, like the Plaid `create`.
- Reports: all five. The general ledger is the only one that takes
  `accountIds` / `groupIds` filters, which Kick OR-s into one selection (a
  group covers its nested subgroups). The Reports tab offers them as two
  multi-selects, cleared whenever the entity changes because ids from another
  entity are rejected. ts-rest sends arrays as indexed `key[0]=...` params,
  which is why the BFF sets a `qs` query parser with a raised `arrayLimit` in
  `backend/src/index.ts` — Express's default stops building an array past
  index 20.
- Locks: both upstream routes, `list` and `set`. Unlike every other resource
  they sit at the organization level rather than under a workspace or entity
  path: `list` takes a required `workspaceId` query param plus an optional
  `entityIds` array (an entity outside the workspace answers 400) and `set`
  is a `PUT` naming its entity in the body, with a null `date` unlocking it. `list` leaves unlocked
  entities out entirely, so the Locks tab drives its table off the
  workspace's entities and reads a missing lock as unlocked rather than
  paging the lock listing on its own.
- Tasks and task groups: the whole upstream surface. Task groups have only a
  `list`. Tasks have `list`, `get`, `listMessages` and `createMessage` — the
  task itself has no write, and posting to its thread is the one write. The
  task listing is newest first and leaves out tasks internal to another
  organization on the same workspace; `get` and both message routes answer
  404 for those. The Tasks tab always asks for
  `relations=assignee,completedBy` so user names come with the row (users
  themselves are not vendored), and resolves entity and group names through
  the workspace lookups (`useWorkspaceEntities`,
  `useWorkspaceTaskGroups`). The `ids`, `assigneeIds`, `createdByIds`,
  `completedByIds`, `createdAt*` and `completedAt*` filters are vendored for
  parity and curl use only. The upstream "start on or before end" refine on
  the three date ranges is left off the query schema like the other
  top-level refines; Kick's 400 explains an inverted range. `isUnassigned` is
  the string `"true"`/`"false"`, and with `assigneeIds` it adds unassigned
  tasks rather than narrowing.

    A task title opens the task page (`tasks/:taskId`), which calls `get` with
    every relation. `metadata` is an object Kick may grow; only
    `transactionIds` exists today. It is null for task types that don't
    reference transactions, and the page then hides its Transactions section.
    It is empty when the task selects transactions by other criteria. The
    page reads those transactions back through the transactions listing's
    `ids` filter, at most 100. Ids that don't match a visible transaction are
    dropped rather than rejected, so the table can be shorter than the count.

    The thread is oldest first, with replies interleaved by time. The page
    nests replies under a parent on the same page and flags replies whose
    parent is on an earlier page. Deleted messages stay in the listing with a
    null `content`. `authorId` is null both for system messages and for Platform
    API posts, and the wire shape can't tell those apart, so the UI labels both
    "System or Platform API". `createMessage` posts plain text to the main
    timeline only — the API has no replies — with `visibility` `shared`
    (default) or `internal` (the token's organization only). After posting, the
    thread jumps to its last page, where the new message lands.

- Counterparties: the whole upstream surface — `list`, `get`, `create`,
  `update`, `delete` and `merge`. `create` was added upstream after the rest
  (kickapp/kick#17890); until that is deployed it answers 404. It resolves
  the name the way the Kick app does, so it can answer 200 with a
  counterparty that already existed — a global entry matching every field
  sent, or one Kick had detected and now verifies — rather than 201 with a
  new one. That is why the create form sends only the fields filled in and
  hands the counterparty page a router-state notice saying which happened
  (`frontend/src/lib/counterparty-notice.ts`); the form asks only for name,
  company and email, and the page holds every other field. The
  directory mixes
  the workspace's own counterparties with global Kick entries it uses
  (`isGlobal`). Unlike the chart of accounts, the wire shape says which rows
  refuse a write: `update` answers 400 for a global counterparty, so the UI
  shows those read-only and hides the disable toggle (disabling is
  `update` with `isDisabled`). `get` is vendored because the counterparty page
  needs disabled rows, which the listing only returns with
  `includeDisabled=true`, and the merge picker searches the listing rather
  than loading the whole directory. The writes answer 409 with a
  `reason` (`duplicate_name` for `create` and `update`, which the UI just
  shows), and the UI only offers a retry the reason allows:
  `transactions_found` → `force=true`, `locked_transactions_found` or
  `bill_or_invoice_links_found` → `disableInsteadOfDelete=true` on delete,
  `locked_transactions_found` → `disableCounterpartyToMerge` on merge. The
  delete flags accumulate across retries. The merge body's "can't merge into
  itself" refine is left off like the other top-level refines; the picker
  excludes the counterparty being merged instead. Transactions embed their
  counterparty, so every counterparty write also invalidates the transaction
  queries. There is no upstream `counterpartyIds` filter on the transaction
  listing, so the counterparty page does not list its transactions.
- Catalog items: the whole upstream surface (`list`, `get`, `create`,
  `update`, `delete`), workspace-scoped though each item belongs to one
  entity. Both catalog items and invoices need a plan with invoicing (403
  otherwise). Prices are embedded in the item and immutable: they are written
  only through `create.prices` and `update.prices`, an ordered batch of
  `create`/`update`/`delete` operations saved together with the item's own
  fields or not at all, and `update` answers `{ catalogItem }` like `get`
  (a new price shows up in the item's `prices`). The prices editor relies on
  that ordering: "add a default price and archive the old default" is one batch, because the
  create moves the default before the archive runs, and archiving the
  current default on its own answers 409. The upstream refines (an update
  operation sending at least one field, "at least one
  field" on the body) are left off like the other refines. Deleting an item
  used on invoices answers 409, and the row then highlights Archive.
  `receivablesAccountId` and `classIds` are vendored but never written by the
  UI (see Cash basis only; classes are not vendored). `get` is kept for
  parity and curl use, since the listing carries every price.
- Invoices: the whole upstream surface (`list`, `get`, `create`, `update`,
  `send`, `delete`). `create` bills an existing counterparty (`customerId`) and
  creates a `draft` unless `status: open` issues it and posts its journal
  entries. `create` emails nothing; `send` does, for `manual` invoices only
  (`canSendInvoice`): a `draft` is issued once its first email actually goes
  out — so a draft sent with a `pending` email still comes back a `draft` —
  and an `open` one is sent again. Every `send` field is optional, falls back
  to what Kick saved on the invoice, and is remembered; those saved defaults
  are not on the wire, so the form prefills "To" from the customer's email
  and the subject from the invoice number, and omits blank fields. Kick
  chooses the sender. The partner owns payment,
  so the https `customPaymentLink` is the partner's pay URL. It is optional on `create`:
  the form sends it only when it is filled in, and the invoice page's
  Details form can add it later to a `manual` invoice that isn't void. What `update` takes depends on source and status:
  provider-owned (`stripe`, `mercury`, `billcom`) invoices take `memo` only,
  and only a `manual` draft takes every field. The invoice page reads those
  rules from the vendored constants above rather than trying a write and
  showing the refusal. Tax is per line only. Discount and deposit can go on
  the lines or on the invoice but not both, and the demo offers them on the
  invoice only, so that refine can't be broken. The draft editor sends `lines`
  only when one was added, removed or edited, and sends kept lines with their
  `id` and just the changed fields. Kick then keeps everything else on a kept
  line, including its tax, and invoice-level discount and deposit survive the
  replace. Invoices carry the customer as a uuid only, so names are resolved
  through one cached counterparty `get` per customer (`useCustomerNames`),
  the same cache key the counterparty page uses. A counterparty merge moves
  invoices, so the merge form also invalidates the invoice queries, and
  invoice writes invalidate the journal-entry and report queries. The
  upstream top-level refines (`dueDate >= invoiceDate`, status dates only
  with their status, unique line ids, new lines needing
  `description`/`unitAmount`, `startDate <= endDate`) are left off and Kick's
  400 explains them. `downloadPdf` is covered too, by the contract-less relay
  described under Architecture. Only `manual` invoices have a PDF, drafts
  included, and any other source answers 400. The invoice page shows its
  Download PDF button only for `manual` invoices (`hasInvoicePdf`).
- Plaid: the Platform API's `create` takes a `processor_token` and has no
  link/public token exchange. The UI goes through the demo's own Plaid Link
  routes instead; the mirrored `POST /platform/v1/plaid-connections` handler is
  kept for parity and curl use.
- Stripe connections: both upstream routes, `create` and `markFixed`. Upstream
  has no `list` or `delete`: the created account (source `stripe`, type
  `payment_processor`) is read, moved and deleted through the financial
  accounts routes, which is why the form lives on that tab. The account id is
  typed in by hand — see
  [Stripe connections](#stripe-connections-account-id-by-hand-no-stripe-flow).
  `markFixed` resumes syncing a connection Kick marked disconnected; it is
  vendored for parity and curl use only, because financial accounts carry no
  connection id and the UI has nowhere to offer it.
- Classes, ledgers, users and transaction rules are not vendored at all — the rules
  seeded by an accounting migration are only observable in the Kick app, not
  through this demo.

## Cash basis only

The demo keeps cash-basis books. `WorkspaceReportsPage` sends
`ledgerBasis: "cash"` on every report and offers no basis control, and of
the two account fields the transactions tab reads and writes `accountId`
only. `accrualAccountId` and the
`accruals` ledger basis stay in `shared/` so the mirror matches upstream, but
nothing in the UI touches them. The same goes for `receivablesAccountId` on
catalog items and invoice lines, which upstream ties to a plan with accrual
accounting. Do not add an accrual surface without deciding what the demo
should say about two sets of books.

## Adding a new resource (e.g. classes, journal entries)

1. Look up the resource's routes and payloads in the Platform API docs. Note
   that most resources nest under either a workspace or an entity path, e.g.
   `/platform/v1/workspaces/:workspaceId/transactions` versus
   `/platform/v1/entities/:entityId/chart-of-accounts`, while a few (financial
   accounts, locks) sit at the top level and take `workspaceId` as a query
   param (bank reconciliations do too). An entity-scoped
   resource shown in the workspace view needs an entity picker, the way
   `WorkspaceReportsPage` does it.
2. Vendor the wire-shape schemas into `shared/src/schemas/<resource>.schema.ts`
   and add a router to `shared/src/contracts/platform.contract.ts`; re-export
   from `shared/src/index.ts`. Leave upstream `.refine()` calls off query
   schemas — they produce a `ZodEffects` rather than a `ZodObject`, and Kick
   enforces the rule anyway (see `platformReportQuerySchema`).
3. Add pass-through handlers to `backend/src/router.ts` (follow the existing
   pattern; `forwardUpstreamError` handles declared error statuses).
4. Add fetch wrappers in `frontend/src/api/platform.ts` and build pages/
   components following `WorkspacesPage` / `WorkspaceEntitiesPage`. A new
   workspace-scoped resource becomes a tab: add it to `TABS` in
   `frontend/src/pages/WorkspaceLayout.tsx`, register a nested route in
   `frontend/src/App.tsx`, and read the id from `useWorkspaceContext()` rather
   than `useParams()` so it arrives already narrowed to a string.
5. Run `npm run typecheck` and smoke-test with the curl examples in README.md.

## Conventions

- TypeScript strict everywhere; no `any`, avoid type casts — parse with Zod
  when narrowing unknown data (see `forwardUpstreamError`).
- Formatting via Prettier (4-space indent); run `npm run format`.
- Keep files small and focused; pages compose components from
  `frontend/src/components/`.
