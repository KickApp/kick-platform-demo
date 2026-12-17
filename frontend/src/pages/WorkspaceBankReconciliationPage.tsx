import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { fetchBankReconciliation } from "../api/platform";
import {
    EmptyMessage,
    ErrorMessageBox,
    LoadingMessage,
} from "../components/StatusMessage";
import { formatAmount, formatDateTime } from "../lib/format";
import { useWorkspaceEntities } from "../lib/use-workspace-entities";
import {
    financialAccountLabel,
    useWorkspaceFinancialAccounts,
} from "../lib/use-workspace-financial-accounts";
import { useWorkspaceContext } from "../lib/workspace-context";

function SummaryItem({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="summary-item">
            <span className="summary-label">{label}</span>
            <span className="summary-value summary-value-text">{children}</span>
        </div>
    );
}

/**
 * One reconciled period through the Platform API's `get`, which adds the
 * balance breakdown the listing leaves out. Checks dated inside the period
 * count in both outstanding checks and unreconciled transactions, so the page
 * shows the figures as reported and derives no difference from them.
 */
export function WorkspaceBankReconciliationPage() {
    const { workspaceId } = useWorkspaceContext();
    const { bankReconciliationId } = useParams();
    const { entityName } = useWorkspaceEntities(workspaceId);
    const financialAccounts = useWorkspaceFinancialAccounts(workspaceId);

    const reconciliationQuery = useQuery({
        queryKey: ["bankReconciliation", bankReconciliationId],
        queryFn: () => fetchBankReconciliation(bankReconciliationId ?? ""),
        enabled: bankReconciliationId !== undefined,
    });

    if (bankReconciliationId === undefined) {
        return <EmptyMessage>Bank reconciliation not specified.</EmptyMessage>;
    }

    const reconciliation = reconciliationQuery.data;
    const account =
        reconciliation !== undefined
            ? financialAccounts.financialAccount(
                  reconciliation.financialAccountId,
              )
            : null;

    return (
        <section>
            <Link to=".." relative="path" className="back-link">
                ← All bank reconciliations
            </Link>

            {reconciliationQuery.isPending && (
                <LoadingMessage label="bank reconciliation" />
            )}
            {reconciliationQuery.error !== null && (
                <ErrorMessageBox error={reconciliationQuery.error} />
            )}

            {reconciliation && (
                <>
                    <div className="page-header">
                        <div>
                            <h3 className="section-title">
                                {account !== null
                                    ? financialAccountLabel(account)
                                    : "Bank reconciliation"}
                                : {reconciliation.openingDate} →{" "}
                                {reconciliation.closingDate}
                            </h3>
                            <p className="page-meta mono">
                                {reconciliation.id}
                            </p>
                        </div>
                    </div>

                    <div className="card summary-card">
                        <SummaryItem label="Account">
                            {account !== null ? (
                                financialAccountLabel(account)
                            ) : (
                                <span className="mono">
                                    {reconciliation.financialAccountId}
                                </span>
                            )}
                        </SummaryItem>
                        <SummaryItem label="Entity">
                            {entityName(reconciliation.entityId) ?? (
                                <span className="mono">
                                    {reconciliation.entityId}
                                </span>
                            )}
                        </SummaryItem>
                        <SummaryItem label="Period">
                            {reconciliation.openingDate} →{" "}
                            {reconciliation.closingDate}
                        </SummaryItem>
                        <SummaryItem label="Completed">
                            {formatDateTime(reconciliation.completedAt)}
                            <span className="cell-meta">
                                {reconciliation.isAutomatic
                                    ? "automatically by Kick"
                                    : "by a user"}
                            </span>
                        </SummaryItem>
                    </div>

                    <h4 className="section-title">Balances</h4>
                    <div className="card table-card">
                        <table>
                            <tbody>
                                <tr>
                                    <td>Opening balance</td>
                                    <td className="amount">
                                        {formatAmount(
                                            reconciliation.openingBalance,
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td>Statement ending balance</td>
                                    <td className="amount">
                                        {formatAmount(
                                            reconciliation.closingBalance,
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td>
                                        Book balance
                                        <span className="cell-meta">
                                            Cash-basis ledger line of the
                                            account at the closing date
                                        </span>
                                    </td>
                                    <td className="amount">
                                        {reconciliation.balances.bookBalance !==
                                        null
                                            ? formatAmount(
                                                  reconciliation.balances
                                                      .bookBalance,
                                              )
                                            : "No cash-basis ledger line mapped"}
                                    </td>
                                </tr>
                                <tr>
                                    <td>
                                        Outstanding checks
                                        <span className="cell-meta">
                                            Dated on or before the closing date,
                                            not cleared by its end
                                        </span>
                                    </td>
                                    <td className="amount">
                                        {formatAmount(
                                            reconciliation.balances
                                                .outstandingChecks,
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td>
                                        Unreconciled transactions
                                        <span className="cell-meta">
                                            Dated within the period, not cleared
                                            by its end, such as deposits in
                                            transit
                                        </span>
                                    </td>
                                    <td className="amount">
                                        {formatAmount(
                                            reconciliation.balances
                                                .unreconciledTransactions,
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td>
                                        Adjustments
                                        <span className="cell-meta">
                                            Manual journal entries posted to the
                                            account within the period
                                        </span>
                                    </td>
                                    <td className="amount">
                                        {reconciliation.balances.adjustments !==
                                        null
                                            ? formatAmount(
                                                  reconciliation.balances
                                                      .adjustments,
                                              )
                                            : "—"}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <p className="page-meta">
                        Checks dated within the period count in both outstanding
                        checks and unreconciled transactions, so these figures
                        don't add up to a difference on their own.
                    </p>
                </>
            )}
        </section>
    );
}
