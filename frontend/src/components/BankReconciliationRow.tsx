import type {
    PlatformBankReconciliation,
    PlatformFinancialAccount,
} from "@kick-demo/shared";
import { Link } from "react-router";
import { formatAmount, formatDateTime } from "../lib/format";
import { financialAccountLabel } from "../lib/use-workspace-financial-accounts";

interface BankReconciliationRowProps {
    reconciliation: PlatformBankReconciliation;
    financialAccount: (
        financialAccountId: string,
    ) => PlatformFinancialAccount | null;
    entityName: (entityId: string) => string | null;
}

export function BankReconciliationRow({
    reconciliation,
    financialAccount,
    entityName,
}: BankReconciliationRowProps) {
    const account = financialAccount(reconciliation.financialAccountId);
    return (
        <tr>
            <td>
                <Link className="row-link" to={reconciliation.id}>
                    {reconciliation.openingDate} → {reconciliation.closingDate}
                </Link>
            </td>
            <td>
                {account !== null ? (
                    financialAccountLabel(account)
                ) : (
                    <span className="mono">
                        {reconciliation.financialAccountId}
                    </span>
                )}
            </td>
            <td>
                {entityName(reconciliation.entityId) ?? (
                    <span className="mono">{reconciliation.entityId}</span>
                )}
            </td>
            <td className="amount">
                {formatAmount(reconciliation.openingBalance)}
            </td>
            <td className="amount">
                {formatAmount(reconciliation.closingBalance)}
            </td>
            <td>{formatDateTime(reconciliation.completedAt)}</td>
            <td>
                <span className="badge">
                    {reconciliation.isAutomatic ? "Automatic" : "Manual"}
                </span>
            </td>
        </tr>
    );
}
