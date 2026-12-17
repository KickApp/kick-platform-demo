import { useQuery } from "@tanstack/react-query";
import type { PlatformFinancialAccount } from "@kick-demo/shared";
import { fetchAllWorkspaceFinancialAccounts } from "../api/platform";

export function financialAccountLabel(
    account: PlatformFinancialAccount,
): string {
    const name = account.name ?? account.institutionName ?? account.id;
    return account.accountNumberMask !== null
        ? `${name} ••${account.accountNumberMask}`
        : name;
}

/**
 * Bank reconciliations reference their financial account by uuid only, so the
 * pages showing them load every account of the workspace once. The key sits
 * under `["financialAccounts", workspaceId]`, which the financial account
 * writes already invalidate.
 */
export function useWorkspaceFinancialAccounts(workspaceId: string) {
    const query = useQuery({
        queryKey: ["financialAccounts", workspaceId, "lookup"],
        queryFn: () => fetchAllWorkspaceFinancialAccounts(workspaceId),
    });

    const accounts = query.data ?? [];
    const accountsById = new Map(
        accounts.map((account) => [account.id, account]),
    );

    return {
        accounts,
        isPending: query.isPending,
        error: query.error,
        financialAccount: (financialAccountId: string) =>
            accountsById.get(financialAccountId) ?? null,
    };
}
