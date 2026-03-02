import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AdminAccessPage } from "../pages/AdminAccessPage";
import { CreateTournamentPage } from "../pages/CreateTournamentPage";
import { RequireAuth } from "../auth/RequireAuth";
const apiMock = vi.hoisted(() => ({
    getBootstrapStatus: vi.fn(),
    bootstrapRegister: vi.fn(),
    login: vi.fn()
}));
const authMock = vi.hoisted(() => ({
    user: null,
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
        render(_jsx(MemoryRouter, { children: _jsx(AdminAccessPage, {}) }));
        await waitFor(() => {
            expect(screen.getByText("Initial Setup")).toBeInTheDocument();
        });
    });
    it("shows Login when bootstrap is initialized", async () => {
        apiMock.getBootstrapStatus.mockResolvedValue({ platformAdminInitialized: true });
        render(_jsx(MemoryRouter, { children: _jsx(AdminAccessPage, {}) }));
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
        render(_jsx(MemoryRouter, { children: _jsx(Routes, { children: _jsx(Route, { path: "/", element: _jsx(RequireAuth, { role: "PLATFORM_ADMIN", children: _jsx(CreateTournamentPage, {}) }) }) }) }));
        expect(screen.queryByLabelText(/admin pin/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/website admin pin/i)).not.toBeInTheDocument();
    });
    it("RequireAuth redirects when not logged in", () => {
        render(_jsx(MemoryRouter, { initialEntries: ["/secure"], children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx("div", { children: "Admin Access" }) }), _jsx(Route, { path: "/secure", element: _jsx(RequireAuth, { children: _jsx("div", { children: "Secret" }) }) })] }) }));
        expect(screen.getByText("Admin Access")).toBeInTheDocument();
    });
});
