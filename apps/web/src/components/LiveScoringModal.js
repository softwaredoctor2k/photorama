import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
const courtZones = [
    "BACK_LEFT",
    "BACK_CENTER",
    "BACK_RIGHT",
    "MID_LEFT",
    "MID_CENTER",
    "MID_RIGHT",
    "FRONT_LEFT",
    "FRONT_CENTER",
    "FRONT_RIGHT"
];
const shotTypes = ["SMASH", "DROP", "NET", "CLEAR", "DRIVE", "LIFT", "PUSH", "OTHER"];
const labelZone = (zone) => zone.replaceAll("_", " ");
const zoneGridPositions = {
    BACK_LEFT: { column: 1, row: 1 },
    BACK_CENTER: { column: 2, row: 1 },
    BACK_RIGHT: { column: 3, row: 1 },
    MID_LEFT: { column: 1, row: 2 },
    MID_CENTER: { column: 2, row: 2 },
    MID_RIGHT: { column: 3, row: 2 },
    FRONT_LEFT: { column: 1, row: 3 },
    FRONT_CENTER: { column: 2, row: 3 },
    FRONT_RIGHT: { column: 3, row: 3 }
};
const parseEventMetadata = (note) => {
    const raw = note ?? "";
    const serverMatch = raw.match(/\[SERVER:([^\]]+)\]/);
    const receiverMatch = raw.match(/\[RECEIVER:([^\]]+)\]/);
    const isServeFault = raw.includes("[SERVE_FAULT]");
    const displayNote = raw
        .replace(/\[SERVER:[^\]]+\]/g, "")
        .replace(/\[RECEIVER:[^\]]+\]/g, "")
        .replace(/\[SERVE_FAULT\]/g, "")
        .trim();
    return {
        serverPlayerId: serverMatch?.[1] ?? "",
        receiverPlayerId: receiverMatch?.[1] ?? "",
        isServeFault,
        displayNote
    };
};
export function LiveScoringModal({ open, match, tournament, onClose, onUpdated }) {
    const [events, setEvents] = useState([]);
    const [homeScore, setHomeScore] = useState(0);
    const [awayScore, setAwayScore] = useState(0);
    const [currentServerId, setCurrentServerId] = useState("");
    const [currentReceiverId, setCurrentReceiverId] = useState("");
    const [scoringSide, setScoringSide] = useState("HOME");
    const [scoringPlayerId, setScoringPlayerId] = useState("");
    const [faultSide, setFaultSide] = useState("");
    const [faultPlayerId, setFaultPlayerId] = useState("");
    const [serveFault, setServeFault] = useState(false);
    const [shotType, setShotType] = useState("SMASH");
    const [courtZone, setCourtZone] = useState("MID_CENTER");
    const [note, setNote] = useState("");
    const [error, setError] = useState(null);
    const playerOptions = useMemo(() => {
        if (!match || !tournament) {
            return [];
        }
        const players = tournament.players ?? [];
        const teams = tournament.teams ?? [];
        const options = [];
        if (match.homePlayerId) {
            const player = players.find((entry) => entry.id === match.homePlayerId);
            if (player) {
                options.push({ id: player.id, name: player.name, side: "HOME" });
            }
        }
        if (match.awayPlayerId) {
            const player = players.find((entry) => entry.id === match.awayPlayerId);
            if (player) {
                options.push({ id: player.id, name: player.name, side: "AWAY" });
            }
        }
        const homeTeam = teams.find((entry) => entry.id === match.homeTeamId);
        const awayTeam = teams.find((entry) => entry.id === match.awayTeamId);
        for (const slot of homeTeam?.players ?? []) {
            options.push({ id: slot.player.id, name: slot.player.name, side: "HOME" });
        }
        for (const slot of awayTeam?.players ?? []) {
            options.push({ id: slot.player.id, name: slot.player.name, side: "AWAY" });
        }
        return options;
    }, [match, tournament]);
    const filteredScoringPlayers = playerOptions.filter((player) => player.side === scoringSide);
    const filteredFaultPlayers = faultSide ? playerOptions.filter((player) => player.side === faultSide) : [];
    const playerById = new Map(playerOptions.map((player) => [player.id, player]));
    const sidePlayers = (side) => playerOptions.filter((player) => player.side === side);
    const otherPlayerOnSide = (playerId, side) => {
        const options = sidePlayers(side);
        return options.find((player) => player.id !== playerId)?.id ?? options[0]?.id ?? "";
    };
    const computeNextServeState = ({ serverId, receiverId, scoringSide: winningSide }) => {
        const server = playerById.get(serverId);
        const receiver = playerById.get(receiverId);
        if (!server || !receiver) {
            return {
                nextServerId: "",
                nextReceiverId: ""
            };
        }
        if (winningSide === server.side) {
            return {
                nextServerId: server.id,
                nextReceiverId: sidePlayers(receiver.side).length > 1 ? otherPlayerOnSide(receiver.id, receiver.side) : receiver.id
            };
        }
        return {
            nextServerId: receiver.id,
            nextReceiverId: server.id
        };
    };
    const scoreTimeline = useMemo(() => {
        let runningHome = 0;
        let runningAway = 0;
        return events.map((event) => {
            if (event.scoringSide === "HOME") {
                runningHome += 1;
            }
            else {
                runningAway += 1;
            }
            return {
                event,
                scoreCall: `${runningHome}-${runningAway}`
            };
        });
    }, [events]);
    const load = async () => {
        if (!match) {
            return;
        }
        try {
            const result = await api.getLiveScore(match.id);
            setEvents(result.events);
            setHomeScore(result.liveScore.homeScore);
            setAwayScore(result.liveScore.awayScore);
            if (result.events.length > 0) {
                const lastEvent = result.events[result.events.length - 1];
                const metadata = parseEventMetadata(lastEvent.note);
                if (metadata.serverPlayerId && metadata.receiverPlayerId) {
                    const nextServeState = computeNextServeState({
                        serverId: metadata.serverPlayerId,
                        receiverId: metadata.receiverPlayerId,
                        scoringSide: lastEvent.scoringSide
                    });
                    setCurrentServerId(nextServeState.nextServerId);
                    setCurrentReceiverId(nextServeState.nextReceiverId);
                }
            }
            else {
                setCurrentServerId(playerOptions.find((player) => player.side === "HOME")?.id ?? "");
                setCurrentReceiverId(playerOptions.find((player) => player.side === "AWAY")?.id ?? "");
            }
            setError(null);
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        if (!open || !match) {
            return;
        }
        void load();
    }, [match, open, tournament]);
    const serverSide = playerById.get(currentServerId)?.side;
    const receiverCandidates = serverSide
        ? playerOptions.filter((player) => player.side !== serverSide)
        : playerOptions;
    const submitRally = async () => {
        if (!match) {
            return;
        }
        try {
            const result = await api.addLiveScoreEvent(match.id, {
                scoringSide,
                serverPlayerId: currentServerId || undefined,
                receiverPlayerId: currentReceiverId || undefined,
                scoringPlayerId: scoringPlayerId || undefined,
                faultSide: faultSide || undefined,
                faultPlayerId: faultPlayerId || undefined,
                serveFault,
                shotType,
                courtZone,
                note: note.trim() || undefined
            });
            setHomeScore(result.liveScore.homeScore);
            setAwayScore(result.liveScore.awayScore);
            setScoringPlayerId("");
            setFaultSide("");
            setFaultPlayerId("");
            setServeFault(false);
            setShotType("SMASH");
            setCourtZone("MID_CENTER");
            setNote("");
            if (currentServerId && currentReceiverId) {
                const nextServeState = computeNextServeState({
                    serverId: currentServerId,
                    receiverId: currentReceiverId,
                    scoringSide
                });
                setCurrentServerId(nextServeState.nextServerId);
                setCurrentReceiverId(nextServeState.nextReceiverId);
                setScoringSide(nextServeState.nextServerId ? playerById.get(nextServeState.nextServerId)?.side ?? "HOME" : scoringSide);
            }
            await load();
            await onUpdated();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const sideLabel = (side) => {
        if (!match || !tournament) {
            return side;
        }
        const playerMap = new Map((tournament.players ?? []).map((player) => [player.id, player.name]));
        const teamMap = new Map((tournament.teams ?? []).map((team) => [team.id, team.name]));
        if (side === "HOME") {
            return match.homePlayerId
                ? (playerMap.get(match.homePlayerId) ?? "Home")
                : (teamMap.get(match.homeTeamId ?? "") ?? "Home");
        }
        return match.awayPlayerId
            ? (playerMap.get(match.awayPlayerId) ?? "Away")
            : (teamMap.get(match.awayTeamId ?? "") ?? "Away");
    };
    return (_jsxs(Dialog, { open: open, onClose: onClose, fullWidth: true, maxWidth: "md", children: [_jsx(DialogTitle, { children: "Live Scoring" }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsxs(Stack, { spacing: 3, children: [_jsxs(Paper, { sx: { p: 2 }, children: [_jsx(Typography, { variant: "h6", children: "Live Match Score" }), _jsxs(Typography, { sx: { mt: 1 }, children: [sideLabel("HOME"), " ", homeScore, " - ", awayScore, " ", sideLabel("AWAY")] }), _jsxs(Typography, { variant: "body2", color: "text.secondary", sx: { mt: 0.5 }, children: ["Score Call: ", homeScore, "-", awayScore] })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsxs(Paper, { sx: { p: 2 }, children: [_jsx(Typography, { variant: "h6", children: "Record Next Point" }), _jsxs(Grid, { container: true, spacing: 2, sx: { mt: 0.5 }, children: [_jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Current Server", value: currentServerId, onChange: (event) => {
                                                    const nextServerId = event.target.value;
                                                    const nextServerSide = playerById.get(nextServerId)?.side;
                                                    setCurrentServerId(nextServerId);
                                                    setScoringSide(nextServerSide ?? "HOME");
                                                    setScoringPlayerId("");
                                                    const defaultReceiver = playerOptions.find((player) => player.side !== nextServerSide)?.id;
                                                    if (defaultReceiver) {
                                                        setCurrentReceiverId(defaultReceiver);
                                                    }
                                                }, children: playerOptions.map((player) => (_jsx(MenuItem, { value: player.id, children: player.name }, player.id))) }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Current Receiver", value: currentReceiverId, onChange: (event) => setCurrentReceiverId(event.target.value), children: receiverCandidates.map((player) => (_jsx(MenuItem, { value: player.id, children: player.name }, player.id))) }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Point Won By", value: scoringSide, onChange: (event) => {
                                                    setScoringSide(event.target.value);
                                                    setScoringPlayerId("");
                                                }, children: [_jsx(MenuItem, { value: "HOME", children: sideLabel("HOME") }), _jsx(MenuItem, { value: "AWAY", children: sideLabel("AWAY") })] }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Winning Player", value: scoringPlayerId, onChange: (event) => setScoringPlayerId(event.target.value), children: [_jsx(MenuItem, { value: "", children: "Not specified" }), filteredScoringPlayers.map((player) => (_jsx(MenuItem, { value: player.id, children: player.name }, player.id)))] }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Shot / Outcome", value: shotType, onChange: (event) => setShotType(event.target.value), children: shotTypes.map((item) => (_jsx(MenuItem, { value: item, children: item }, item))) }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Fault Side", value: faultSide, onChange: (event) => {
                                                    const nextSide = event.target.value;
                                                    setFaultSide(nextSide);
                                                    setFaultPlayerId("");
                                                }, children: [_jsx(MenuItem, { value: "", children: "None" }), _jsx(MenuItem, { value: "HOME", children: sideLabel("HOME") }), _jsx(MenuItem, { value: "AWAY", children: sideLabel("AWAY") })] }) }), _jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Fault Player", value: faultPlayerId, onChange: (event) => setFaultPlayerId(event.target.value), children: [_jsx(MenuItem, { value: "", children: "Not specified" }), filteredFaultPlayers.map((player) => (_jsx(MenuItem, { value: player.id, children: player.name }, player.id)))] }) }), _jsx(Grid, { size: { xs: 12, md: 8 }, children: _jsx(TextField, { fullWidth: true, label: "Note", value: note, onChange: (event) => setNote(event.target.value), placeholder: "Example: steep cross smash forced a weak net reply" }) }), _jsxs(Grid, { size: { xs: 12 }, children: [_jsx(FormControlLabel, { control: _jsx(Checkbox, { checked: serveFault, onChange: (event) => {
                                                            const checked = event.target.checked;
                                                            setServeFault(checked);
                                                            if (checked && !faultSide) {
                                                                setFaultSide(scoringSide === "HOME" ? "AWAY" : "HOME");
                                                            }
                                                        } }), label: "Serve mistake" }), _jsx(Typography, { variant: "caption", color: "text.secondary", sx: { display: "block", mt: -0.5 }, children: "Use this when the point ended because of a service error. Choose the player who made the serve mistake." }), _jsx(Typography, { variant: "caption", color: "text.secondary", sx: { display: "block", mt: 0.75 }, children: "Next rally auto-fills the server and receiver using badminton service flow after each point." })] })] }), _jsx(Typography, { variant: "subtitle1", sx: { mt: 2, mb: 1 }, children: "Court Map: Tap the area where the point was won" }), _jsx(Box, { sx: {
                                        position: "relative",
                                        border: "2px solid",
                                        borderColor: "primary.main",
                                        borderRadius: 3,
                                        p: { xs: 1, md: 1.5 },
                                        background: "linear-gradient(180deg, rgba(18, 40, 55, 0.96), rgba(14, 29, 40, 0.98))",
                                        overflow: "hidden"
                                    }, children: _jsxs(Box, { sx: {
                                            position: "relative",
                                            display: "grid",
                                            gridTemplateColumns: "repeat(3, 1fr)",
                                            gridTemplateRows: "repeat(3, 1fr)",
                                            gap: 1,
                                            aspectRatio: "0.55 / 1",
                                            minHeight: { xs: 320, md: 420 },
                                            borderRadius: 2,
                                            p: 1,
                                            background: "linear-gradient(180deg, rgba(20, 69, 55, 0.96) 0%, rgba(15, 56, 45, 0.98) 100%)"
                                        }, children: [_jsx(Box, { sx: {
                                                    position: "absolute",
                                                    left: "50%",
                                                    top: 8,
                                                    bottom: 8,
                                                    width: 2,
                                                    transform: "translateX(-50%)",
                                                    backgroundColor: "rgba(232, 238, 246, 0.22)"
                                                } }), _jsx(Box, { sx: {
                                                    position: "absolute",
                                                    left: 8,
                                                    right: 8,
                                                    top: "33.333%",
                                                    height: 2,
                                                    transform: "translateY(-1px)",
                                                    backgroundColor: "rgba(232, 238, 246, 0.18)"
                                                } }), _jsx(Box, { sx: {
                                                    position: "absolute",
                                                    left: 8,
                                                    right: 8,
                                                    top: "66.666%",
                                                    height: 2,
                                                    transform: "translateY(-1px)",
                                                    backgroundColor: "rgba(232, 238, 246, 0.18)"
                                                } }), _jsx(Box, { sx: {
                                                    position: "absolute",
                                                    left: 8,
                                                    right: 8,
                                                    top: "50%",
                                                    height: 3,
                                                    transform: "translateY(-1px)",
                                                    backgroundColor: "primary.main",
                                                    boxShadow: "0 0 12px rgba(41, 240, 192, 0.35)"
                                                } }), _jsx(Typography, { variant: "caption", sx: {
                                                    position: "absolute",
                                                    top: 14,
                                                    left: 16,
                                                    color: "text.secondary",
                                                    letterSpacing: "0.08em"
                                                }, children: "BACK COURT" }), _jsx(Typography, { variant: "caption", sx: {
                                                    position: "absolute",
                                                    top: "calc(50% - 12px)",
                                                    right: 16,
                                                    color: "text.secondary",
                                                    letterSpacing: "0.08em"
                                                }, children: "NET" }), _jsx(Typography, { variant: "caption", sx: {
                                                    position: "absolute",
                                                    bottom: 14,
                                                    left: 16,
                                                    color: "text.secondary",
                                                    letterSpacing: "0.08em"
                                                }, children: "FRONT COURT" }), courtZones.map((zone) => (_jsx(Box, { sx: {
                                                    gridColumn: zoneGridPositions[zone].column,
                                                    gridRow: zoneGridPositions[zone].row
                                                }, children: _jsx(Button, { fullWidth: true, variant: "text", onClick: () => setCourtZone(zone), sx: {
                                                        height: "100%",
                                                        minHeight: { xs: 78, md: 104 },
                                                        borderRadius: 2,
                                                        border: "1px solid",
                                                        borderColor: courtZone === zone ? "primary.main" : "rgba(232, 238, 246, 0.14)",
                                                        backgroundColor: courtZone === zone ? "rgba(41, 240, 192, 0.18)" : "rgba(255, 255, 255, 0.03)",
                                                        color: courtZone === zone ? "text.primary" : "text.secondary",
                                                        fontWeight: courtZone === zone ? 700 : 500,
                                                        transition: "all 120ms ease",
                                                        "&:hover": {
                                                            backgroundColor: courtZone === zone
                                                                ? "rgba(41, 240, 192, 0.22)"
                                                                : "rgba(255, 255, 255, 0.06)"
                                                        }
                                                    }, children: labelZone(zone) }) }, zone)))] }) }), _jsx(Stack, { direction: "row", justifyContent: "flex-end", sx: { mt: 2 }, children: _jsx(Button, { variant: "contained", onClick: submitRally, children: "Add Rally Point" }) })] }), _jsxs(Paper, { sx: { p: 2 }, children: [_jsx(Typography, { variant: "h6", children: "Rally Timeline" }), _jsx(Stack, { spacing: 1, sx: { mt: 1, maxHeight: 300, overflowY: "auto" }, children: events.length === 0 ? (_jsx(Typography, { color: "text.secondary", children: "No rally points recorded yet." })) : (scoreTimeline.map(({ event, scoreCall }) => {
                                        const metadata = parseEventMetadata(event.note);
                                        return (_jsxs("div", { children: [_jsxs(Typography, { fontWeight: 700, children: ["Rally ", event.sequenceNumber, ": ", event.scoringPlayer?.name ?? sideLabel(event.scoringSide), " won the point (", scoreCall, ")"] }), _jsxs(Typography, { color: "text.secondary", children: [metadata.serverPlayerId || metadata.receiverPlayerId
                                                            ? `Serve: ${playerById.get(metadata.serverPlayerId)?.name ?? "Unknown"} to ${playerById.get(metadata.receiverPlayerId)?.name ?? "Unknown"} · `
                                                            : "", "Shot: ", event.shotType, " \u00B7 Zone: ", labelZone(event.courtZone), metadata.isServeFault ? " · Serve Mistake" : "", event.faultPlayer
                                                            ? ` · Fault: ${event.faultPlayer.name}`
                                                            : event.faultSide
                                                                ? ` · Fault Side: ${sideLabel(event.faultSide)}`
                                                                : ""] }), metadata.displayNote ? (_jsxs(Typography, { color: "text.secondary", children: ["Note: ", metadata.displayNote] })) : null, _jsx(Divider, { sx: { mt: 1 } })] }, event.id));
                                    })) })] })] }) }), _jsx(DialogActions, { children: _jsx(Button, { onClick: onClose, children: "Close" }) })] }));
}
