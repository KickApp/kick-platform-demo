import { initContract } from "@ts-rest/core";
import { errorMessageSchema } from "../schemas/error.schema";
import { platformPaginationQuerySchema } from "../schemas/pagination.schema";
import {
    platformAccountingMigrationPathParamsSchema,
    platformAccountingMigrationResponseSchema,
} from "../schemas/accounting-migration.schema";
import {
    platformBankReconciliationPathParamsSchema,
    platformBankReconciliationResponseSchema,
    platformBankReconciliationsListQuerySchema,
    platformBankReconciliationsListResponseSchema,
} from "../schemas/bank-reconciliation.schema";
import {
    platformJournalEntriesBulkCreateBodySchema,
    platformJournalEntriesBulkCreateResponseSchema,
    platformJournalEntriesListQuerySchema,
    platformJournalEntriesListResponseSchema,
    platformJournalEntriesPathParamsSchema,
} from "../schemas/journal-entry.schema";
import {
    platformAccountGroupPathParamsSchema,
    platformAccountGroupResponseSchema,
    platformAccountGroupsListQuerySchema,
    platformAccountGroupsListResponseSchema,
    platformAccountGroupsPathParamsSchema,
    platformCreateAccountGroupBodySchema,
    platformUpdateAccountGroupBodySchema,
} from "../schemas/account-group.schema";
import {
    platformAccountPathParamsSchema,
    platformAccountResponseSchema,
    platformBulkCreateAccountsBodySchema,
    platformBulkCreateAccountsResponseSchema,
    platformChartOfAccountsListQuerySchema,
    platformChartOfAccountsListResponseSchema,
    platformChartOfAccountsPathParamsSchema,
    platformCreateAccountBodySchema,
    platformMergeAccountsBlockedResponseSchema,
    platformMergeAccountsBodySchema,
    platformUpdateAccountBodySchema,
} from "../schemas/chart-of-accounts.schema";
import {
    platformAccountOpeningBalanceResponseSchema,
    platformBulkSetOpeningBalancesBodySchema,
    platformBulkSetOpeningBalancesResponseSchema,
    platformOpeningBalanceAdjustmentSetBodySchema,
    platformOpeningBalancePathParamsSchema,
    platformOpeningBalanceSetBodySchema,
    platformOpeningBalancesListQuerySchema,
    platformOpeningBalancesListResponseSchema,
    platformOpeningBalancesPathParamsSchema,
} from "../schemas/opening-balance.schema";
import {
    platformCounterpartiesListQuerySchema,
    platformCounterpartiesListResponseSchema,
    platformCounterpartiesPathParamsSchema,
    platformCounterpartyConflictSchema,
    platformCounterpartyCreateBodySchema,
    platformCounterpartyDeleteQuerySchema,
    platformCounterpartyMergeBodySchema,
    platformCounterpartyPathParamsSchema,
    platformCounterpartyResponseSchema,
    platformCounterpartyUpdateBodySchema,
} from "../schemas/counterparty.schema";
import {
    platformCatalogItemCreateBodySchema,
    platformCatalogItemPathParamsSchema,
    platformCatalogItemResponseSchema,
    platformCatalogItemsListQuerySchema,
    platformCatalogItemsListResponseSchema,
    platformCatalogItemsPathParamsSchema,
    platformCatalogItemUpdateBodySchema,
} from "../schemas/catalog-item.schema";
import {
    platformInvoiceCreateBodySchema,
    platformInvoicePathParamsSchema,
    platformInvoiceResponseSchema,
    platformInvoicesListQuerySchema,
    platformInvoicesListResponseSchema,
    platformInvoicesPathParamsSchema,
    platformInvoiceUpdateBodySchema,
} from "../schemas/invoice.schema";
import {
    platformInvoiceSendBodySchema,
    platformInvoiceSendResponseSchema,
} from "../schemas/invoice-email.schema";
import {
    createPlatformEntityBodySchema,
    platformEntitiesListQuerySchema,
    platformEntitiesListResponseSchema,
    platformEntityPathParamsSchema,
    platformEntityResponseSchema,
    updatePlatformEntityBodySchema,
} from "../schemas/entity.schema";
import {
    platformLockResponseSchema,
    platformLocksListQuerySchema,
    platformLocksListResponseSchema,
    platformSetLockBodySchema,
} from "../schemas/lock.schema";
import {
    platformFinancialAccountDeleteQuerySchema,
    platformFinancialAccountMoveBodySchema,
    platformFinancialAccountPathParamsSchema,
    platformFinancialAccountResponseSchema,
    platformFinancialAccountsListQuerySchema,
    platformFinancialAccountsListResponseSchema,
    platformFinancialAccountUpdateBodySchema,
} from "../schemas/financial-account.schema";
import {
    platformBalanceSheetResponseSchema,
    platformCashFlowResponseSchema,
    platformGeneralLedgerQuerySchema,
    platformGeneralLedgerResponseSchema,
    platformProfitAndLossResponseSchema,
    platformReportPathParamsSchema,
    platformReportQuerySchema,
    platformTrialBalanceResponseSchema,
} from "../schemas/report.schema";
import {
    createPlatformPlaidConnectionBodySchema,
    platformPlaidConnectionListQuerySchema,
    platformPlaidConnectionListResponseSchema,
    platformPlaidConnectionPathParamsSchema,
    platformPlaidConnectionResponseSchema,
} from "../schemas/plaid-connection.schema";
import {
    createPlatformStripeConnectionBodySchema,
    platformStripeConnectionPathParamsSchema,
    platformStripeConnectionResponseSchema,
} from "../schemas/stripe-connection.schema";
import {
    platformTransactionPathParamsSchema,
    platformTransactionRelationsQuerySchema,
    platformTransactionResponseSchema,
    platformTransactionsListQuerySchema,
    platformTransactionsListResponseSchema,
    platformTransactionsPathParamsSchema,
    platformTransactionUpdateBodySchema,
} from "../schemas/transaction.schema";
import {
    platformTaskPathParamsSchema,
    platformTaskRelationsQuerySchema,
    platformTaskResponseSchema,
    platformTasksListQuerySchema,
    platformTasksListResponseSchema,
    platformTasksPathParamsSchema,
} from "../schemas/task.schema";
import {
    platformCreateTaskMessageBodySchema,
    platformTaskMessageResponseSchema,
    platformTaskMessagesListQuerySchema,
    platformTaskMessagesListResponseSchema,
    platformTaskMessagesPathParamsSchema,
} from "../schemas/task-message.schema";
import {
    platformTaskGroupsListQuerySchema,
    platformTaskGroupsListResponseSchema,
    platformTaskGroupsPathParamsSchema,
} from "../schemas/task-group.schema";
import {
    createPlatformWorkspaceBodySchema,
    platformWorkspacePathParamsSchema,
    platformWorkspaceResponseSchema,
    platformWorkspacesListResponseSchema,
    updatePlatformWorkspaceBodySchema,
} from "../schemas/workspace.schema";
import { platformOrganizationResponseSchema } from "../schemas/organization.schema";

