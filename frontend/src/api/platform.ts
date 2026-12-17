import { initClient } from "@ts-rest/core";
import {
    PLATFORM_PAGE_LIMIT_MAX,
    platformContract,
    type CreatePlatformEntityBody,
    type CreatePlatformStripeConnectionBody,
    type CreatePlatformWorkspaceBody,
    type LedgerBasis,
    type PlatformAccount,
    type PlatformAccountGroup,
    type PlatformAccountingMigration,
    type PlatformAccountOpeningBalance,
    type PlatformBulkCreateAccountsBody,
    type PlatformBulkSetOpeningBalancesBody,
    type PlatformCreateAccountBody,
    type PlatformCreateAccountGroupBody,
    type PlatformCounterpartiesListQuery,
    type PlatformCounterpartyCreateBody,
    type PlatformCounterpartyMergeBody,
    type PlatformCounterpartyUpdateBody,
    type PlatformFinancialAccount,
    type PlatformFinancialAccountUpdateBody,
    type PlatformLock,
    type PlatformMergeAccountsBody,
    type PlatformOpeningBalanceAdjustmentSetBody,
    type PlatformOpeningBalanceSetBody,
    type PlatformSetLockBody,
    type PlatformCreateTaskMessageBody,
    type PlatformTaskGroupsListQuery,
    type PlatformTaskMessagesListQuery,
    type PlatformTaskRelationsQuery,
    type PlatformTasksListQuery,
    type PlatformTransactionUpdateBody,
    type PlatformUpdateAccountBody,
    type TransactionRelation,
    type PlatformUpdateAccountGroupBody,
    type ReportGroupBy,
    type UpdatePlatformWorkspaceBody,
} from "@kick-demo/shared";
import { ApiError, CounterpartyConflictError, toApiError } from "./errors";

/**
 * Client against the demo BFF, which mirrors the Kick Platform API contract
 * under `/api` (proxied to the backend by the Vite dev server).
 */
export const api = initClient(platformContract, { baseUrl: "/api" });

/**
 * The organization behind the access token; its `allowedPlans` is what every
 * plan picker offers.
 */
export async function fetchOrganization() {
    const result = await api.organization.get();
    if (result.status === 200) {
        return result.body.organization;
    }
    throw toApiError(result);
}

