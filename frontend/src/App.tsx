import { Link, Navigate, Route, Routes } from "react-router";
import { WorkspacesPage } from "./pages/WorkspacesPage";
import { WorkspaceAccountGroupsPage } from "./pages/WorkspaceAccountGroupsPage";
import { WorkspaceAccountingMigrationPage } from "./pages/WorkspaceAccountingMigrationPage";
import { WorkspaceBankReconciliationPage } from "./pages/WorkspaceBankReconciliationPage";
import { WorkspaceBankReconciliationsPage } from "./pages/WorkspaceBankReconciliationsPage";
import { WorkspaceCatalogItemsPage } from "./pages/WorkspaceCatalogItemsPage";
import { WorkspaceChartOfAccountsPage } from "./pages/WorkspaceChartOfAccountsPage";
import { WorkspaceCounterpartiesPage } from "./pages/WorkspaceCounterpartiesPage";
import { WorkspaceCounterpartyPage } from "./pages/WorkspaceCounterpartyPage";
import { WorkspaceEntitiesPage } from "./pages/WorkspaceEntitiesPage";
import { WorkspaceFinancialAccountsPage } from "./pages/WorkspaceFinancialAccountsPage";
import { WorkspaceInvoicePage } from "./pages/WorkspaceInvoicePage";
import { WorkspaceInvoicesPage } from "./pages/WorkspaceInvoicesPage";
import { WorkspaceLayout } from "./pages/WorkspaceLayout";
import { WorkspaceLocksPage } from "./pages/WorkspaceLocksPage";
import { WorkspaceOpeningBalancesPage } from "./pages/WorkspaceOpeningBalancesPage";
import { WorkspacePlaidConnectionsPage } from "./pages/WorkspacePlaidConnectionsPage";
import { WorkspaceReportsPage } from "./pages/WorkspaceReportsPage";
import { WorkspaceTaskGroupsPage } from "./pages/WorkspaceTaskGroupsPage";
import { WorkspaceTaskPage } from "./pages/WorkspaceTaskPage";
import { WorkspaceTasksPage } from "./pages/WorkspaceTasksPage";
import { WorkspaceTransactionsPage } from "./pages/WorkspaceTransactionsPage";

export function App() {
    return (
        <div className="app">
            <header className="app-header">
                <Link to="/workspaces" className="app-title">
                    <span className="app-logo">K</span>
                    Kick Platform Demo
                </Link>
                <span className="app-subtitle">
                    Workspaces, entities, the chart of accounts, account groups,
                    opening balances, Plaid connections, financial accounts,
                    bank reconciliations, transactions, counterparties, catalog
                    items, invoices, tasks, locks, accounting migrations &amp;
                    reports via the Platform API
                </span>
            </header>
            <main className="app-main">
                <Routes>
                    <Route
                        path="/"
                        element={<Navigate to="/workspaces" replace />}
                    />
                    <Route path="/workspaces" element={<WorkspacesPage />} />
                    <Route
                        path="/workspaces/:workspaceId"
                        element={<WorkspaceLayout />}
                    >
                        <Route
                            index
                            element={<Navigate to="entities" replace />}
                        />
                        <Route
                            path="entities"
                            element={<WorkspaceEntitiesPage />}
                        />
                        <Route
                            path="chart-of-accounts"
                            element={<WorkspaceChartOfAccountsPage />}
                        />
                        <Route
                            path="account-groups"
                            element={<WorkspaceAccountGroupsPage />}
                        />
                        <Route
                            path="opening-balances"
                            element={<WorkspaceOpeningBalancesPage />}
                        />
                        <Route
                            path="plaid-connections"
                            element={<WorkspacePlaidConnectionsPage />}
                        />
                        <Route
                            path="financial-accounts"
                            element={<WorkspaceFinancialAccountsPage />}
                        />
                        <Route
                            path="bank-reconciliations"
                            element={<WorkspaceBankReconciliationsPage />}
                        />
                        <Route
                            path="bank-reconciliations/:bankReconciliationId"
                            element={<WorkspaceBankReconciliationPage />}
                        />
                        <Route
                            path="transactions"
                            element={<WorkspaceTransactionsPage />}
                        />
                        <Route
                            path="counterparties"
                            element={<WorkspaceCounterpartiesPage />}
                        />
                        <Route
                            path="counterparties/:counterpartyId"
                            element={<WorkspaceCounterpartyPage />}
                        />
                        <Route
                            path="catalog-items"
                            element={<WorkspaceCatalogItemsPage />}
                        />
                        <Route
                            path="invoices"
                            element={<WorkspaceInvoicesPage />}
                        />
                        <Route
                            path="invoices/:invoiceId"
                            element={<WorkspaceInvoicePage />}
                        />
                        <Route path="tasks" element={<WorkspaceTasksPage />} />
                        <Route
                            path="tasks/:taskId"
                            element={<WorkspaceTaskPage />}
                        />
                        <Route
                            path="task-groups"
                            element={<WorkspaceTaskGroupsPage />}
                        />
                        <Route path="locks" element={<WorkspaceLocksPage />} />
                        <Route
                            path="migration"
                            element={<WorkspaceAccountingMigrationPage />}
                        />
                        <Route
                            path="reports"
                            element={<WorkspaceReportsPage />}
                        />
                    </Route>
                </Routes>
            </main>
        </div>
    );
}
