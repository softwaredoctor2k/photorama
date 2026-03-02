import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { RequireAuth } from "./auth/RequireAuth";
import { AppShell } from "./components/layout/AppShell";
import { AdminAccessPage } from "./pages/AdminAccessPage";
import { CreateTournamentPage } from "./pages/CreateTournamentPage";
import { FixturesPage } from "./pages/FixturesPage";
import { HomePage } from "./pages/HomePage";
import { InstallPage } from "./pages/InstallPage";
import { ParentZonePage } from "./pages/ParentZonePage";
import { PlayerDirectoryPage } from "./pages/PlayerDirectoryPage";
import { PlayerStatsPage } from "./pages/PlayerStatsPage";
import { PlayersPage } from "./pages/PlayersPage";
import { ShareablesPage } from "./pages/ShareablesPage";
import { StandingsPage } from "./pages/StandingsPage";
import { TeamsPage } from "./pages/TeamsPage";
import { TournamentAdminManagementPage } from "./pages/TournamentAdminManagementPage";
import { TournamentDashboardPage } from "./pages/TournamentDashboardPage";
export default function App() {
    return (_jsx(AuthProvider, { children: _jsx(AppShell, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(AdminAccessPage, {}) }), _jsx(Route, { path: "/install", element: _jsx(InstallPage, {}) }), _jsx(Route, { path: "/tournaments", element: _jsx(RequireAuth, { children: _jsx(HomePage, {}) }) }), _jsx(Route, { path: "/tournaments/new", element: _jsx(RequireAuth, { role: "PLATFORM_ADMIN", children: _jsx(CreateTournamentPage, {}) }) }), _jsx(Route, { path: "/players", element: _jsx(RequireAuth, { children: _jsx(PlayerDirectoryPage, {}) }) }), _jsx(Route, { path: "/admin/tournament-admins", element: _jsx(RequireAuth, { role: "PLATFORM_ADMIN", children: _jsx(TournamentAdminManagementPage, {}) }) }), _jsx(Route, { path: "/tournaments/:id", element: _jsx(RequireAuth, { children: _jsx(TournamentDashboardPage, {}) }) }), _jsx(Route, { path: "/tournaments/:id/players", element: _jsx(RequireAuth, { children: _jsx(PlayersPage, {}) }) }), _jsx(Route, { path: "/tournaments/:id/players/:playerId", element: _jsx(RequireAuth, { children: _jsx(PlayerStatsPage, {}) }) }), _jsx(Route, { path: "/tournaments/:id/players/:playerId/parent-zone", element: _jsx(RequireAuth, { children: _jsx(ParentZonePage, {}) }) }), _jsx(Route, { path: "/tournaments/:id/teams", element: _jsx(RequireAuth, { children: _jsx(TeamsPage, {}) }) }), _jsx(Route, { path: "/tournaments/:id/fixtures", element: _jsx(RequireAuth, { children: _jsx(FixturesPage, {}) }) }), _jsx(Route, { path: "/tournaments/:id/standings", element: _jsx(RequireAuth, { children: _jsx(StandingsPage, {}) }) }), _jsx(Route, { path: "/tournaments/:id/shareables", element: _jsx(RequireAuth, { children: _jsx(ShareablesPage, {}) }) })] }) }) }));
}