const c = initContract();

/**
 * Vendored mirror of the Kick Platform API, restricted to the resources this
 * demo uses. Paths match the upstream API
 * exactly, so the same contract drives both the backend's upstream client
 * (base `https://use-dev.kick.co/api`) and the frontend's client against the
 * BFF (base `/api`).
 *
 * Error responses are declared as the superset {400, 401, 403, 404, 409, 422,
 * 429} on every route so the BFF can pass upstream errors through uniformly;
 * Kick answers 403 to writes on a workspace on the Read-only plan.
 * Deleting a Plaid connection, updating a transaction dated on or before the
 * entity's lock date, deleting an account that has journal entries and a
 * blocked account merge, a second accounting migration and triggering its rule
 * generation twice, a financial-account date change blocked by reconciliations
 * or an opening balance, deleting a financial account that manual journal
 * entries post to, deleting an opening balance of a reconciled bank account
 * and two concurrent opening balance writes to the same account, and blocked
 * counterparty creates, updates, deletes and merges, catalog item writes (a
 * duplicate name, a refused price batch, deleting an item used on invoices)
 * and invoice writes dated in a locked period are the routes that actually
 * answer 409 today; the account merge (structured blockers) and the counterparty
 * writes (a `reason`) are the ones whose 409 body is richer than plain
 * `{ message }`. Preparing categorization for an entity that is not on a
 * custom chart of accounts and generating migration transaction rules for an
 * ineligible workspace are the routes that answer 422. Sending an invoice
 * also declares 503 (Kick couldn't run its outbound email check), on that
 * route only.
 */
