import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchBankReconciliations } from "../api/platform";
import { BankReconciliationRow } from "../components/BankReconciliationRow";
import { Pagination } from "../components/Pagination";
import {
    EmptyMessage,
    ErrorMessageBox,
    LoadingMessage,
} from "../components/StatusMessage";
import { useWorkspaceEntities } from "../lib/use-workspace-entities";
import {
    financialAccountLabel,
    useWorkspaceFinancialAccounts,
} from "../lib/use-workspace-financial-accounts";
import { useWorkspaceContext } from "../lib/workspace-context";

const PAGE_SIZE = 25;

/**
 * Read-only: the Platform API lists reconciled statement periods but has no
 * write, so reconciling still happens in the Kick app.
 */
export function WorkspaceBankReconciliationsPage() {
    const { workspaceId } = useWorkspaceContext();
    const { entities, entityName } = useWorkspaceEntities(workspaceId);
    const financialAccounts = useWorkspaceFinancialAccounts(workspaceId);
    const [offset, setOffset] = useState(0);
    const [entityFilter, setEntityFilter] = useState("");
    const [accountFilter, setAccountFilter] = useState("");

    const reconciliationsQuery = useQuery({
        queryKey: [
            "bankReconciliations",
            workspaceId,
            entityFilter,
            accountFilter,
            offset,
        ],
        queryFn: () =>
            fetchBankReconciliations({
                workspaceId,
                entityIds: entityFilter !== "" ? [entityFilter] : undefined,
                financialAccountIds:
                    accountFilter !== "" ? [accountFilter] : undefined,
                limit: PAGE_SIZE,
                offset,
            }),
    });

    const accountOptions = financialAccounts.accounts.filter(
        (account) => entityFilter === "" || account.entityId === entityFilter,
    );
    const isFiltered = entityFilter !== "" || accountFilter !== "";

    return (
        <section>
            <div className="page-header">
                <div>
                    <h3 className="section-title">Bank reconciliations</h3>
                    {reconciliationsQuery.data && (
                        <p className="page-meta">
                            {reconciliationsQuery.data.pagination.total}{" "}
                            reconciled statement periods
                        </p>
                    )}
                </div>
            </div>

            <p className="page-meta">
                Each row is a statement period reconciled in Kick, by a user or
                automatically. The Platform API only reads them; open a period
                for its balance breakdown.
            </p>

            <div className="filter-bar">
                <label className="field-inline">
                    <span className="field-label">Entity</span>
                    <select
                        value={entityFilter}
                        onChange={(event) => {
                            setEntityFilter(event.target.value);
                            setAccountFilter("");
                            setOffset(0);
                        }}
                    >
                        <option value="">All entities</option>
                        {entities.map((entity) => (
                            <option key={entity.id} value={entity.id}>
                                {entity.name ?? entity.id}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="field-inline">
                    <span className="field-label">Account</span>
                    <select
                        value={accountFilter}
                        onChange={(event) => {
                            setAccountFilter(event.target.value);
                            setOffset(0);
                        }}
                    >
                        <option value="">All accounts</option>
                        {accountOptions.map((account) => (
                            <option key={account.id} value={account.id}>
                                {financialAccountLabel(account)}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {reconciliationsQuery.isPending && (
                <LoadingMessage label="bank reconciliations" />
            )}
            {reconciliationsQuery.error !== null && (
                <ErrorMessageBox error={reconciliationsQuery.error} />
            )}
            {financialAccounts.error !== null && (
                <ErrorMessageBox error={financialAccounts.error} />
            )}

            {reconciliationsQuery.data &&
                reconciliationsQuery.data.data.length === 0 && (
                    <EmptyMessage>
                        No reconciled periods
                        {isFiltered ? " match these filters" : " yet"}.
                        Reconcile an account in the Kick app and it shows up
                        here.
                    </EmptyMessage>
                )}

            {reconciliationsQuery.data &&
                reconciliationsQuery.data.data.length > 0 && (
                    <div className="card table-card">
                        <table>
                            <thead>
                                <tr>
                                    <th>Period</th>
                                    <th>Account</th>
                                    <th>Entity</th>
                                    <th className="amount">Opening balance</th>
                                    <th className="amount">
                                        Statement ending balance
                                    </th>
                                    <th>Completed</th>
                                    <th>By</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reconciliationsQuery.data.data.map(
                                    (reconciliation) => (
                                        <BankReconciliationRow
                                            key={reconciliation.id}
                                            reconciliation={reconciliation}
                                            financialAccount={
                                                financialAccounts.financialAccount
                                            }
                                            entityName={entityName}
                                        />
                                    ),
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

            {reconciliationsQuery.data && (
                <Pagination
                    pagination={reconciliationsQuery.data.pagination}
                    onOffsetChange={setOffset}
                />
            )}
        </section>
    );
}