export async function fetchWorkspaces(query: {
    limit: number;
    offset: number;
}) {
    const result = await api.workspaces.list({ query });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

export async function fetchWorkspace(workspaceId: string) {
    const result = await api.workspaces.get({ params: { workspaceId } });
    if (result.status === 200) {
        return result.body.workspace;
    }
    throw toApiError(result);
}

export async function createWorkspace(body: CreatePlatformWorkspaceBody) {
    const result = await api.workspaces.create({ body });
    if (result.status === 201) {
        return result.body.workspace;
    }
    throw toApiError(result);
}

/**
 * Changes the plan (effective immediately) and/or replaces the metadata; only
 * the fields present in the body are touched.
 */
export async function updateWorkspace({
    workspaceId,
    body,
}: {
    workspaceId: string;
    body: UpdatePlatformWorkspaceBody;
}) {
    const result = await api.workspaces.update({
        params: { workspaceId },
        body,
    });
    if (result.status === 200) {
        return result.body.workspace;
    }
    throw toApiError(result);
}

export async function fetchEntities(query: {
    workspaceId: string;
    limit: number;
    offset: number;
}) {
    const result = await api.entities.list({ query });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

export async function createEntity(body: CreatePlatformEntityBody) {
    const result = await api.entities.create({ body });
    if (result.status === 201) {
        return result.body.entity;
    }
    throw toApiError(result);
}

export async function fetchPlaidConnections(query: {
    workspaceId: string;
    entityIds?: string[];
    limit: number;
    offset: number;
}) {
    const result = await api.plaidConnections.list({ query });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

export async function deletePlaidConnection(connectionId: string) {
    const result = await api.plaidConnections.delete({
        params: { connectionId },
    });
    if (result.status === 200) {
        return;
    }
    throw toApiError(result);
}

/** The Stripe account id is typed in by hand: the demo has no Stripe flow. */
export async function createStripeConnection(
    body: CreatePlatformStripeConnectionBody,
) {
    const result = await api.stripeConnections.create({ body });
    if (result.status === 201) {
        return result.body;
    }
    throw toApiError(result);
}

export async function fetchTransactions(query: {
    workspaceId: string;
    startDate?: string;
    endDate?: string;
    ids?: string[];
    relations?: TransactionRelation[];
    limit: number;
    offset: number;
}) {
    const { workspaceId, ...rest } = query;
    const result = await api.transactions.list({
        params: { workspaceId },
        query: rest,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/**
 * The API only touches the fields present in the body, so passing a single key
 * leaves the rest of the transaction alone.
 */
export async function updateTransaction({
    workspaceId,
    transactionId,
    body,
}: {
    workspaceId: string;
    transactionId: string;
    body: PlatformTransactionUpdateBody;
}) {
    const result = await api.transactions.update({
        params: { workspaceId, transactionId },
        body,
    });
    if (result.status === 200) {
        return result.body.transaction;
    }
    throw toApiError(result);
}

export async function fetchFinancialAccounts(query: {
    workspaceId: string;
    entityIds?: string[];
    limit: number;
    offset: number;
}) {
    const result = await api.financialAccounts.list({ query });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/**
 * Bank reconciliations reference their account by uuid only, so the pages
 * showing them walk every page of the listing to resolve names and fill the
 * account filter.
 */
export async function fetchAllWorkspaceFinancialAccounts(
    workspaceId: string,
): Promise<PlatformFinancialAccount[]> {
    const accounts: PlatformFinancialAccount[] = [];
    let offset = 0;
    let total = 0;
    do {
        const result = await api.financialAccounts.list({
            query: {
                workspaceId,
                limit: PLATFORM_PAGE_LIMIT_MAX,
                offset,
            },
        });
        if (result.status !== 200) {
            throw toApiError(result);
        }
        accounts.push(...result.body.data);
        total = result.body.pagination.total;
        offset += PLATFORM_PAGE_LIMIT_MAX;
    } while (accounts.length < total);
    return accounts;
}

/** Ordered by closing date; a workspace without reconciliation answers 403. */
export async function fetchBankReconciliations(query: {
    workspaceId: string;
    entityIds?: string[];
    financialAccountIds?: string[];
    limit: number;
    offset: number;
}) {
    const result = await api.bankReconciliations.list({ query });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/** Adds the period's balance breakdown to the listing row. */
export async function fetchBankReconciliation(bankReconciliationId: string) {
    const result = await api.bankReconciliations.get({
        params: { bankReconciliationId },
    });
    if (result.status === 200) {
        return result.body.bankReconciliation;
    }
    throw toApiError(result);
}

/**
 * Only the fields present in the body are touched; `null` clears a
 * bookkeeping date. Changing either date regenerates the account's journal
 * entries, and answers 409 when its reconciliations or opening balance block
 * the change.
 */
export async function updateFinancialAccount({
    financialAccountId,
    body,
}: {
    financialAccountId: string;
    body: PlatformFinancialAccountUpdateBody;
}) {
    const result = await api.financialAccounts.update({
        params: { financialAccountId },
        body,
    });
    if (result.status === 200) {
        return result.body.financialAccount;
    }
    throw toApiError(result);
}

/**
 * Moves the account, with its transactions, documents and accounting data, to
 * another entity of the same workspace.
 */
export async function moveFinancialAccount({
    financialAccountId,
    entityId,
}: {
    financialAccountId: string;
    entityId: string;
}) {
    const result = await api.financialAccounts.move({
        params: { financialAccountId },
        body: { entityId },
    });
    if (result.status === 200) {
        return result.body.financialAccount;
    }
    throw toApiError(result);
}

/**
 * Permanent, and takes the account's transactions with it. An account that
 * manual journal entries post to answers 409 unless `forceDeletion` is set,
 * which deletes those journal entries too.
 */
export async function deleteFinancialAccount({
    financialAccountId,
    forceDeletion,
}: {
    financialAccountId: string;
    forceDeletion: boolean;
}) {
    const result = await api.financialAccounts.delete({
        params: { financialAccountId },
        query: forceDeletion ? { forceDeletion: "true" } : {},
    });
    if (result.status === 200) {
        return;
    }
    throw toApiError(result);
}

export async function fetchChartOfAccounts(query: {
    entityId: string;
    limit: number;
    offset: number;
}) {
    const { entityId, ...rest } = query;
    const result = await api.chartOfAccounts.list({
        params: { entityId },
        query: rest,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/**
 * Resolving the account a transaction points at needs the whole chart, and the
 * API caps a page at 100 accounts, so walk the offsets until the reported total
 * is covered.
 */
export async function fetchAllChartOfAccounts(
    entityId: string,
): Promise<PlatformAccount[]> {
    const accounts: PlatformAccount[] = [];
    let offset = 0;
    let total = 0;
    do {
        const page = await fetchChartOfAccounts({
            entityId,
            limit: PLATFORM_PAGE_LIMIT_MAX,
            offset,
        });
        accounts.push(...page.data);
        total = page.pagination.total;
        offset += PLATFORM_PAGE_LIMIT_MAX;
    } while (accounts.length < total);
    return accounts;
}

export async function createAccount({
    entityId,
    body,
}: {
    entityId: string;
    body: PlatformCreateAccountBody;
}) {
    const result = await api.chartOfAccounts.create({
        params: { entityId },
        body,
    });
    if (result.status === 201) {
        return result.body.account;
    }
    throw toApiError(result);
}

/** Atomic upstream: a batch that fails validation creates nothing. */
export async function bulkCreateAccounts({
    entityId,
    body,
}: {
    entityId: string;
    body: PlatformBulkCreateAccountsBody;
}) {
    const result = await api.chartOfAccounts.bulkCreate({
        params: { entityId },
        body,
    });
    if (result.status === 201) {
        return result.body.data;
    }
    throw toApiError(result);
}

/**
 * Renames the account and/or moves it into an account group of the same type
 * (null removes it from its group); type, class and code are fixed on
 * creation.
 */
export async function updateAccount({
    entityId,
    accountId,
    body,
}: {
    entityId: string;
    accountId: string;
    body: PlatformUpdateAccountBody;
}) {
    const result = await api.chartOfAccounts.update({
        params: { entityId, accountId },
        body,
    });
    if (result.status === 200) {
        return result.body.account;
    }
    throw toApiError(result);
}

export async function disableAccount({
    entityId,
    accountId,
}: {
    entityId: string;
    accountId: string;
}) {
    const result = await api.chartOfAccounts.disable({
        params: { entityId, accountId },
    });
    if (result.status === 200) {
        return result.body.account;
    }
    throw toApiError(result);
}

export async function enableAccount({
    entityId,
    accountId,
}: {
    entityId: string;
    accountId: string;
}) {
    const result = await api.chartOfAccounts.enable({
        params: { entityId, accountId },
    });
    if (result.status === 200) {
        return result.body.account;
    }
    throw toApiError(result);
}

/** Answers 409 once the account has journal entries; archive it instead. */
export async function deleteAccount({
    entityId,
    accountId,
}: {
    entityId: string;
    accountId: string;
}) {
    const result = await api.chartOfAccounts.delete({
        params: { entityId, accountId },
    });
    if (result.status === 200) {
        return;
    }
    throw toApiError(result);
}

/**
 * Queues the mapping of Kick's categories onto the entity's custom chart of
 * accounts. Answers 422 for an entity on the standard chart.
 */
export async function prepareCategorization({
    entityId,
}: {
    entityId: string;
}) {
    const result = await api.chartOfAccounts.prepareCategorization({
        params: { entityId },
    });
    if (result.status === 202) {
        return;
    }
    throw toApiError(result);
}

/**
 * Merges the source account into the target and deletes the source. A merge
 * blocked by the accounts' state answers 409 with structured blockers, which
 * are folded into the error message so the form can show why Kick declined.
 */
export async function mergeAccounts({
    entityId,
    body,
}: {
    entityId: string;
    body: PlatformMergeAccountsBody;
}) {
    const result = await api.chartOfAccounts.merge({
        params: { entityId },
        body,
    });
    if (result.status === 200) {
        return result.body.account;
    }
    if (result.status === 409) {
        const reasons = result.body.blockers
            .map((blocker) => blocker.message)
            .join("; ");
        throw new ApiError(
            result.status,
            reasons !== "" ? reasons : result.body.message,
        );
    }
    throw toApiError(result);
}

export async function fetchAccountGroups(query: {
    entityId: string;
    limit: number;
    offset: number;
}) {
    const { entityId, ...rest } = query;
    const result = await api.accountGroups.list({
        params: { entityId },
        query: rest,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/**
 * Rendering the group hierarchy (and resolving an account's group) needs every
 * group, so walk the offsets like `fetchAllChartOfAccounts` does.
 */
export async function fetchAllAccountGroups(
    entityId: string,
): Promise<PlatformAccountGroup[]> {
    const groups: PlatformAccountGroup[] = [];
    let offset = 0;
    let total = 0;
    do {
        const page = await fetchAccountGroups({
            entityId,
            limit: PLATFORM_PAGE_LIMIT_MAX,
            offset,
        });
        groups.push(...page.data);
        total = page.pagination.total;
        offset += PLATFORM_PAGE_LIMIT_MAX;
    } while (groups.length < total);
    return groups;
}

export async function createAccountGroup({
    entityId,
    body,
}: {
    entityId: string;
    body: PlatformCreateAccountGroupBody;
}) {
    const result = await api.accountGroups.create({
        params: { entityId },
        body,
    });
    if (result.status === 201) {
        return result.body.group;
    }
    throw toApiError(result);
}

/**
 * Renames the group and/or moves it under a different parent of the same type
 * (null re-roots it at the top level); the group's type is fixed on creation.
 */
export async function updateAccountGroup({
    entityId,
    groupId,
    body,
}: {
    entityId: string;
    groupId: string;
    body: PlatformUpdateAccountGroupBody;
}) {
    const result = await api.accountGroups.update({
        params: { entityId, groupId },
        body,
    });
    if (result.status === 200) {
        return result.body.group;
    }
    throw toApiError(result);
}

/**
 * Deleting a group lifts its accounts and child groups to its parent (or the
 * top level), so nothing else is lost with it.
 */
export async function deleteAccountGroup({
    entityId,
    groupId,
}: {
    entityId: string;
    groupId: string;
}) {
    const result = await api.accountGroups.delete({
        params: { entityId, groupId },
    });
    if (result.status === 200) {
        return;
    }
    throw toApiError(result);
}

export async function fetchOpeningBalances(query: {
    entityId: string;
    limit: number;
    offset: number;
}) {
    const { entityId, ...rest } = query;
    const result = await api.openingBalances.list({
        params: { entityId },
        query: rest,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/**
 * The listing only carries accounts that have a main opening balance or an
 * adjustment, and the tab joins it onto the whole chart, so walk the offsets
 * like `fetchAllChartOfAccounts` does.
 */
export async function fetchAllOpeningBalances(
    entityId: string,
): Promise<PlatformAccountOpeningBalance[]> {
    const openingBalances: PlatformAccountOpeningBalance[] = [];
    let offset = 0;
    let total = 0;
    do {
        const page = await fetchOpeningBalances({
            entityId,
            limit: PLATFORM_PAGE_LIMIT_MAX,
            offset,
        });
        openingBalances.push(...page.data);
        total = page.pagination.total;
        offset += PLATFORM_PAGE_LIMIT_MAX;
    } while (openingBalances.length < total);
    return openingBalances;
}

/** Creates or replaces the main opening balance; the adjustment is untouched. */
export async function setOpeningBalance({
    entityId,
    accountId,
    body,
}: {
    entityId: string;
    accountId: string;
    body: PlatformOpeningBalanceSetBody;
}) {
    const result = await api.openingBalances.set({
        params: { entityId, accountId },
        body,
    });
    if (result.status === 200) {
        return result.body.accountOpeningBalance;
    }
    throw toApiError(result);
}

/** Creates or replaces the adjustment; the main opening balance is untouched. */
export async function setOpeningBalanceAdjustment({
    entityId,
    accountId,
    body,
}: {
    entityId: string;
    accountId: string;
    body: PlatformOpeningBalanceAdjustmentSetBody;
}) {
    const result = await api.openingBalances.setAdjustment({
        params: { entityId, accountId },
        body,
    });
    if (result.status === 200) {
        return result.body.accountOpeningBalance;
    }
    throw toApiError(result);
}

/** Keeps the main opening balance; 409 once the bank account is reconciled. */
export async function deleteOpeningBalanceAdjustment({
    entityId,
    accountId,
}: {
    entityId: string;
    accountId: string;
}) {
    const result = await api.openingBalances.deleteAdjustment({
        params: { entityId, accountId },
    });
    if (result.status === 200) {
        return;
    }
    throw toApiError(result);
}

/**
 * Deletes the main opening balance and the adjustment together; 409 once the
 * bank account is reconciled.
 */
export async function deleteOpeningBalance({
    entityId,
    accountId,
}: {
    entityId: string;
    accountId: string;
}) {
    const result = await api.openingBalances.delete({
        params: { entityId, accountId },
    });
    if (result.status === 200) {
        return;
    }
    throw toApiError(result);
}

/** Atomic upstream: a batch that fails validation saves nothing. */
export async function bulkSetOpeningBalances({
    entityId,
    body,
}: {
    entityId: string;
    body: PlatformBulkSetOpeningBalancesBody;
}) {
    const result = await api.openingBalances.bulkSet({
        params: { entityId },
        body,
    });
    if (result.status === 200) {
        return result.body.data;
    }
    throw toApiError(result);
}

/**
 * An entity keeps at most one accounting migration, so "no migration yet" is a
 * first-class state of the page rather than an error — the upstream 404 folds
 * into null here.
 */
export async function fetchAccountingMigration(
    entityId: string,
): Promise<PlatformAccountingMigration | null> {
    const result = await api.accountingMigration.get({ params: { entityId } });
    if (result.status === 200) {
        return result.body.accountingMigration;
    }
    if (result.status === 404) {
        return null;
    }
    throw toApiError(result);
}

export async function fetchJournalEntries(query: {
    entityId: string;
    ledgerBasis: LedgerBasis;
    limit: number;
    offset: number;
}) {
    const { entityId, ...rest } = query;
    const result = await api.journalEntries.list({
        params: { entityId },
        query: rest,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/**
 * The demo keeps books on the cash basis only, so every report goes out on that
 * basis even though the Platform API also serves accruals.
 */
export type ReportQuery = {
    entityId: string;
    startDate: string;
    endDate: string;
    groupBy: ReportGroupBy;
};

const CASH_BASIS = "cash" as const;

function toReportRequest({ entityId, ...query }: ReportQuery) {
    return {
        params: { entityId },
        query: { ...query, ledgerBasis: CASH_BASIS },
    };
}

export async function fetchProfitAndLossReport(query: ReportQuery) {
    const result = await api.reports.profitAndLoss(toReportRequest(query));
    if (result.status === 200) {
        return result.body.report;
    }
    throw toApiError(result);
}

export async function fetchBalanceSheetReport(query: ReportQuery) {
    const result = await api.reports.balanceSheet(toReportRequest(query));
    if (result.status === 200) {
        return result.body.report;
    }
    throw toApiError(result);
}

export async function fetchCashFlowReport(query: ReportQuery) {
    const result = await api.reports.cashFlow(toReportRequest(query));
    if (result.status === 200) {
        return result.body.report;
    }
    throw toApiError(result);
}

export async function fetchTrialBalanceReport(query: ReportQuery) {
    const result = await api.reports.trialBalance(toReportRequest(query));
    if (result.status === 200) {
        return result.body.report;
    }
    throw toApiError(result);
}

/**
 * An empty selection means "every account", so it is left off the request
 * rather than sent as an empty filter.
 */
export async function fetchGeneralLedgerReport({
    entityId,
    startDate,
    endDate,
    accountIds,
    groupIds,
}: Omit<ReportQuery, "groupBy"> & {
    accountIds: string[];
    groupIds: string[];
}) {
    const result = await api.reports.generalLedger({
        params: { entityId },
        query: {
            startDate,
            endDate,
            ledgerBasis: CASH_BASIS,
            ...(accountIds.length > 0 && { accountIds }),
            ...(groupIds.length > 0 && { groupIds }),
        },
    });
    if (result.status === 200) {
        return result.body.report;
    }
    throw toApiError(result);
}

/**
 * Unlocked entities are absent from the listing, so the Locks tab joins this
 * against the workspace's entities rather than paging it on its own.
 */
export async function fetchAllWorkspaceLocks(
    workspaceId: string,
): Promise<PlatformLock[]> {
    const locks: PlatformLock[] = [];
    let offset = 0;
    let total = 0;
    do {
        const result = await api.locks.list({
            query: {
                workspaceId,
                limit: PLATFORM_PAGE_LIMIT_MAX,
                offset,
            },
        });
        if (result.status !== 200) {
            throw toApiError(result);
        }
        locks.push(...result.body.data);
        total = result.body.pagination.total;
        offset += PLATFORM_PAGE_LIMIT_MAX;
    } while (locks.length < total);
    return locks;
}

/** A null `date` unlocks the entity. */
export async function setEntityLock(body: PlatformSetLockBody) {
    const result = await api.locks.set({ body });
    if (result.status === 200) {
        return result.body.lock;
    }
    throw toApiError(result);
}

export async function fetchTasks({
    workspaceId,
    ...query
}: { workspaceId: string } & PlatformTasksListQuery) {
    const result = await api.tasks.list({ params: { workspaceId }, query });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

export async function fetchTask({
    workspaceId,
    taskId,
    ...query
}: {
    workspaceId: string;
    taskId: string;
} & PlatformTaskRelationsQuery) {
    const result = await api.tasks.get({
        params: { workspaceId, taskId },
        query,
    });
    if (result.status === 200) {
        return result.body.task;
    }
    throw toApiError(result);
}

export async function fetchTaskMessages({
    workspaceId,
    taskId,
    ...query
}: {
    workspaceId: string;
    taskId: string;
} & PlatformTaskMessagesListQuery) {
    const result = await api.tasks.listMessages({
        params: { workspaceId, taskId },
        query,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/** Posts to the main timeline of the thread, labelled as the Platform API. */
export async function createTaskMessage({
    workspaceId,
    taskId,
    body,
}: {
    workspaceId: string;
    taskId: string;
    body: PlatformCreateTaskMessageBody;
}) {
    const result = await api.tasks.createMessage({
        params: { workspaceId, taskId },
        body,
    });
    if (result.status === 201) {
        return result.body.message;
    }
    throw toApiError(result);
}

export async function fetchTaskGroups({
    workspaceId,
    ...query
}: { workspaceId: string } & PlatformTaskGroupsListQuery) {
    const result = await api.taskGroups.list({
        params: { workspaceId },
        query,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

export async function fetchCounterparties({
    workspaceId,
    ...query
}: { workspaceId: string } & PlatformCounterpartiesListQuery) {
    const result = await api.counterparties.list({
        params: { workspaceId },
        query,
    });
    if (result.status === 200) {
        return result.body;
    }
    throw toApiError(result);
}

/**
 * `isNew` is false when Kick resolved the name to a counterparty it already
 * had — a matching global entry or one it had detected — instead of creating
 * one; a name a verified counterparty already has answers 409
 * `duplicate_name`.
 */
export async function createCounterparty({
    workspaceId,
    body,
}: {
    workspaceId: string;
    body: PlatformCounterpartyCreateBody;
}) {
    const result = await api.counterparties.create({
        params: { workspaceId },
        body,
    });
    if (result.status === 200 || result.status === 201) {
        return {
            counterparty: result.body.counterparty,
            isNew: result.status === 201,
        };
    }
    if (result.status === 409) {
        throw new CounterpartyConflictError(
            result.body.message,
            result.body.reason,
        );
    }
    throw toApiError(result);
}

/** Reads disabled counterparties too, unlike the default listing. */
export async function fetchCounterparty({
    workspaceId,
    counterpartyId,
}: {
    workspaceId: string;
    counterpartyId: string;
}) {
    const result = await api.counterparties.get({
        params: { workspaceId, counterpartyId },
    });
    if (result.status === 200) {
        return result.body.counterparty;
    }
    throw toApiError(result);
}

/**
 * A global counterparty answers 400; a name already taken in the workspace
 * answers 409 `duplicate_name`.
 */
export async function updateCounterparty({
    workspaceId,
    counterpartyId,
    body,
}: {
    workspaceId: string;
    counterpartyId: string;
    body: PlatformCounterpartyUpdateBody;
}) {
    const result = await api.counterparties.update({
        params: { workspaceId, counterpartyId },
        body,
    });
    if (result.status === 200) {
        return result.body.counterparty;
    }
    if (result.status === 409) {
        throw new CounterpartyConflictError(
            result.body.message,
            result.body.reason,
        );
    }
    throw toApiError(result);
}

/**
 * Deletes a workspace counterparty, or removes a global one from the
 * workspace. A blocked delete answers 409 with a `reason` saying which of the
 * two flags, if any, gets it through.
 */
export async function deleteCounterparty({
    workspaceId,
    counterpartyId,
    force,
    disableInsteadOfDelete,
}: {
    workspaceId: string;
    counterpartyId: string;
    force: boolean;
    disableInsteadOfDelete: boolean;
}) {
    const result = await api.counterparties.delete({
        params: { workspaceId, counterpartyId },
        query: {
            ...(force && { force: "true" }),
            ...(disableInsteadOfDelete && { disableInsteadOfDelete: "true" }),
        },
    });
    if (result.status === 200) {
        return;
    }
    if (result.status === 409) {
        throw new CounterpartyConflictError(
            result.body.message,
            result.body.reason,
        );
    }
    throw toApiError(result);
}

/**
 * Moves everything assigned to one counterparty onto another, then removes
 * the first from the workspace. One used in a locked period answers 409
 * `locked_transactions_found` unless `disableCounterpartyToMerge` is set.
 */
export async function mergeCounterparties({
    workspaceId,
    body,
}: {
    workspaceId: string;
    body: PlatformCounterpartyMergeBody;
}) {
    const result = await api.counterparties.merge({
        params: { workspaceId },
        body,
    });
    if (result.status === 200) {
        return;
    }
    if (result.status === 409) {
        throw new CounterpartyConflictError(
            result.body.message,
            result.body.reason,
        );
    }
    throw toApiError(result);
}
