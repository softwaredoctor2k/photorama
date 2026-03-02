import { jsx as _jsx } from "react/jsx-runtime";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TournamentFormWizard, tournamentFormSchema } from "../components/TournamentFormWizard";
describe("tournament form schema", () => {
    it("accepts a valid payload", () => {
        const result = tournamentFormSchema.safeParse({
            name: "Club Ladder",
            managerName: "Sam Coach",
            location: "Hall A",
            startDate: "2026-03-07T09:00",
            endDate: "2026-03-07T11:00",
            format: "ROUND_ROBIN_SINGLES",
            pointsPerGame: 21,
            bestOf: 3,
            courtCount: 2,
            matchDuration: 20,
            sessionMinutes: 60,
            daysOfWeek: ["SAT"],
            startTime: "09:00",
            endTime: "10:00",
            randomSeed: "balanced-draw"
        });
        expect(result.success).toBe(true);
    });
    it("renders the wizard fields", () => {
        render(_jsx(TournamentFormWizard, { onSubmit: async () => undefined }));
        expect(screen.getByText("Create Tournament")).toBeInTheDocument();
        expect(screen.getByLabelText("Tournament Name")).toBeInTheDocument();
    });
});