const errorResponses = {
    400: errorMessageSchema,
    401: errorMessageSchema,
    403: errorMessageSchema,
    404: errorMessageSchema,
    409: errorMessageSchema,
    422: errorMessageSchema,
    429: errorMessageSchema,
};

const workspacesContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            query: platformPaginationQuerySchema,
            responses: {
                200: platformWorkspacesListResponseSchema,
                ...errorResponses,
            },
        },
        create: {
            method: "POST",
            path: "",
            body: createPlatformWorkspaceBodySchema,
            responses: {
                201: platformWorkspaceResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:workspaceId",
            pathParams: platformWorkspacePathParamsSchema,
            responses: {
                200: platformWorkspaceResponseSchema,
                ...errorResponses,
            },
        },
        // Changes the plan and/or replaces the metadata. Changing the plan
        // requires the organization to own the workspace billing.
        update: {
            method: "PATCH",
            path: "/:workspaceId",
            pathParams: platformWorkspacePathParamsSchema,
            body: updatePlatformWorkspaceBodySchema,
            responses: {
                200: platformWorkspaceResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/workspaces" },
);

/**
 * The organization is the token's principal, so the route takes no id: it
 * returns the organization behind the access token, including the plans it may
 * assign to a client workspace (which drives the plan pickers).
 */
const organizationContract = c.router(
    {
        get: {
            method: "GET",
            path: "",
            responses: {
                200: platformOrganizationResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/organization" },
);

/**
 * Entities are listed per workspace (`workspaceId` query) and created in one
 * (`workspaceId` body). The upstream `delete` (permanent, with every account,
 * transaction and document of the entity) is deliberately not vendored.
 */
const entitiesContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            query: platformEntitiesListQuerySchema,
            responses: {
                200: platformEntitiesListResponseSchema,
                ...errorResponses,
            },
        },
        create: {
            method: "POST",
            path: "",
            body: createPlatformEntityBodySchema,
            responses: {
                201: platformEntityResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:entityId",
            pathParams: platformEntityPathParamsSchema,
            responses: {
                200: platformEntityResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:entityId",
            pathParams: platformEntityPathParamsSchema,
            body: updatePlatformEntityBodySchema,
            responses: {
                200: platformEntityResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/entities" },
);

/**
 * The partner runs Plaid Link under its own credentials and passes Kick the
 * resulting processor token, so creation needs no link/public token exchange.
 * Listing is scoped to one workspace and only ever returns the connections the
 * partner created.
 */
const plaidConnectionsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            query: platformPlaidConnectionListQuerySchema,
            responses: {
                200: platformPlaidConnectionListResponseSchema,
                ...errorResponses,
            },
        },
        create: {
            method: "POST",
            path: "",
            body: createPlatformPlaidConnectionBodySchema,
            responses: {
                201: platformPlaidConnectionResponseSchema,
                ...errorResponses,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:connectionId",
            pathParams: platformPlaidConnectionPathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/plaid-connections" },
);

/**
 * The partner connects an account of its own Stripe platform by its `acct_...`
 * id, and Kick reads it with the Stripe API key stored in the organization's
 * API settings — there is no OAuth grant. Upstream has no list or delete: the
 * created account is read and deleted through the financial accounts routes.
 */
const stripeConnectionsContract = c.router(
    {
        create: {
            method: "POST",
            path: "",
            body: createPlatformStripeConnectionBodySchema,
            responses: {
                201: platformStripeConnectionResponseSchema,
                ...errorResponses,
            },
        },
        markFixed: {
            method: "POST",
            path: "/:connectionId/mark-fixed",
            pathParams: platformStripeConnectionPathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/stripe-connections" },
);

/**
 * Transactions are read across every entity of a workspace, so the routes are
 * nested under the workspace uuid. `update` only touches the fields present in
 * the body, which is how the demo reassigns a transaction's account without
 * disturbing anything else. Retrieving a single transaction is not vendored:
 * the listing already carries the whole row.
 */
const transactionsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformTransactionsPathParamsSchema,
            query: platformTransactionsListQuerySchema,
            responses: {
                200: platformTransactionsListResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:transactionId",
            pathParams: platformTransactionPathParamsSchema,
            query: platformTransactionRelationsQuerySchema,
            body: platformTransactionUpdateBodySchema,
            responses: {
                200: platformTransactionResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/workspaces/:workspaceId/transactions" },
);

/**
 * Financial accounts of every source (integrations, file imports, manual).
 * `list` covers every entity of the workspace given by its `workspaceId`
 * query; the other routes address a single account by its uuid. There is no
 * upstream `get`: the listing carries the whole row. `update` touches only the fields present in the body, `move`
 * reassigns the account to another entity of the same workspace, and `delete`
 * is permanent and takes the account's transactions with it.
 */
const financialAccountsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            query: platformFinancialAccountsListQuerySchema,
            responses: {
                200: platformFinancialAccountsListResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:financialAccountId",
            pathParams: platformFinancialAccountPathParamsSchema,
            body: platformFinancialAccountUpdateBodySchema,
            responses: {
                200: platformFinancialAccountResponseSchema,
                ...errorResponses,
            },
        },
        move: {
            method: "POST",
            path: "/:financialAccountId/move",
            pathParams: platformFinancialAccountPathParamsSchema,
            body: platformFinancialAccountMoveBodySchema,
            responses: {
                200: platformFinancialAccountResponseSchema,
                ...errorResponses,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:financialAccountId",
            pathParams: platformFinancialAccountPathParamsSchema,
            query: platformFinancialAccountDeleteQuerySchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/financial-accounts" },
);

/**
 * Bank reconciliations are read-only on the Platform API. Like financial
 * accounts they sit at the top level: `list` names its workspace in a required
 * `workspaceId` query param and `get` addresses one reconciliation by its uuid,
 * adding the period's balance breakdown. A workspace whose plan does not
 * include bank reconciliation answers 403 on both.
 */
const bankReconciliationsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            query: platformBankReconciliationsListQuerySchema,
            responses: {
                200: platformBankReconciliationsListResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:bankReconciliationId",
            pathParams: platformBankReconciliationPathParamsSchema,
            responses: {
                200: platformBankReconciliationResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/bank-reconciliations" },
);

/**
 * A chart of accounts belongs to a single entity, so the route is nested under
 * the entity uuid. Retrieving a single account is not vendored: the listing
 * already carries the whole row. `update` renames and nothing else — an
 * account's type, class and code are fixed once it exists — and an account
 * with journal entries answers 409 on delete, so `disable` archives it
 * instead. `merge` folds one account into another and deletes the source.
 */
const chartOfAccountsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformChartOfAccountsPathParamsSchema,
            query: platformChartOfAccountsListQuerySchema,
            responses: {
                200: platformChartOfAccountsListResponseSchema,
                ...errorResponses,
            },
        },
        create: {
            method: "POST",
            path: "",
            pathParams: platformChartOfAccountsPathParamsSchema,
            body: platformCreateAccountBodySchema,
            responses: {
                201: platformAccountResponseSchema,
                ...errorResponses,
            },
        },
        bulkCreate: {
            method: "POST",
            path: "/bulk",
            pathParams: platformChartOfAccountsPathParamsSchema,
            body: platformBulkCreateAccountsBodySchema,
            responses: {
                201: platformBulkCreateAccountsResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:accountId",
            pathParams: platformAccountPathParamsSchema,
            body: platformUpdateAccountBodySchema,
            responses: {
                200: platformAccountResponseSchema,
                ...errorResponses,
            },
        },
        disable: {
            method: "POST",
            path: "/:accountId/disable",
            pathParams: platformAccountPathParamsSchema,
            body: c.noBody(),
            responses: {
                200: platformAccountResponseSchema,
                ...errorResponses,
            },
        },
        enable: {
            method: "POST",
            path: "/:accountId/enable",
            pathParams: platformAccountPathParamsSchema,
            body: c.noBody(),
            responses: {
                200: platformAccountResponseSchema,
                ...errorResponses,
            },
        },
        // Moves every reference from the source account to the target and
        // deletes the source. A merge blocked by the accounts' state answers
        // 409 with the list of blockers instead of plain `{ message }`.
        merge: {
            method: "POST",
            path: "/merge",
            pathParams: platformChartOfAccountsPathParamsSchema,
            body: platformMergeAccountsBodySchema,
            responses: {
                200: platformAccountResponseSchema,
                ...errorResponses,
                409: platformMergeAccountsBlockedResponseSchema,
            },
        },
        // Queues the mapping of Kick's built-in categories onto a custom
        // chart of accounts. Asynchronous, idempotent, and refused with 422
        // for entities on the standard chart.
        prepareCategorization: {
            method: "POST",
            path: "/prepare-categorization",
            pathParams: platformChartOfAccountsPathParamsSchema,
            body: c.noBody(),
            responses: {
                202: c.noBody(),
                ...errorResponses,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:accountId",
            pathParams: platformAccountPathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/entities/:entityId/chart-of-accounts" },
);

/**
 * Account groups organize an entity's chart of accounts into a hierarchy, so
 * the routes nest under the entity uuid like the chart itself. Retrieving a
 * single group is not vendored: the listing already carries the whole row.
 * A group's type is fixed once it exists — `update` renames and/or re-parents
 * (null re-roots at the top level) — and `delete` lifts the group's accounts
 * and child groups to its parent instead of deleting them.
 */
const accountGroupsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformAccountGroupsPathParamsSchema,
            query: platformAccountGroupsListQuerySchema,
            responses: {
                200: platformAccountGroupsListResponseSchema,
                ...errorResponses,
            },
        },
        create: {
            method: "POST",
            path: "",
            pathParams: platformAccountGroupsPathParamsSchema,
            body: platformCreateAccountGroupBodySchema,
            responses: {
                201: platformAccountGroupResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:groupId",
            pathParams: platformAccountGroupPathParamsSchema,
            body: platformUpdateAccountGroupBodySchema,
            responses: {
                200: platformAccountGroupResponseSchema,
                ...errorResponses,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:groupId",
            pathParams: platformAccountGroupPathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/entities/:entityId/account-groups" },
);

/**
 * Opening balances belong to the accounts of one entity's chart, so the
 * routes nest under the entity uuid and are keyed by the account uuid. An
 * account has two independent parts — the main opening balance (lines booked
 * before the bookkeeping start date) and the adjustment (one amount booked on
 * it) — and each write route replaces one part while leaving the other alone.
 * `delete` removes both parts; `deleteAdjustment` keeps the main one. The
 * listing only carries accounts with at least one part, and `get` answers 404
 * for an account with neither.
 */
const openingBalancesContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformOpeningBalancesPathParamsSchema,
            query: platformOpeningBalancesListQuerySchema,
            responses: {
                200: platformOpeningBalancesListResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:accountId",
            pathParams: platformOpeningBalancePathParamsSchema,
            responses: {
                200: platformAccountOpeningBalanceResponseSchema,
                ...errorResponses,
            },
        },
        set: {
            method: "PUT",
            path: "/:accountId",
            pathParams: platformOpeningBalancePathParamsSchema,
            body: platformOpeningBalanceSetBodySchema,
            responses: {
                200: platformAccountOpeningBalanceResponseSchema,
                ...errorResponses,
            },
        },
        setAdjustment: {
            method: "PUT",
            path: "/:accountId/adjustment",
            pathParams: platformOpeningBalancePathParamsSchema,
            body: platformOpeningBalanceAdjustmentSetBodySchema,
            responses: {
                200: platformAccountOpeningBalanceResponseSchema,
                ...errorResponses,
            },
        },
        deleteAdjustment: {
            method: "DELETE",
            path: "/:accountId/adjustment",
            pathParams: platformOpeningBalancePathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:accountId",
            pathParams: platformOpeningBalancePathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
        // Atomic upstream: if any item fails validation, nothing is saved.
        bulkSet: {
            method: "POST",
            path: "/bulk",
            pathParams: platformOpeningBalancesPathParamsSchema,
            body: platformBulkSetOpeningBalancesBodySchema,
            responses: {
                200: platformBulkSetOpeningBalancesResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/entities/:entityId/opening-balances" },
);

/**
 * An entity keeps at most one accounting migration, so the resource is
 * singular under the entity uuid. The intended flow: create the migration
 * first (it pauses automatic transaction enrichment so half-seeded rules never
 * race live categorization), push the historical journal entries through the
 * journal-entries routes, then trigger transaction-rule generation and poll
 * `enrichmentRulesSeededAt` until it flips. `generateTransactionRules` answers
 * 422 when the workspace is ineligible for rule generation.
 */
const accountingMigrationContract = c.router(
    {
        create: {
            method: "POST",
            path: "",
            pathParams: platformAccountingMigrationPathParamsSchema,
            body: c.noBody(),
            responses: {
                201: platformAccountingMigrationResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "",
            pathParams: platformAccountingMigrationPathParamsSchema,
            responses: {
                200: platformAccountingMigrationResponseSchema,
                ...errorResponses,
            },
        },
        generateTransactionRules: {
            method: "POST",
            path: "/generate-transaction-rules",
            pathParams: platformAccountingMigrationPathParamsSchema,
            body: c.noBody(),
            responses: {
                202: platformAccountingMigrationResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/entities/:entityId/accounting-migration" },
);

/**
 * Manual journal entries of one entity's accounting ledger. Only `list` and
 * the atomic `bulkCreate` are vendored — the single get/create/update/delete
 * stay a deliberate gap, since the demo only pushes historical entries in bulk
 * during an accounting migration and reads them back as a listing.
 */
const journalEntriesContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformJournalEntriesPathParamsSchema,
            query: platformJournalEntriesListQuerySchema,
            responses: {
                200: platformJournalEntriesListResponseSchema,
                ...errorResponses,
            },
        },
        bulkCreate: {
            method: "POST",
            path: "/bulk",
            pathParams: platformJournalEntriesPathParamsSchema,
            body: platformJournalEntriesBulkCreateBodySchema,
            responses: {
                201: platformJournalEntriesBulkCreateResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/entities/:entityId/journal-entries" },
);

/**
 * Reports are scoped to a single entity and a single date range. `groupBy`
 * splits that range into columns without changing the response shape; the
 * general ledger lists individual postings instead of period aggregates and so
 * is the one report that takes no `groupBy`.
 */
const reportsContract = c.router(
    {
        profitAndLoss: {
            method: "GET",
            path: "/profit-and-loss",
            pathParams: platformReportPathParamsSchema,
            query: platformReportQuerySchema,
            responses: {
                200: platformProfitAndLossResponseSchema,
                ...errorResponses,
            },
        },
        balanceSheet: {
            method: "GET",
            path: "/balance-sheet",
            pathParams: platformReportPathParamsSchema,
            query: platformReportQuerySchema,
            responses: {
                200: platformBalanceSheetResponseSchema,
                ...errorResponses,
            },
        },
        cashFlow: {
            method: "GET",
            path: "/cash-flow",
            pathParams: platformReportPathParamsSchema,
            query: platformReportQuerySchema,
            responses: {
                200: platformCashFlowResponseSchema,
                ...errorResponses,
            },
        },
        trialBalance: {
            method: "GET",
            path: "/trial-balance",
            pathParams: platformReportPathParamsSchema,
            query: platformReportQuerySchema,
            responses: {
                200: platformTrialBalanceResponseSchema,
                ...errorResponses,
            },
        },
        generalLedger: {
            method: "GET",
            path: "/general-ledger",
            pathParams: platformReportPathParamsSchema,
            query: platformGeneralLedgerQuerySchema,
            responses: {
                200: platformGeneralLedgerResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/entities/:entityId/reports" },
);

/**
 * Locks sit at the organization level rather than nesting under a workspace or
 * entity path: `list` takes a required `workspaceId` (plus optional
 * `entityIds`) in the query and leaves unlocked entities out, and `set`
 * addresses its entity in the body. A null `date` unlocks the entity; a changed date fires the
 * `entity.lock_date.changed` webhook.
 */
const locksContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            query: platformLocksListQuerySchema,
            responses: {
                200: platformLocksListResponseSchema,
                ...errorResponses,
            },
        },
        set: {
            method: "PUT",
            path: "",
            body: platformSetLockBodySchema,
            responses: {
                200: platformLockResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/locks" },
);

/**
 * Tasks themselves are read-only on the Platform API; the one write is posting
 * a message to a task's thread. Tasks internal to another organization working
 * on the same workspace are left out upstream and read as 404.
 */
const tasksContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformTasksPathParamsSchema,
            query: platformTasksListQuerySchema,
            responses: {
                200: platformTasksListResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:taskId",
            pathParams: platformTaskPathParamsSchema,
            query: platformTaskRelationsQuerySchema,
            responses: {
                200: platformTaskResponseSchema,
                ...errorResponses,
            },
        },
        listMessages: {
            method: "GET",
            path: "/:taskId/messages",
            pathParams: platformTaskMessagesPathParamsSchema,
            query: platformTaskMessagesListQuerySchema,
            responses: {
                200: platformTaskMessagesListResponseSchema,
                ...errorResponses,
            },
        },
        createMessage: {
            method: "POST",
            path: "/:taskId/messages",
            pathParams: platformTaskMessagesPathParamsSchema,
            body: platformCreateTaskMessageBodySchema,
            responses: {
                201: platformTaskMessageResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/workspaces/:workspaceId/tasks" },
);

/** Task groups are read-only too: a workspace-scoped listing. */
const taskGroupsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformTaskGroupsPathParamsSchema,
            query: platformTaskGroupsListQuerySchema,
            responses: {
                200: platformTaskGroupsListResponseSchema,
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/workspaces/:workspaceId/task-groups" },
);

/**
 * Counterparties shown in a workspace's directory: its own, plus the global
 * Kick directory entries it uses. `create` answers 201 for a new counterparty
 * and 200 when Kick resolved the name to one it already had. The four writes
 * answer 409 with a `reason` on top of `{ message }`.
 */
const counterpartiesContract = c.router(
    {
        create: {
            method: "POST",
            path: "",
            pathParams: platformCounterpartiesPathParamsSchema,
            body: platformCounterpartyCreateBodySchema,
            responses: {
                200: platformCounterpartyResponseSchema,
                201: platformCounterpartyResponseSchema,
                ...errorResponses,
                409: platformCounterpartyConflictSchema,
            },
        },
        list: {
            method: "GET",
            path: "",
            pathParams: platformCounterpartiesPathParamsSchema,
            query: platformCounterpartiesListQuerySchema,
            responses: {
                200: platformCounterpartiesListResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:counterpartyId",
            pathParams: platformCounterpartyPathParamsSchema,
            responses: {
                200: platformCounterpartyResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:counterpartyId",
            pathParams: platformCounterpartyPathParamsSchema,
            body: platformCounterpartyUpdateBodySchema,
            responses: {
                200: platformCounterpartyResponseSchema,
                ...errorResponses,
                409: platformCounterpartyConflictSchema,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:counterpartyId",
            pathParams: platformCounterpartyPathParamsSchema,
            query: platformCounterpartyDeleteQuerySchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
                409: platformCounterpartyConflictSchema,
            },
        },
        merge: {
            method: "POST",
            path: "/merge",
            pathParams: platformCounterpartiesPathParamsSchema,
            body: platformCounterpartyMergeBodySchema,
            responses: {
                200: c.noBody(),
                ...errorResponses,
                409: platformCounterpartyConflictSchema,
            },
        },
    },
    { pathPrefix: "/platform/v1/workspaces/:workspaceId/counterparties" },
);

/**
 * Products and services an entity sells on invoices, listed across the
 * workspace. Prices live on the item and change only through `create` and
 * `update`. A duplicate active name, a refused price batch, and deleting an
 * item used on invoices answer 409.
 */
const catalogItemsContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformCatalogItemsPathParamsSchema,
            query: platformCatalogItemsListQuerySchema,
            responses: {
                200: platformCatalogItemsListResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:catalogItemId",
            pathParams: platformCatalogItemPathParamsSchema,
            responses: {
                200: platformCatalogItemResponseSchema,
                ...errorResponses,
            },
        },
        create: {
            method: "POST",
            path: "",
            pathParams: platformCatalogItemsPathParamsSchema,
            body: platformCatalogItemCreateBodySchema,
            responses: {
                201: platformCatalogItemResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:catalogItemId",
            pathParams: platformCatalogItemPathParamsSchema,
            body: platformCatalogItemUpdateBodySchema,
            responses: {
                200: platformCatalogItemResponseSchema,
                ...errorResponses,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:catalogItemId",
            pathParams: platformCatalogItemPathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/workspaces/:workspaceId/catalog-items" },
);

/**
 * Invoices from every source: created in Kick, imported, and synced from
 * providers. A date in a locked period answers 409; `delete` only works on a
 * draft of a deletable source and answers 400 otherwise.
 */
const invoicesContract = c.router(
    {
        list: {
            method: "GET",
            path: "",
            pathParams: platformInvoicesPathParamsSchema,
            query: platformInvoicesListQuerySchema,
            responses: {
                200: platformInvoicesListResponseSchema,
                ...errorResponses,
            },
        },
        get: {
            method: "GET",
            path: "/:invoiceId",
            pathParams: platformInvoicePathParamsSchema,
            responses: {
                200: platformInvoiceResponseSchema,
                ...errorResponses,
            },
        },
        create: {
            method: "POST",
            path: "",
            pathParams: platformInvoicesPathParamsSchema,
            body: platformInvoiceCreateBodySchema,
            responses: {
                201: platformInvoiceResponseSchema,
                ...errorResponses,
            },
        },
        update: {
            method: "PATCH",
            path: "/:invoiceId",
            pathParams: platformInvoicePathParamsSchema,
            body: platformInvoiceUpdateBodySchema,
            responses: {
                200: platformInvoiceResponseSchema,
                ...errorResponses,
            },
        },
        send: {
            method: "POST",
            path: "/:invoiceId/send",
            pathParams: platformInvoicePathParamsSchema,
            body: platformInvoiceSendBodySchema,
            responses: {
                200: platformInvoiceSendResponseSchema,
                ...errorResponses,
                503: errorMessageSchema,
            },
        },
        delete: {
            method: "DELETE",
            path: "/:invoiceId",
            pathParams: platformInvoicePathParamsSchema,
            body: c.noBody(),
            responses: {
                200: c.noBody(),
                ...errorResponses,
            },
        },
    },
    { pathPrefix: "/platform/v1/workspaces/:workspaceId/invoices" },
);

export const platformContract = c.router({
    organization: organizationContract,
    workspaces: workspacesContract,
    entities: entitiesContract,
    plaidConnections: plaidConnectionsContract,
    stripeConnections: stripeConnectionsContract,
    transactions: transactionsContract,
    financialAccounts: financialAccountsContract,
    bankReconciliations: bankReconciliationsContract,
    chartOfAccounts: chartOfAccountsContract,
    accountGroups: accountGroupsContract,
    openingBalances: openingBalancesContract,
    accountingMigration: accountingMigrationContract,
    journalEntries: journalEntriesContract,
    reports: reportsContract,
    locks: locksContract,
    tasks: tasksContract,
    taskGroups: taskGroupsContract,
    counterparties: counterpartiesContract,
    catalogItems: catalogItemsContract,
    invoices: invoicesContract,
});
