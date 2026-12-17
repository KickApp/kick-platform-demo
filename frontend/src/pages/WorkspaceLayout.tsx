import { useQuery } from "@tanstack/react-query";
import { Link, NavLink, Outlet, useParams } from "react-router";
import { fetchWorkspace } from "../api/platform";
import {
    EmptyMessage,
    ErrorMessageBox,
    LoadingMessage,
} from "../components/StatusMessage";
import { WorkspacePlanControl } from "../components/WorkspacePlanControl";
import { formatDateTime } from "../lib/format";
import type { WorkspaceOutletContext } from "../lib/workspace-context";

const TABS = [
    { path: "entities", label: "Entities" },
    { path: "chart-of-accounts", label: "Chart of accounts" },
    { path: "account-groups", label: "Account groups" },
    { path: "opening-balances", label: "Opening balances" },
    { path: "plaid-connections", label: "Plaid connections" },
    { path: "financial-accounts", label: "Financial accounts" },
    { path: "bank-reconciliations", label: "Bank reconciliations" },
    { path: "transactions", label: "Transactions" },
    { path: "counterparties", label: "Counterparties" },
    { path: "catalog-items", label: "Catalog items" },
    { path: "invoices", label: "Invoices" },
    { path: "tasks", label: "Tasks" },
    { path: "task-groups", label: "Task groups" },
    { path: "locks", label: "Locks" },
    { path: "migration", label: "Migration" },
    { path: "reports", label: "Reports" },
];

export function WorkspaceLayout() {
    const { workspaceId } = useParams();

    const workspaceQuery = useQuery({
        queryKey: ["workspace", workspaceId],
        queryFn: () => fetchWorkspace(workspaceId ?? ""),
        enabled: workspaceId !== undefined,
    });

    if (workspaceId === undefined) {
        return <EmptyMessage>Workspace not specified.</EmptyMessage>;
    }

    const outletContext: WorkspaceOutletContext = { workspaceId };

    return (
        <section>
            <Link to="/workspaces" className="back-link">
                ← All workspaces
            </Link>

            {workspaceQuery.isPending && <LoadingMessage label="workspace" />}
            {workspaceQuery.error !== null && (
                <ErrorMessageBox error={workspaceQuery.error} />
            )}
            {workspaceQuery.data && (
                <div className="page-header">
                    <div>
                        <h2 className="page-title">
                            {workspaceQuery.data.name}
                        </h2>
                        <p className="page-meta mono">
                            {workspaceQuery.data.id}
                        </p>
                        <p className="page-meta">
                            Created{" "}
                            {formatDateTime(workspaceQuery.data.createdAt)}
                        </p>
                    </div>
                    <WorkspacePlanControl workspace={workspaceQuery.data} />
                </div>
            )}

            <div className="workspace-body">
                <nav className="side-nav" aria-label="Workspace sections">
                    {TABS.map((tab) => (
                        <NavLink
                            key={tab.path}
                            to={tab.path}
                            className={({ isActive }) =>
                                isActive
                                    ? "side-nav-item side-nav-item-active"
                                    : "side-nav-item"
                            }
                        >
                            {tab.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="workspace-content">
                    <Outlet context={outletContext} />
                </div>
            </div>
        </section>
    );
}
