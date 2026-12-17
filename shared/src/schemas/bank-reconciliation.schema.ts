import { z } from "zod";
import {
    platformPaginationQuerySchema,
    platformPaginationSchema,
} from "./pagination.schema";
import { uuidArrayQueryParamSchema } from "./query.schema";

/**
 * Wire shape of a Platform API bank reconciliation: one reconciled statement
 * period of a financial account. The period dates are date-only strings
 * (YYYY-MM-DD), `openingBalance` is the account balance at the start of the
 * period and `closingBalance` the statement ending balance it was reconciled
 * to. `completedAt` is an ISO-8601 datetime string. `isAutomatic` says whether
 * Kick reconciled the period rather than a user.
 */
export const platformBankReconciliationSchema = z.object({
    id: z.string().uuid(),
    workspaceId: z.string().uuid(),
    entityId: z.string().uuid(),
    financialAccountId: z.string().uuid(),
    openingDate: z.string().date(),
    closingDate: z.string().date(),
    openingBalance: z.number(),
    closingBalance: z.number(),
    completedAt: z.string(),
    isAutomatic: z.boolean(),
});

export type PlatformBankReconciliation = z.infer<
    typeof platformBankReconciliationSchema
>;

/**
 * Balance breakdown of a reconciled period, returned by `get` only.
 * `bookBalance` is the account's chart of accounts line on the cash-basis
 * ledger as of the closing date, null when the entity has no cash-basis ledger
 * or the account is not mapped to a line; `adjustments` (manual journal
 * entries posted to the account within the period) is null whenever
 * `bookBalance` is. Checks dated within the period count in both
 * `outstandingChecks` and `unreconciledTransactions`.
 */
export const platformBankReconciliationBalancesSchema = z.object({
    bookBalance: z.number().nullable(),
    outstandingChecks: z.number(),
    unreconciledTransactions: z.number(),
    adjustments: z.number().nullable(),
});

export type PlatformBankReconciliationBalances = z.infer<
    typeof platformBankReconciliationBalancesSchema
>;

export const platformBankReconciliationDetailSchema =
    platformBankReconciliationSchema.extend({
        balances: platformBankReconciliationBalancesSchema,
    });

export type PlatformBankReconciliationDetail = z.infer<
    typeof platformBankReconciliationDetailSchema
>;

/** A single reconciliation is addressed by its uuid alone. */
export const platformBankReconciliationPathParamsSchema = z.object({
    bankReconciliationId: z.string().uuid(),
});

/**
 * The listing covers the financial accounts of the workspace named by
 * `workspaceId`, ordered by closing date. An entity or account outside the
 * workspace in `entityIds` / `financialAccountIds` answers 400, and a
 * workspace whose plan does not include bank reconciliation answers 403.
 */
export const platformBankReconciliationsListQuerySchema =
    platformPaginationQuerySchema.extend({
        workspaceId: z.string().uuid(),
        entityIds: uuidArrayQueryParamSchema,
        financialAccountIds: uuidArrayQueryParamSchema,
    });

export type PlatformBankReconciliationsListQuery = z.infer<
    typeof platformBankReconciliationsListQuerySchema
>;

export const platformBankReconciliationsListResponseSchema = z.object({
    data: z.array(platformBankReconciliationSchema),
    pagination: platformPaginationSchema,
});

export type PlatformBankReconciliationsListResponse = z.infer<
    typeof platformBankReconciliationsListResponseSchema
>;

export const platformBankReconciliationResponseSchema = z.object({
    bankReconciliation: platformBankReconciliationDetailSchema,
});

export type PlatformBankReconciliationResponse = z.infer<
    typeof platformBankReconciliationResponseSchema
>;
