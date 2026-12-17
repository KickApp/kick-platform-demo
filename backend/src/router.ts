import { initServer } from "@ts-rest/express";
import {
    errorMessageSchema,
    platformContract,
    platformCounterpartyConflictSchema,
    platformMergeAccountsBlockedResponseSchema,
} from "@kick-demo/shared";
import {
    forwardConflictOrUpstreamError,
    forwardUpstreamError,
    kickClient,
} from "./kick-client";

const s = initServer();

/**
 * Pass-through handlers: the BFF exposes the same contract it consumes, so
 * each handler forwards the validated request upstream and relays the
 * response. The only thing added server-side is the bearer token.
 */
export const platformRouter = s.router(platformContract, {
    organization: {
        get: async () => {
            const result = await kickClient.organization.get();
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    workspaces: {
        list: async ({ query }) => {
            const result = await kickClient.workspaces.list({ query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        create: async ({ body }) => {
            const result = await kickClient.workspaces.create({ body });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.workspaces.get({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.workspaces.update({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    entities: {
        list: async ({ query }) => {
            const result = await kickClient.entities.list({ query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        create: async ({ body }) => {
            const result = await kickClient.entities.create({ body });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.entities.get({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.entities.update({ params, body });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    plaidConnections: {
        list: async ({ query }) => {
            const result = await kickClient.plaidConnections.list({ query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        create: async ({ body }) => {
            const result = await kickClient.plaidConnections.create({ body });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params }) => {
            const result = await kickClient.plaidConnections.delete({ params });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
    },
    stripeConnections: {
        create: async ({ body }) => {
            const result = await kickClient.stripeConnections.create({ body });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        markFixed: async ({ params }) => {
            const result = await kickClient.stripeConnections.markFixed({
                params,
            });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
    },
    transactions: {
        list: async ({ params, query }) => {
            const result = await kickClient.transactions.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, query, body }) => {
            const result = await kickClient.transactions.update({
                params,
                query,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    financialAccounts: {
        list: async ({ query }) => {
            const result = await kickClient.financialAccounts.list({ query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.financialAccounts.update({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        move: async ({ params, body }) => {
            const result = await kickClient.financialAccounts.move({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params, query }) => {
            const result = await kickClient.financialAccounts.delete({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
    },
    bankReconciliations: {
        list: async ({ query }) => {
            const result = await kickClient.bankReconciliations.list({
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.bankReconciliations.get({
                params,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    chartOfAccounts: {
        list: async ({ params, query }) => {
            const result = await kickClient.chartOfAccounts.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        create: async ({ params, body }) => {
            const result = await kickClient.chartOfAccounts.create({
                params,
                body,
            });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        bulkCreate: async ({ params, body }) => {
            const result = await kickClient.chartOfAccounts.bulkCreate({
                params,
                body,
            });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.chartOfAccounts.update({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        disable: async ({ params }) => {
            const result = await kickClient.chartOfAccounts.disable({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        enable: async ({ params }) => {
            const result = await kickClient.chartOfAccounts.enable({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // The blocked-merge 409 carries structured blockers, which
        // forwardUpstreamError would flatten to `{ message }`.
        merge: async ({ params, body }) => {
            const result = await kickClient.chartOfAccounts.merge({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardConflictOrUpstreamError(
                result,
                platformMergeAccountsBlockedResponseSchema,
            );
        },
        // The upstream 202 carries no body, so neither does this one.
        prepareCategorization: async ({ params }) => {
            const result =
                await kickClient.chartOfAccounts.prepareCategorization({
                    params,
                });
            if (result.status === 202) {
                return { status: 202, body: undefined };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params }) => {
            const result = await kickClient.chartOfAccounts.delete({ params });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
    },
    accountGroups: {
        list: async ({ params, query }) => {
            const result = await kickClient.accountGroups.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        create: async ({ params, body }) => {
            const result = await kickClient.accountGroups.create({
                params,
                body,
            });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.accountGroups.update({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params }) => {
            const result = await kickClient.accountGroups.delete({ params });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
    },
    openingBalances: {
        list: async ({ params, query }) => {
            const result = await kickClient.openingBalances.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.openingBalances.get({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        set: async ({ params, body }) => {
            const result = await kickClient.openingBalances.set({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        setAdjustment: async ({ params, body }) => {
            const result = await kickClient.openingBalances.setAdjustment({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        deleteAdjustment: async ({ params }) => {
            const result = await kickClient.openingBalances.deleteAdjustment({
                params,
            });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params }) => {
            const result = await kickClient.openingBalances.delete({ params });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
        bulkSet: async ({ params, body }) => {
            const result = await kickClient.openingBalances.bulkSet({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    accountingMigration: {
        create: async ({ params }) => {
            const result = await kickClient.accountingMigration.create({
                params,
            });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.accountingMigration.get({
                params,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        generateTransactionRules: async ({ params }) => {
            const result =
                await kickClient.accountingMigration.generateTransactionRules({
                    params,
                });
            if (result.status === 202) {
                return { status: 202, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    journalEntries: {
        list: async ({ params, query }) => {
            const result = await kickClient.journalEntries.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        bulkCreate: async ({ params, body }) => {
            const result = await kickClient.journalEntries.bulkCreate({
                params,
                body,
            });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    reports: {
        profitAndLoss: async ({ params, query }) => {
            const result = await kickClient.reports.profitAndLoss({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        balanceSheet: async ({ params, query }) => {
            const result = await kickClient.reports.balanceSheet({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        cashFlow: async ({ params, query }) => {
            const result = await kickClient.reports.cashFlow({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        trialBalance: async ({ params, query }) => {
            const result = await kickClient.reports.trialBalance({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        generalLedger: async ({ params, query }) => {
            const result = await kickClient.reports.generalLedger({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    locks: {
        list: async ({ query }) => {
            const result = await kickClient.locks.list({ query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        set: async ({ body }) => {
            const result = await kickClient.locks.set({ body });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    tasks: {
        list: async ({ params, query }) => {
            const result = await kickClient.tasks.list({ params, query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params, query }) => {
            const result = await kickClient.tasks.get({ params, query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        listMessages: async ({ params, query }) => {
            const result = await kickClient.tasks.listMessages({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        createMessage: async ({ params, body }) => {
            const result = await kickClient.tasks.createMessage({
                params,
                body,
            });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    taskGroups: {
        list: async ({ params, query }) => {
            const result = await kickClient.taskGroups.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
    },
    // The counterparty writes' 409 carries a `reason`, which
    // forwardUpstreamError would flatten to `{ message }`.
    counterparties: {
        create: async ({ params, body }) => {
            const result = await kickClient.counterparties.create({
                params,
                body,
            });
            if (result.status === 200 || result.status === 201) {
                return { status: result.status, body: result.body };
            }
            return forwardConflictOrUpstreamError(
                result,
                platformCounterpartyConflictSchema,
            );
        },
        list: async ({ params, query }) => {
            const result = await kickClient.counterparties.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.counterparties.get({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.counterparties.update({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardConflictOrUpstreamError(
                result,
                platformCounterpartyConflictSchema,
            );
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params, query }) => {
            const result = await kickClient.counterparties.delete({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardConflictOrUpstreamError(
                result,
                platformCounterpartyConflictSchema,
            );
        },
        // The upstream 200 carries no body, so neither does this one.
        merge: async ({ params, body }) => {
            const result = await kickClient.counterparties.merge({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardConflictOrUpstreamError(
                result,
                platformCounterpartyConflictSchema,
            );
        },
    },
    catalogItems: {
        list: async ({ params, query }) => {
            const result = await kickClient.catalogItems.list({
                params,
                query,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.catalogItems.get({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        create: async ({ params, body }) => {
            const result = await kickClient.catalogItems.create({
                params,
                body,
            });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.catalogItems.update({
                params,
                body,
            });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params }) => {
            const result = await kickClient.catalogItems.delete({ params });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
    },
    invoices: {
        list: async ({ params, query }) => {
            const result = await kickClient.invoices.list({ params, query });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        get: async ({ params }) => {
            const result = await kickClient.invoices.get({ params });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        create: async ({ params, body }) => {
            const result = await kickClient.invoices.create({ params, body });
            if (result.status === 201) {
                return { status: 201, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        update: async ({ params, body }) => {
            const result = await kickClient.invoices.update({ params, body });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            return forwardUpstreamError(result);
        },
        // 503 is declared on this route only, so it is relayed here rather
        // than by forwardUpstreamError, which serves every route.
        send: async ({ params, body }) => {
            const result = await kickClient.invoices.send({ params, body });
            if (result.status === 200) {
                return { status: 200, body: result.body };
            }
            if (result.status === 503) {
                const parsedBody = errorMessageSchema.safeParse(result.body);
                if (parsedBody.success) {
                    return { status: 503, body: parsedBody.data };
                }
            }
            return forwardUpstreamError(result);
        },
        // The upstream 200 carries no body, so neither does this one.
        delete: async ({ params }) => {
            const result = await kickClient.invoices.delete({ params });
            if (result.status === 200) {
                return { status: 200, body: undefined };
            }
            return forwardUpstreamError(result);
        },
    },
});
