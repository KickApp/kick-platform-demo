# kick-platform-demo

Demo app for the [Kick](https://kick.co) Platform API: a React frontend and a
small Express BFF backend covering the **organization**, **workspaces**,
**entities**, **Plaid connections**, **Stripe connections**, **financial
accounts**, **bank reconciliations**, **transactions**,
the **chart of accounts**, **account groups**, **opening balances**,
**counterparties**, **catalog items**, **invoices**, entity **locks**,
**tasks** and **task groups**,
**accounting migrations** (with the
**journal entries** they migrate) and **reports** through the external Platform
API.

Opening a workspace gives sixteen tabs: manage its entities, manage an entity's
chart of accounts (create, rename, move between groups, archive, delete),
manage the account groups arranging that chart into a hierarchy, set the
accounts' opening balances and adjustments (see
[Opening balances](#opening-balances)), manage the Plaid connections the
partner created (list, connect through Plaid Link, delete), manage the
workspace's financial accounts of every source (rename, change bookkeeping
dates, move to another entity, delete — see
[Financial accounts](#financial-accounts)) and connect a Stripe account by its
hand-entered id (see [Stripe connections](#stripe-connections)), read the
reconciled statement periods of those accounts and their balance breakdowns
(see [Bank reconciliations](#bank-reconciliations)), read the workspace's transactions
across every entity and recategorize them, manage the workspace's
counterparties (create, edit, disable, delete, merge — see
[Counterparties](#counterparties)), manage the catalog items it sells and
their prices (see [Catalog items](#catalog-items)), create, edit, issue and
settle invoices (see [Invoices](#invoices)), read the workspace's tasks, the
transactions they cover and their message threads, post to those threads, and
read the task groups (see [Tasks](#tasks)), lock or unlock each entity's books
through a date (see [Locks](#locks)), migrate an entity's historical books and
generate categorization rules from them (see
[Accounting migration](#accounting-migration)), and read an entity's
accounting reports. The backend also receives Kick's webhooks and logs them —
see [Webhooks](#webhooks).

## How it works

```
Browser (React + Vite, :5173)
   │  /api/platform/v1/...          (Vite dev proxy)
   ▼
BFF backend (Express + ts-rest, :4001)
   │  Authorization: Bearer $KICK_PLATFORM_API_TOKEN
   ▼
Kick API  https://use-dev.kick.co/api/platform/v1/...
```

The backend is a thin pass-through: it exposes the same ts-rest contract it
consumes and only adds the organization access token, which never reaches the
browser. The contract and Zod schemas live in `shared/` and are a standalone,
hand-maintained mirror of the Platform API surface this demo uses.

## Setup

Requirements: Node.js >= 20.

```bash
npm install
cp .env.example .env   # then set KICK_PLATFORM_API_TOKEN (skip if the env var is already set)
```

Configuration (env vars, or `.env` at the repo root):

| Variable                      | Default                       | Purpose                                       |
| ----------------------------- | ----------------------------- | --------------------------------------------- |
| `KICK_PLATFORM_API_TOKEN`     | — (required)                  | `kick_org_...` organization access token      |
| `KICK_API_BASE_URL`           | `https://use-dev.kick.co/api` | Kick API base (note the `/api` suffix)        |
| `BACKEND_PORT`                | `4001`                        | Port for the BFF backend                      |
| `KICK_WEBHOOK_SIGNING_SECRET` | — (optional)                  | `whsec_...` secret of your webhook endpoint   |
| `PLAID_CLIENT_ID`             | — (optional)                  | Your Plaid client id, for the Plaid Link flow |
| `PLAID_SECRET`                | — (optional)                  | Your Plaid secret for `PLAID_ENV`             |
| `PLAID_ENV`                   | `sandbox`                     | `sandbox` or `production`                     |
| `PLAID_PRODUCTS`              | `transactions,auth`           | Products enabled on the linked Item           |

Without the `PLAID_*` variables everything still works; only "New connection"
on the Plaid connections tab is disabled, with a message saying so.

## Run

```bash
npm run dev
```

This starts the backend on http://localhost:4001 and the frontend on
http://localhost:5173 (the dev server proxies `/api` to the backend). Open
http://localhost:5173.

Other commands:

```bash
npm run typecheck     # typecheck all workspaces
npm run build         # production build of the frontend
npm run format        # prettier
```

`npm run typecheck` also runs in CI on every pull request and on pushes to
`main` (see `.github/workflows/typecheck.yml`).

## Curl examples (against the BFF)

```bash
# Get the organization behind the token, including the plans it may assign
curl -s "http://localhost:4001/api/platform/v1/organization"

# List workspaces
curl -s "http://localhost:4001/api/platform/v1/workspaces?limit=10"

# Create a workspace. plan is required and must be one of the organization's
# allowedPlans (see the organization endpoint above); timezone is optional,
# defaults to America/Los_Angeles and is frozen once set
curl -s -X POST "http://localhost:4001/api/platform/v1/workspaces" \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme Inc.", "plan": "FREE", "timezone": "America/New_York"}'

# Change a workspace's plan (effective immediately) and/or replace its
# metadata, a free-form JSON object of at most 1 KB ({} clears it)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"plan": "PLUS", "metadata": {"crmId": "acct_123"}}'

# List entities of a workspace
curl -s "http://localhost:4001/api/platform/v1/entities?workspaceId=<uuid>"

# Create an entity. chartOfAccounts is optional and defaults to "standard";
# "custom" seeds only the accounts Kick automations require
curl -s -X POST "http://localhost:4001/api/platform/v1/entities" \
  -H "Content-Type: application/json" \
  -d '{"workspaceId": "<uuid>", "name": "Acme LLC", "legalType": "smllc", "bookkeepingStartDate": "2026-01-01", "chartOfAccounts": {"type": "custom"}}'

# Update an entity's profile: only the fields sent change, null clears a text
# field, industries replaces the list and address (US only) replaces the
# stored one in full
curl -s -X PATCH "http://localhost:4001/api/platform/v1/entities/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"description": "Design studio", "industries": ["agency"], "address": {"street": "123 Market St", "city": "San Francisco", "state": "CA", "postalCode": "94105"}}'

# List the Plaid connections of a workspace (optionally narrowed to entities)
curl -s "http://localhost:4001/api/platform/v1/plaid-connections?workspaceId=<uuid>&entityIds=<uuid>"

# Create a Plaid connection from a processor token you already have, declaring
# the institution and account details your Link flow reported — Kick makes no
# Plaid account call at creation time. accountSubtype, accountName and
# accountNumberMask are optional
# (the UI goes through Plaid Link instead — see "Plaid connections" below)
curl -s -X POST "http://localhost:4001/api/platform/v1/plaid-connections" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>", "processorToken": "processor-sandbox-<identifier>", "institutionId": "ins_109508", "accountId": "<plaid-account-id>", "accountType": "depository", "accountSubtype": "checking", "accountName": "Plaid Checking", "accountNumberMask": "0000"}'

# Delete a Plaid connection (409 when its account carries manual journal entries)
curl -s -X DELETE "http://localhost:4001/api/platform/v1/plaid-connections/<uuid>"

# Connect an account of your own Stripe platform by its id. Kick reads it with
# the Stripe API key stored in the organization's API settings (400 until one
# is stored); there is no OAuth step
curl -s -X POST "http://localhost:4001/api/platform/v1/stripe-connections" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>", "stripeAccountId": "acct_1PqXyZ2eZvKYlo2C"}'

# Resume syncing a Stripe connection Kick marked disconnected
curl -s -X POST "http://localhost:4001/api/platform/v1/stripe-connections/<uuid>/mark-fixed"

# List the financial accounts of a workspace, of every source (optionally
# narrowed to entities)
curl -s "http://localhost:4001/api/platform/v1/financial-accounts?workspaceId=<uuid>&entityIds=<uuid>"

# Rename a financial account and/or change its bookkeeping dates (null clears a
# date; changing one regenerates the account's journal entries and answers 409
# when reconciliations or an opening balance block it)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/financial-accounts/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Operating Checking", "bookkeepingStartDate": "2026-01-01", "bookkeepingEndDate": null}'

# Move a financial account, with its transactions, documents and accounting
# data, to another entity of the same workspace
curl -s -X POST "http://localhost:4001/api/platform/v1/financial-accounts/<uuid>/move" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>"}'

# Delete a financial account and its transactions (409 when manual journal
# entries post to it; forceDeletion=true deletes those too)
curl -s -X DELETE "http://localhost:4001/api/platform/v1/financial-accounts/<uuid>?forceDeletion=true"

# List the reconciled statement periods of a workspace's financial accounts,
# ordered by closing date (entityIds and financialAccountIds narrow it; 403 on a
# plan without bank reconciliation)
curl -s "http://localhost:4001/api/platform/v1/bank-reconciliations?workspaceId=<uuid>&financialAccountIds=<uuid>"

# Retrieve one reconciled period with its balance breakdown
curl -s "http://localhost:4001/api/platform/v1/bank-reconciliations/<uuid>"

# List transactions of a workspace within an inclusive date range
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/transactions?startDate=2026-01-01&endDate=2026-01-31"

# Narrow further — by entity, account, amount, type, direction or review state —
# and include the field reviews, the paired transfer and the counterparty
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/transactions?entityIds=<uuid>&direction=money_out&minAmount=100&types=plaid&unreviewedFields=account&relations=reviews&relations=pairedTransfer&relations=counterparty"

# Categorize a transaction (null clears it; 409 when dated on or before the entity's lock date)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/transactions/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"accountId": "<uuid>"}'

# Assign a counterparty to a transaction (null removes it; 400 for a disabled
# counterparty or a transaction matched to a bill or invoice, 409 when locked)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/transactions/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"counterpartyId": "<uuid>"}'

# Override a transaction's description (null or "" clears it; 400 for a line of
# a split transaction, 409 when locked)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/transactions/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"overrideDescription": "Office rent"}'

# List a workspace's counterparties, closest matches first when searching
# (disabled ones only with includeDisabled=true)
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/counterparties?search=acme&includeDisabled=true"

# Create a counterparty: 201 when new, 200 when Kick resolved the name to a
# global entry matching every field sent or to one it had detected; 409
# duplicate_name when a verified counterparty has the name
curl -s -X POST "http://localhost:4001/api/platform/v1/workspaces/<uuid>/counterparties" \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme Supplies", "email": "billing@acme.example"}'

# Retrieve one counterparty (disabled ones included)
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/counterparties/<uuid>"

# Update a counterparty: only the fields sent change and null clears one
# (400 for a global counterparty, 409 duplicate_name for a taken name);
# isDisabled disables or re-enables it
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/counterparties/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"email": "billing@acme.example", "isEligible1099": true, "website": null}'

# Delete a counterparty, or remove a global one from the workspace. A 409's
# reason says what blocks it: transactions_found (retry with force=true) or
# locked_transactions_found / bill_or_invoice_links_found (retry with
# disableInsteadOfDelete=true to disable it instead)
curl -s -X DELETE "http://localhost:4001/api/platform/v1/workspaces/<uuid>/counterparties/<uuid>?force=true"

# Merge one counterparty into another (409 locked_transactions_found unless
# disableCounterpartyToMerge is set)
curl -s -X POST "http://localhost:4001/api/platform/v1/workspaces/<uuid>/counterparties/merge" \
  -H "Content-Type: application/json" \
  -d '{"counterpartyToMergeId": "<uuid>", "counterpartyToKeepId": "<uuid>"}'

# List an entity's active catalog items matching a name or SKU (status is
# active by default; archived or all widen it). Needs a plan with invoicing.
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/catalog-items?entityIds=<uuid>&search=bookkeeping&status=all"

# Create a catalog item with a default price (409 when an active item of the
# entity already has the name)
curl -s -X POST "http://localhost:4001/api/platform/v1/workspaces/<uuid>/catalog-items" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>", "name": "Monthly bookkeeping", "type": "service", "currency": "usd", "revenueAccountId": "<uuid>", "prices": [{"op": "create", "unitAmount": 500, "currency": "usd", "isDefault": true}]}'

# Change a price: create the new default and archive the old one in one
# ordered batch (409 when a batch would leave the default archived)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/catalog-items/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"prices": [{"op": "create", "unitAmount": 650, "currency": "usd", "isDefault": true}, {"op": "update", "priceId": "<uuid>", "active": false}]}'

# Archive a catalog item (deleting one used on invoices answers 409)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/catalog-items/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"active": false}'

# List a workspace's open invoices billed to a customer in a date range
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices?status=open&customerIds=<uuid>&startDate=2026-01-01&endDate=2026-12-31"

# Create a draft invoice from a catalog item (status "open" issues it and
# posts its journal entries; no email is sent either way, see send below). customPaymentLink
# is optional and can be added later with an update
curl -s -X POST "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>", "customerId": "<uuid>", "customPaymentLink": "https://pay.example.com/inv_1", "invoiceDate": "2026-11-20", "dueDate": "2026-12-20", "currency": "usd", "lines": [{"description": "Bookkeeping, November", "quantity": 1, "unitAmount": 650, "catalogItemId": "<uuid>", "tax": 10}]}'

# Edit a draft's lines: a line with its id is kept (only the fields sent
# change), a line without one is added, and a line left out is removed
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"lines": [{"id": "<uuid>", "quantity": 2}, {"description": "Catch-up hours", "unitAmount": 120}]}'

# Issue it, then mark it paid on a given day (the day defaults to today in
# the workspace's timezone)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"status": "open"}'
curl -s -X PATCH "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"status": "paid", "paidDate": "2026-11-24"}'

# Email an invoice created in Kick (draft or open; a draft is issued once the
# email goes out). Every field is optional and falls back to what Kick saved;
# the fields sent are remembered. 503 means Kick couldn't check the email,
# so retry later
curl -s -X POST "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices/<uuid>/send" \
  -H "Content-Type: application/json" \
  -d '{"to": ["billing@example.com"], "subject": "Invoice INV-0042", "message": "Thanks for your business.", "attachPdf": true}'

# Delete a draft (any other invoice answers 400; void it instead)
curl -s -X DELETE "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices/<uuid>"

# Download an invoice's PDF (only invoices created in Kick, source "manual",
# have one; any other source answers 400)
curl -s -o invoice.pdf "http://localhost:4001/api/platform/v1/workspaces/<uuid>/invoices/<uuid>/pdf"

# List a workspace's open tasks, newest first, with the assignee expanded
# (multi-choice filters take repeated params)
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/tasks?statuses=todo&statuses=in_progress&relations=assignee"

# Retrieve one task with every relation expanded (metadata.transactionIds lists
# the transactions it covers, null for task types that reference none)
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/tasks/<uuid>?relations=entities&relations=assignee&relations=createdBy&relations=completedBy"

# Fetch specific transactions by id (at most 100)
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/transactions?ids=<uuid>&ids=<uuid>"

# List a task's thread messages, oldest first, with their authors
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/tasks/<uuid>/messages?relations=author"

# Post a message to a task's thread (visibility: shared, the default, or internal)
curl -s -X POST "http://localhost:4001/api/platform/v1/workspaces/<uuid>/tasks/<uuid>/messages" \
  -H "Content-Type: application/json" \
  -d '{"content": "Receipts uploaded, ready for review.", "visibility": "internal"}'

# List the task groups available to a workspace's tasks, sorted by name
curl -s "http://localhost:4001/api/platform/v1/workspaces/<uuid>/task-groups?scopes=workspace&scopes=organization"

# List the locks of a workspace's entities (workspaceId is required, unlocked
# entities are left out, and entityIds narrows further)
curl -s "http://localhost:4001/api/platform/v1/locks?workspaceId=<uuid>"

# Lock an entity's books through a date, inclusive (fires entity.lock_date.changed)
curl -s -X PUT "http://localhost:4001/api/platform/v1/locks" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>", "date": "2026-09-30"}'

# Unlock an entity
curl -s -X PUT "http://localhost:4001/api/platform/v1/locks" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>", "date": null}'

# List an entity's chart of accounts (archived accounts included, flagged isDisabled)
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts?limit=100"

# Create an account (code is optional; Kick allocates one in the type's range)
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts" \
  -H "Content-Type: application/json" \
  -d '{"name": "Software Subscriptions", "type": "Operating Expenses"}'

# Create up to 100 accounts in one atomic call
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts/bulk" \
  -H "Content-Type: application/json" \
  -d '{"accounts": [{"name": "Consulting Revenue", "type": "Income"}, {"name": "Contractors", "type": "COGS"}]}'

# Rename an account and/or move it between groups (type, class and code are
# fixed on creation; "groupId": null removes it from its group)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Software & SaaS", "groupId": "<uuid>"}'

# Archive and restore an account
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts/<uuid>/disable"
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts/<uuid>/enable"

# Delete an account (409 once it has journal entries — archive it instead)
curl -s -X DELETE "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts/<uuid>"

# Merge the source account into the target and delete the source
# (a blocked merge answers 409 with the list of blockers)
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts/merge" \
  -H "Content-Type: application/json" \
  -d '{"sourceAccountId": "<uuid>", "targetAccountId": "<uuid>"}'

# Queue the mapping of Kick's categories onto a custom chart of accounts
# (202 with no body; 422 for an entity on the standard chart)
curl -s -i -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/chart-of-accounts/prepare-categorization"

# List an entity's account groups, in the order the chart displays them
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/account-groups?limit=100"

# Create an account group (parentGroupId is optional and must share the type)
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/account-groups" \
  -H "Content-Type: application/json" \
  -d '{"name": "Marketing", "type": "Operating Expenses"}'

# Rename a group and/or move it under another parent (null re-roots it;
# a group's type is fixed on creation)
curl -s -X PATCH "http://localhost:4001/api/platform/v1/entities/<uuid>/account-groups/<uuid>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Growth", "parentGroupId": null}'

# Delete a group; its accounts and child groups are lifted to its parent
curl -s -X DELETE "http://localhost:4001/api/platform/v1/entities/<uuid>/account-groups/<uuid>"

# List the accounts of an entity that have an opening balance, an adjustment or both
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/opening-balances?limit=100"

# Read one account's opening balance state (404 when it has neither part)
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/opening-balances/<account-uuid>"

# Create or replace an account's main opening balance. Amounts use the
# account's natural sign; date (before the bookkeeping start date, default the
# day before it), clearingAccountId (default retained earnings) and description
# are optional. The adjustment is left untouched
curl -s -X PUT "http://localhost:4001/api/platform/v1/entities/<uuid>/opening-balances/<account-uuid>" \
  -H "Content-Type: application/json" \
  -d '{"lines": [{"balance": 1200.50, "description": "Checking"}, {"balance": 300, "description": "Savings"}], "description": "Carried over"}'

# Create or replace its adjustment: one amount booked on the bookkeeping start
# date. The main opening balance is left untouched
curl -s -X PUT "http://localhost:4001/api/platform/v1/entities/<uuid>/opening-balances/<account-uuid>/adjustment" \
  -H "Content-Type: application/json" \
  -d '{"balance": -25.50, "description": "Reconciliation true-up"}'

# Set up to 100 accounts in one atomic call; each item carries an
# openingBalance, an adjustment or both, and a part left out is untouched
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/opening-balances/bulk" \
  -H "Content-Type: application/json" \
  -d '{"openingBalances": [{"accountId": "<uuid>", "openingBalance": {"lines": [{"balance": 5000}]}}, {"accountId": "<uuid>", "adjustment": {"balance": 750}}]}'

# Delete the adjustment only, or both parts (409 once the linked bank account
# is reconciled)
curl -s -X DELETE "http://localhost:4001/api/platform/v1/entities/<uuid>/opening-balances/<account-uuid>/adjustment"
curl -s -X DELETE "http://localhost:4001/api/platform/v1/entities/<uuid>/opening-balances/<account-uuid>"

# List an entity's manual journal entries on the cash ledger
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/journal-entries?ledgerBasis=cash&limit=100"

# Create up to 100 journal entries in one atomic call (each entry's total
# debits must equal its total credits)
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/journal-entries/bulk" \
  -H "Content-Type: application/json" \
  -d '{"journalEntries": [{"date": "2025-06-15", "memo": "Adobe Creative Cloud", "ledgerBasis": "cash", "lines": [{"accountId": "<uuid>", "debitAmount": 49.99, "creditAmount": null, "description": "Adobe Creative Cloud"}, {"accountId": "<uuid>", "debitAmount": null, "creditAmount": 49.99, "description": "Adobe Creative Cloud"}]}]}'

# Start an entity's accounting migration (409 when one already exists or the
# entity has opening balances; 400 without a bookkeeping start date)
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/accounting-migration"

# Read it — enrichmentRulesSeededAt stays null until rule generation finishes
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/accounting-migration"

# Finalize: queue transaction-rule generation from the migrated history
# (202; 409 when rules were already generated, 422 when the workspace is not eligible)
curl -s -X POST "http://localhost:4001/api/platform/v1/entities/<uuid>/accounting-migration/generate-transaction-rules"

# Or let the demo BFF orchestrate all three steps in one request
# (this route is the demo's own, not part of the Platform API)
curl -s -X POST "http://localhost:4001/api/demo/v1/accounting-migration/run" \
  -H "Content-Type: application/json" \
  -d '{"entityId": "<uuid>", "journalEntries": [{"date": "2025-06-15", "memo": "Adobe Creative Cloud", "ledgerBasis": "cash", "lines": [{"accountId": "<uuid>", "debitAmount": 49.99, "creditAmount": null, "description": "Adobe Creative Cloud"}, {"accountId": "<uuid>", "debitAmount": null, "creditAmount": 49.99, "description": "Adobe Creative Cloud"}]}]}'

# Reports for an entity: profit-and-loss, balance-sheet, cash-flow, trial-balance
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/reports/profit-and-loss?startDate=2026-01-01&endDate=2026-12-31&ledgerBasis=cash&groupBy=month"

# The general ledger lists individual postings, so it takes no groupBy
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/reports/general-ledger?startDate=2026-01-01&endDate=2026-12-31&ledgerBasis=cash"

# Narrow it to accounts and/or account groups (repeat a param for several);
# the two lists are OR-ed, and a group includes its nested subgroups
curl -s "http://localhost:4001/api/platform/v1/entities/<uuid>/reports/general-ledger?startDate=2026-01-01&endDate=2026-12-31&accountIds=<uuid>&accountIds=<uuid>&groupIds=<uuid>"
```

The same paths work directly against the Kick API — replace the host with
`https://use-dev.kick.co/api` and add
`-H "Authorization: Bearer $KICK_PLATFORM_API_TOKEN"`.

## Plaid connections

The Platform API has no link-token or public-token exchange: minting the
`processor_token` is the partner's job. This demo therefore runs the whole
Plaid Link flow itself, and the browser never sees anything but a link token:

```
Browser                     Demo BFF                    Plaid            Kick
  │  POST /demo/v1/plaid-link/link-token                   │               │
  │ ─────────────────────────▶ /link/token/create ────────▶│               │
  │ ◀───────── link_token ─────────────────────────────────│               │
  │  (Plaid Link opens, user picks an account)             │               │
  │  POST /demo/v1/plaid-link/connections                  │               │
  │      { entityId, publicToken, account,                 │               │
  │        institutionId }                                 │               │
  │ ─────────────────────────▶ /item/public_token/exchange▶│               │
  │                            /processor/token/create ───▶│               │
  │                              (processor: "kick")       │               │
  │                            POST /platform/v1/plaid-connections ───────▶│
  │ ◀───────── { connection, account } ────────────────────────────────────│
```

`kick` is a registered Plaid processor, so `/processor/token/create` mints a
token Kick can read with its own processor-partner credentials. The Plaid
access token stays inside the demo backend: Kick only ever receives the
processor token, and the browser only ever receives a link token.

Link is filtered to USD credit, depository and loan accounts because Kick
books nothing else, and a connection covers exactly one account. If your Plaid
dashboard does not have single-account select enabled, the backend reads the
Item and fails with a clear message when the link resolves to more than one
bookable account. Kick makes no Plaid account call at creation time, so the
create request declares the account's Plaid id, type, subtype, name and number
mask; the browser passes what Link metadata reported, and when Link reports no
account the backend reads the details off the Item. Kick also requires the
Plaid `institutionId` on create; the browser passes the one Link reported, and
when Link reports none the backend reads it off the Item, failing with a clear
message if Plaid names no institution at all.

These three routes (`/api/demo/v1/plaid-link/...`) are the demo's own, like
the accounting-migration orchestration
(`/api/demo/v1/accounting-migration/run`) and the webhook receiver; every
other route the BFF exposes mirrors the Platform API exactly.

Deleting a connection also deletes its accounts and their transactions; a
connection whose account carries manual journal entries answers `409`, which
the UI surfaces verbatim.

## Financial accounts

The Financial accounts tab lists every financial account assigned to the
workspace's entities, whatever its source — Plaid and other integrations, file
imports and manual accounts alike — optionally narrowed to one entity. Each
row accepts the three writes the Platform API allows; nothing on the wire says
which of them Kick will refuse for a given account, so all are offered and
Kick's message is shown when it declines:

- **Edit** renames the account and changes its bookkeeping dates. Only the
  fields that changed are sent. Clearing the start date makes the account
  follow its entity's bookkeeping start date; clearing the end date leaves it
  open-ended. Changing either date regenerates the account's journal entries:
  a date out of range answers `400`, and one blocked by the account's
  reconciliations or opening balance answers `409`.
- **Move** — the Entity column is a picker of the workspace's entities.
  Choosing another one moves the account there with its transactions,
  documents and accounting data, keeping its bookkeeping dates. An entity of
  another workspace is rejected with `400`.
- **Delete** is permanent and takes the account's transactions with it; a
  Plaid connection left without accounts is deleted too. An account that
  manual journal entries post to answers `409`, and the row then offers
  **Delete anyway**, which retries with `forceDeletion=true` and deletes those
  journal entries as well.

The **Sync** column shows `syncStatus`, which Kick rolls up across every
connection feeding the account: **Healthy** while at least one of them still
syncs, **Sync error** once every one is broken (with the reason from
`syncErrorCode`, e.g. the connection lost its authorization and must be
reconnected), and **Not connected** when nothing syncs the account — manual
entry, file imports, or a removed connection. Underneath is the last time
transactions synced (`transactionsSyncedAt`), and the balance carries the time
it was last synced (`balanceSyncedAt`); both are the latest across the
account's connections. A **Sync off** badge reflects the account's own
`disabled` flag, which turns off syncing new transactions whatever the
connections' health; the Platform API has no route to change it.

## Stripe connections

**Connect Stripe account** on the Financial accounts tab creates a Stripe
connection through `POST /platform/v1/stripe-connections`. For now the demo
has **no Stripe sign-in or onboarding flow**: you pick an entity and type, by
hand, the `acct_...` id of an account already connected to your own Stripe
platform (copied from your Stripe dashboard). The demo holds no Stripe
credentials and sends the id to Kick unchanged.

Kick reads the account with the Stripe API key stored in the organization's
API settings in the Kick app, both when connecting and on every sync. Store
that key first — until then, and when the key is rejected or the account is
unreachable with it, Kick answers `400` and the form shows its message. On
success the form reports the connection and the created account (a payment
processor assigned to the entity), whose first sync has started; the account
then appears in the list below like any other. The Platform API has no route
to list or delete Stripe connections, so the account is managed from this tab.

## Bank reconciliations

The Bank reconciliations tab lists the statement periods reconciled in Kick
through `GET /platform/v1/bank-reconciliations`, ordered by closing date. Like
financial accounts the route sits at the top level and names its workspace in
a required `workspaceId` query param; `entityIds` and `financialAccountIds`
narrow it, and the tab offers both as filters (the account options follow the
chosen entity). Each row carries the period, its opening balance, the
statement ending balance it was reconciled to, when it was completed and
whether Kick did it automatically.

The surface is read-only: reconciling still happens in the Kick app. Opening a
period calls `GET /platform/v1/bank-reconciliations/:bankReconciliationId`,
which adds the balance breakdown — the book balance (the account's line on the
cash-basis ledger at the closing date, absent when the account isn't mapped to
one), outstanding checks, unreconciled transactions such as deposits in
transit, and manual adjustments. Checks dated within the period count in both
outstanding checks and unreconciled transactions, so the page shows the
figures as reported rather than deriving a difference. A workspace whose plan
doesn't include bank reconciliation answers `403` on both routes, and the tab
shows Kick's message.

## Webhooks

Kick reports things that happen outside an API call as webhooks — that a
Plaid connection stopped syncing (and that it syncs again), that an entity's
lock date changed, that a financial account was created, updated, moved or
deleted, and that tasks were created, updated, changed status, got a comment
or were deleted (task events are batched, up to 100 tasks per delivery). This demo receives them at
`POST /api/demo/v1/webhooks/kick` and does one thing with them: prints them.
Nothing is stored and no resource is refetched, so no screen reacts to an
incoming event.

Configure the endpoint URL and copy its `whsec_...` signing secret in the Kick
app under **Organization → API → Webhooks → Open portal**, then set
`KICK_WEBHOOK_SIGNING_SECRET` and restart the backend. Kick has to be able to
reach the endpoint, so a local backend needs a public tunnel — e.g.
`ngrok http 4001`, registering
`https://<subdomain>.ngrok.app/api/demo/v1/webhooks/kick`.

Deliveries arrive [Svix-signed](https://docs.svix.com/receiving/verifying-payloads/how):
the body is a JSON envelope, and `svix-id`, `svix-timestamp` and
`svix-signature` headers (or their `webhook-` prefixed aliases) sign the raw
request bytes. With the secret set, a delivery whose signature does not verify
is answered `400`; without it deliveries are still logged, marked
`signature=unverified`, which is fine for a local replay and not something to
point a real endpoint at.

A logged delivery looks like this:

```
[webhook] entity.lock_date.changed id=msg_2hT8kQ timestamp=2026-10-16T07:20:00.000Z signature=verified
{
  "event": "entity.lock_date.changed",
  "version": 1,
  "occurredAt": 1792142400,
  "payload": {
    "entityId": "48d9...",
    "workspaceId": "b0a2...",
    "date": "2026-09-30",
    "previousDate": "2026-08-31"
  }
}
```

Every delivery carries the same envelope: `event` names it, `version` versions
the envelope, `occurredAt` is Unix seconds and `payload` is the event's own
shape. The receiver names a delivery by its `event` and checks the payload
against the schemas in `shared/src/schemas/webhook-event.schema.ts`. An event
the demo does not vendor (or whose payload no longer matches) is logged as
`<event> (unknown to this demo)`, and a body that is not an envelope as
`unrecognized payload`; both are still answered `200` — that is what an event
added upstream looks like from here.

With `KICK_WEBHOOK_SIGNING_SECRET` unset you can replay a delivery yourself:

```bash
curl -s -X POST http://localhost:4001/api/demo/v1/webhooks/kick \
  -H 'Content-Type: application/json' \
  -d '{"event":"entity.lock_date.changed","version":1,"occurredAt":1792142400,"payload":{"entityId":"'"$(uuidgen)"'","workspaceId":"'"$(uuidgen)"'","date":"2026-09-30","previousDate":null}}'
```

## Managing the chart of accounts

A chart of accounts belongs to one entity, so the tab picks one and lists its
accounts grouped by class. New accounts are created one at a time, or in bulk
by pasting a block where each line reads `Name, Type` with an optional trailing
code. The fields are read from the right, because an account name may itself
contain commas while a Kick account type never does — so
`Meals, Entertainment, Operating Expenses, 6420` parses as the name "Meals,
Entertainment", the type "Operating Expenses" and the code `6420`. Leaving the
code off lets Kick allocate the next one in the type's range. The bulk call is
atomic: if Kick rejects any account in the batch, none are created.

An existing account accepts four writes, and which of them a given account
allows is not visible on the wire, so all four are always offered and Kick's
own message is shown when it declines:

- **Rename** — an account's type, class and code are fixed once it exists, so
  the name is the only field the update changes besides the group. Renaming an
  account Kick seeded answers `400`.
- **Move between groups** — the same update call takes a `groupId` pointing at
  an account group of the account's type, or `null` to leave its group. The
  Group column offers the eligible groups directly.
- **Archive** (`disable`) and **Restore** (`enable`) retire an account without
  losing history. Archived accounts stay in the listing flagged `isDisabled`
  and drop out of the transactions tab's picker. Role-holder accounts and
  accounts tied to a financial account cannot be archived.
- **Delete** is permanent and answers `409` once the account carries journal
  entries; archiving is the way to retire those.

An entity created with a custom chart of accounts starts with only the accounts
Kick automations require — clearing accounts, uncategorized income and
expenses. Kick seeds them lazily, so they appear the first time this tab reads
the chart.

Once such a chart is set up, **Prepare categorization** asks Kick to map its
built-in bookkeeping categories onto the entity's own accounts, so automatic
transaction categorization posts to them. The mapping is queued (`202`) and
runs in the background; running it again after adding accounts is safe, since
categories that are already mapped keep their account. The wire shape does not
say which entities use a custom chart, so the button is offered for every
entity and Kick's `422` message is shown for one on the standard chart.

## Account groups

Account groups arrange an entity's chart of accounts into a hierarchy for
reporting: a group and every account inside it share one account type, and
groups nest under parents of that same type. The tab lists an entity's groups
in one section per type with children indented, shows how many accounts each
group holds, and offers the full write surface — create (with an optional
parent), rename, move under another parent (the picker never offers the
group's own subtree, which Kick would reject as a cycle), and delete, which
lifts the group's accounts and child groups to its parent rather than removing
them. Accounts are placed into groups from the chart of accounts tab, not
here: membership is a field on the account (`groupId`), written through the
account update call.

## Opening balances

Every account of an entity's chart can carry an opening balance in two
independent parts, each booked against a clearing account (retained earnings,
or owner's capital, unless another is chosen):

- **The main opening balance** — one or more lines dated before the
  bookkeeping start date, by default the day before it. Several lines keep the
  breakdown of a balance made of several pieces.
- **The adjustment** — a single amount booked on the bookkeeping start date,
  for truing up a balance that was off when the books moved to Kick. An account
  can have an adjustment without a main opening balance.

Amounts use the account's natural sign: a positive amount increases the account
(a debit for assets and expenses, a credit for liabilities, equity and income).
When the account is linked to a bank account, that bank account's own start
date takes the place of the entity's in both date rules.

The Opening balances tab picks an entity and joins its opening balance listing
onto its chart, so each row shows both parts. A toggle also shows the accounts
without one, so they can get one. Each part is set and replaced on its own
without touching the other. Deleting removes the adjustment alone or both
parts, along with their journal entries, and answers `409` once the linked bank
account is reconciled. **Set in bulk** sends up to 100 accounts in one atomic
call. Each row books a single-line main balance and/or an adjustment, and a
part left blank keeps whatever the account already has.

An entity with opening balances cannot start an accounting migration, because
Kick answers `409`.

## Transactions and the chart of accounts

A transaction's categorization is a field on the transaction itself:
`accountId` points at an account of its entity's chart of accounts. The
Account column on the transactions tab shows it and turns into a picker on
click; choosing an account (or "Uncategorized") sends
`PATCH .../transactions/:transactionId` with only `accountId`, so nothing else
on the transaction moves. Inside a locked bookkeeping period the API answers
`409` and the message is shown next to the cell.

A chart of accounts belongs to one entity while the transactions listing spans
the whole workspace, so the tab loads the chart of each entity appearing on the
current page. Archived accounts are hidden from the picker unless one is the
current assignment.

There is also an accrual-basis `accrualAccountId`. It is part of the vendored
schemas because `shared/` mirrors the upstream contract, but this demo keeps
cash-basis books only and no screen reads or writes it.

## Transactions and counterparties

A transaction's counterparty is a field on the transaction too:
`counterpartyId`, with the full row embedded as `counterparty` when the listing
is asked for `relations=counterparty`, which the transactions tab and the task
page always do. Its Counterparty column links to the counterparty page and has
a "Change" (or "Assign") button that opens a search over the counterparty
directory. Picking one sends `PATCH .../transactions/:transactionId` with only
`counterpartyId`, and "Remove" sends `null`. Disabled counterparties are not
offered because Kick refuses to assign them, and a transaction matched to a bill
or invoice (`400`) or in a locked period (`409`) shows Kick's message under the
cell. Renaming, disabling, merging or deleting a counterparty refreshes the
transactions.

## Transaction descriptions

A transaction carries three descriptions: `bankDescription` as it arrived from
the bank or provider, an optional `overrideDescription`, and `description`,
which is the override when one is set and the bank description otherwise. The
Description column on the transactions tab and the task page show
`description`. On the transactions tab, the bank description is shown
underneath when an override replaces it. The "Override" (or "Edit override")
button opens a text field. Saving sends `PATCH .../transactions/:transactionId`
with only `overrideDescription`, and "Reset to bank description" (or saving an
empty field) sends `null`. The wire shape doesn't say which transactions are
lines of a split, whose labels are edited in Kick, so the button is offered on
every row. Kick refuses those with `400`, refuses a locked period with `409`,
and its message is shown under the cell.

## Accounting migration

An accounting migration brings an entity's historical books into Kick before
its bookkeeping start date. While a migration is open Kick pauses automatic
transaction enrichment, so the categorization rules generated from the
migrated history apply before live transactions are categorized. An entity
keeps at most one migration, and the Platform API has no single migrate call —
the partner orchestrates three routes:

1. `POST /platform/v1/entities/:entityId/accounting-migration` starts it.
2. `POST .../journal-entries/bulk` pushes the historical journal entries. Only
   cash-ledger lines posted to income or expense accounts and dated in the
   year before the entity's bookkeeping start date feed rule generation.
3. `POST .../accounting-migration/generate-transaction-rules` finalizes the
   migration by queuing rule generation. It runs asynchronously: the
   migration's `enrichmentRulesSeededAt` stays null until it completes, at
   which point enrichment resumes.

The Migration tab does all of this through the demo BFF's own
`POST /api/demo/v1/accounting-migration/run`, which chains the three calls in
one request (reusing an existing migration on a retry). The form collects a
few historical entries — each row books one balanced two-line journal entry:
an amount debited to one account and credited to another, with a description
that rule generation clusters on the way bank descriptions cluster. The tab
then polls the migration until the rules are seeded and lists the entity's
manual journal entries underneath.

## Locks

An entity has at most one lock: a single date through which its books are
closed, inclusive. Kick then refuses changes to the entity's transactions and
journal entries dated on or before it — recategorizing such a transaction in
the Transactions tab answers `409`. The Locks tab lists every entity of the
workspace with its current lock date, and sets or clears it with
`PUT /platform/v1/locks`. The lock listing spans the organization and leaves
unlocked entities out, so the tab narrows it to the workspace and treats an
entity without a lock as unlocked. Every change of the date fires the
`entity.lock_date.changed` webhook (see [Webhooks](#webhooks)).

## Tasks

Tasks and task groups are read-only on the Platform API. The one write is
posting a message to a task's thread. The Tasks tab lists the workspace's tasks
newest first. It filters them by title, status, priority, type, task group,
entity, due date range and whether they are unassigned. It requests the
`assignee` and `completedBy` relations so user names arrive with each task, and
resolves entity and group names from the workspace's entities and task groups.
Tasks internal to another organization working on the same workspace never
appear.

Clicking a task opens its page, which shows:

- The task's details, read with `GET .../tasks/:taskId`.
- The transactions the task covers, for types that reference transactions.
  They come from `metadata.transactionIds` and are read back through the
  transactions listing's `ids` filter.
- The task's message thread, oldest first, with replies nested under the
  message they answer and deleted messages shown as such.

A form under the thread posts a plain-text message to its main timeline,
either `shared` with everyone working on the task or `internal` to your
organization. Platform API messages have no author, and Kick shows them under a
Platform API label.

The Task groups tab lists the groups a task can belong to — global ones shared
by every workspace, the workspace's own and the organization's — sorted by
name, with a scope filter and a search on the name. `isSystem` groups are
managed by Kick.

## Counterparties

The Counterparties tab lists the workspace's counterparty directory: the
counterparties the workspace owns and the global Kick directory entries it
uses. It searches by name and alias and can include disabled counterparties.

"Create counterparty" asks for a name and, optionally, a company name, email
and vendor/customer override, then opens the counterparty's page. Kick
resolves the name the way its app does, and the page says which outcome you
got:

- A new workspace counterparty (201).
- A global Kick directory entry that matched every field you entered, which
  the workspace now uses instead (200).
- A counterparty Kick had already detected from transactions under that name,
  now verified and updated with what you entered (200).

A name that a verified counterparty already has is refused (409
`duplicate_name`). The create route was added to the Platform API in
kickapp/kick#17890; until that is deployed, creating answers 404.

Clicking a counterparty opens its page, read with
`GET .../counterparties/:counterpartyId`, where you can:

- Edit its contact details, address, vendor/customer override, 1099
  eligibility, federal tax classification and note. Only changed fields are
  sent, and an emptied field is cleared.
- Disable or enable it.
- Delete it, or remove a global entry from the workspace. When Kick declines,
  its 409 `reason` decides the follow-up: "Delete anyway" when transactions
  are assigned to it (they are left without a counterparty), "Disable instead"
  when it is used in a locked period or linked to bills or invoices.
- Merge it into another counterparty picked by search. When it is used in a
  locked period, the form offers to merge everything else and disable it.

Global counterparties are shared across Kick, so the Platform API refuses to
update them and the page shows them read-only.

## Catalog items

The Catalog items tab lists the products and services the workspace sells on
invoices, across its entities, filtered by entity, name or SKU, and status
(active, archived or all). Catalog items and invoices both need a workspace
plan with invoicing; on any other plan Kick answers 403 and the tab shows its
message.

"Create catalog item" takes the entity, name, type, SKU, description, a
revenue account copied onto invoice lines made from the item, and an optional
starting price that becomes the default. On a row you can rename the item,
archive or enable it, and delete it. An item used on invoices can't be
deleted (409), so archive it instead: it stays on existing invoices but can't
be added to new ones.

Prices are immutable, so changing one means adding a new price and archiving
the old one. "Prices" opens the item's prices. Adding a default price can
archive the current default in the same request: both changes go in one
ordered `prices` batch, and Kick saves all of it or none. Each price can also
be made the default, archived, enabled or deleted on its own. Kick refuses
(409) a batch that leaves the item without an active price, archives or
deletes the default, or deletes a price used on invoices.

## Invoices

The Invoices tab lists the workspace's invoices from every source (created in
Kick, imported, synced from Stripe, Mercury, Bill.com or QuickBooks), newest
first, filtered by entity, status, source and invoice date range.

"Create invoice" bills an existing counterparty. It takes the entity, an
optional https payment link (the partner owns payment; the link can be added
later from the invoice page), the invoice
and due dates, an optional number (Kick assigns the
entity's next one otherwise), a memo, the lines, and an invoice-level discount
and deposit. A line can start from one of the entity's catalog items, which
fills in its description and default price. A line takes its revenue account
from the line itself, then from the catalog item, then from the entity
default. Tax is set per line. "Save draft" keeps the invoice off the books;
"Create & issue" sends `status: open`, which posts its journal entries.
Creating an invoice never emails it; that is done from the invoice page.

Clicking an invoice opens its page with the lines and totals. What you can do
there depends on where the invoice comes from and its status:

- A draft created in Kick can be edited in full: customer, number, date,
  lines, discount and deposit. Kept lines are sent with their `id` and only
  the fields that changed.
- Its status moves only the ways Kick allows: draft to open; open to paid,
  void or uncollectable; paid back to open; uncollectable to paid or void.
  Paying, voiding and writing off take an optional day.
- Memo, due date and payment link stay editable after the invoice is issued.
  The payment link is only editable on invoices created in Kick. It can also
  be added to one created without a link. A void invoice keeps only its memo
  editable.
- A draft or open invoice created in Kick can be sent by email. "To" starts
  from the customer's email and the subject from the invoice number; cc, bcc,
  reply-to, a message and the PDF attachment are optional. Blank fields fall
  back to what Kick saved on the invoice, and Kick remembers the fields sent.
  Sending a draft issues it once the email goes out, so it asks first. Kick
  picks the sender, and the page shows the email's status when the request
  returned.
- Stripe, Mercury and Bill.com invoices belong to the provider, so the page
  only edits their memo.
- A draft created in Kick, imported, or created over MCP can be deleted.

## Reports

The Reports tab covers all five Platform API reports — profit and loss, balance
sheet, cash flow, trial balance and general ledger. Reports are scoped to a
single entity rather than a workspace, so the tab picks one. The date range is
inclusive, and `groupBy` splits it into weekly/monthly/quarterly/yearly columns
without changing the response shape; the general ledger lists individual
postings instead of period aggregates and so offers no grouping. Everything is
requested on the cash basis.

## Project layout

```
shared/    Vendored Platform API contract + Zod schemas (ts-rest), used by both sides
backend/   Express BFF: authenticates to Kick, passes requests/errors through,
           logs incoming webhooks
frontend/  React app: workspaces list/create/change-plan, then per-workspace entities,
           chart of accounts, account groups, opening balances, Plaid connections,
           financial accounts, bank reconciliations, transactions, counterparties,
           catalog items, invoices,
           tasks, task groups, locks, accounting migration and reports tabs
```

See [AGENTS.md](AGENTS.md) for a guide aimed at coding agents extending this
project (e.g. adding the classes or ledgers resources).
