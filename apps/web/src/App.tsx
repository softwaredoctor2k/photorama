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
  return (
    <AuthProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<AdminAccessPage />} />
          <Route path="/install" element={<InstallPage />} />
          <Route
            path="/tournaments"
            element={
              <RequireAuth>
                <HomePage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/new"
            element={
              <RequireAuth role="PLATFORM_ADMIN">
                <CreateTournamentPage />
              </RequireAuth>
            }
          />
          <Route
            path="/players"
            element={
              <RequireAuth>
                <PlayerDirectoryPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin/tournament-admins"
            element={
              <RequireAuth role="PLATFORM_ADMIN">
                <TournamentAdminManagementPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id"
            element={
              <RequireAuth>
                <TournamentDashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id/players"
            element={
              <RequireAuth>
                <PlayersPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id/players/:playerId"
            element={
              <RequireAuth>
                <PlayerStatsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id/players/:playerId/parent-zone"
            element={
              <RequireAuth>
                <ParentZonePage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id/teams"
            element={
              <RequireAuth>
                <TeamsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id/fixtures"
            element={
              <RequireAuth>
                <FixturesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id/standings"
            element={
              <RequireAuth>
                <StandingsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tournaments/:id/shareables"
            element={
              <RequireAuth>
                <ShareablesPage />
              </RequireAuth>
            }
          />
        </Routes>
      </AppShell>
    </AuthProvider>
  );
}
