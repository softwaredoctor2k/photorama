import { describe, expect, it } from "vitest";
import {
  canBootstrapRegister,
  canListTournamentAdmins,
  canLoginStatus,
  platformAdminInitialized,
  visibleTournamentIds
} from "../src/lib/policies.js";

describe("auth and rbac policies", () => {
  it("bootstrap status is false when no platform admin exists", () => {
    expect(platformAdminInitialized(0)).toBe(false);
  });

  it("bootstrap register works only once", () => {
    expect(canBootstrapRegister(0, true)).toBe(true);
    expect(canBootstrapRegister(1, true)).toBe(false);
  });

  it("bootstrap register rejects wrong pin", () => {
    expect(canBootstrapRegister(0, false)).toBe(false);
  });

  it("login rejects pending users", () => {
    expect(canLoginStatus("PENDING")).toBe(false);
    expect(canLoginStatus("ACTIVE")).toBe(true);
  });

  it("platform admin can list tournament admins", () => {
    expect(canListTournamentAdmins("PLATFORM_ADMIN")).toBe(true);
  });

  it("tournament admin cannot list tournament admins", () => {
    expect(canListTournamentAdmins("TOURNAMENT_ADMIN")).toBe(false);
  });

  it("tournament admin only sees assigned tournaments", () => {
    expect(visibleTournamentIds("TOURNAMENT_ADMIN", ["t1", "t2", "t3"], ["t2"])).toEqual(["t2"]);
    expect(visibleTournamentIds("PLATFORM_ADMIN", ["t1", "t2"], [])).toEqual(["t1", "t2"]);
  });
});
