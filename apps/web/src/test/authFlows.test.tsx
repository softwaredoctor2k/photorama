import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AdminAccessPage } from "../pages/AdminAccessPage";
import { CreateTournamentPage } from "../pages/CreateTournamentPage";
import { RequireAuth } from "../auth/RequireAuth";
import { AuthUser } from "../types";

const apiMock = vi.hoisted(() => ({
  getBootstrapStatus: vi.fn(),
  bootstrapRegister: vi.fn(),
  login: vi.fn()
}));

const authMock = vi.hoisted(() => ({
  user: null as AuthUser | null,
  loading: false,
  refreshUser: vi.fn(),
  logout: vi.fn(),
  hasRole: vi.fn()
}));

vi.mock("../api/client", () => ({
  api: apiMock
}));

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => authMock
}));

describe("auth ui", () => {
  beforeEach(() => {
    apiMock.getBootstrapStatus.mockReset();
    authMock.user = null;
    authMock.loading = false;
  });

  it("shows Initial Setup when bootstrap is not initialized", async () => {
    apiMock.getBootstrapStatus.mockResolvedValue({ platformAdminInitialized: false });

    render(
      <MemoryRouter>
        <AdminAccessPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Initial Setup")).toBeInTheDocument();
    });
  });

  it("shows Login when bootstrap is initialized", async () => {
    apiMock.getBootstrapStatus.mockResolvedValue({ platformAdminInitialized: true });

    render(
      <MemoryRouter>
        <AdminAccessPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Login" })).toBeInTheDocument();
    });
  });

  it("CreateTournamentPage does not render any admin pin field", () => {
    authMock.user = {
      id: "u1",
      name: "Platform Admin",
      email: "admin@example.com",
      role: "PLATFORM_ADMIN"
    };

    render(
      <MemoryRouter>
        <Routes>
          <Route
            path="/"
            element={
              <RequireAuth role="PLATFORM_ADMIN">
                <CreateTournamentPage />
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByLabelText(/admin pin/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/website admin pin/i)).not.toBeInTheDocument();
  });

  it("RequireAuth redirects when not logged in", () => {
    render(
      <MemoryRouter initialEntries={["/secure"]}>
        <Routes>
          <Route
            path="/"
            element={<div>Admin Access</div>}
          />
          <Route
            path="/secure"
            element={
              <RequireAuth>
                <div>Secret</div>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Admin Access")).toBeInTheDocument();
  });
});
