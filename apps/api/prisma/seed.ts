import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { generateFixtures } from "../src/lib/fixtureGenerator.js";
import { hashPassword } from "../src/lib/passwords.js";
import { generateSchedule } from "../src/lib/scheduler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const loadEnvFile = (filePath: string) => {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
};

loadEnvFile(path.resolve(__dirname, "../.env"));
loadEnvFile(path.resolve(__dirname, "../../../.env"));

const prisma = new PrismaClient();

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.match.deleteMany();
  await prisma.tournamentAdminAssignment.deleteMany();
  await prisma.teamPlayer.deleteMany();
  await prisma.team.deleteMany();
  await prisma.player.deleteMany();
  await prisma.tournament.deleteMany();
  await prisma.user.deleteMany();

  const tournament = await prisma.tournament.create({
    data: {
      name: "Spring Smash Cup",
      managerName: "Club Match Director",
      location: "Community Sports Hall",
      startDate: new Date("2026-03-07T09:00:00.000Z"),
      endDate: new Date("2026-03-28T12:00:00.000Z"),
      format: "ROUND_ROBIN_SINGLES",
      scoringRules: { pointsPerGame: 21, bestOf: 3 },
      courtCount: 2,
      matchDuration: 20,
      sessionMinutes: 60,
      daysOfWeek: ["SAT"],
      startTime: "09:00",
      endTime: "11:00",
      randomSeed: "seed-2026"
    }
  });

  const players = await Promise.all(
    Array.from({ length: 10 }).map((_, index) =>
      prisma.player.create({
        data: {
          tournamentId: tournament.id,
          name: `Player ${index + 1}`,
          age: 18 + index,
          skillLevel: index < 3 ? "Advanced" : index < 7 ? "Intermediate" : "Beginner",
          phone: `555-010${index}`,
          email: `player${index + 1}@example.com`
        }
      })
    )
  );

  const platformAdmin = await prisma.user.create({
    data: {
      name: "Platform Admin",
      email: "platform@example.com",
      passwordHash: hashPassword("Password123!"),
      role: "PLATFORM_ADMIN",
      status: "ACTIVE",
      approvedAt: new Date()
    }
  });

  const tournamentAdmin = await prisma.user.create({
    data: {
      name: "Tournament Admin",
      email: "tadmin@example.com",
      passwordHash: hashPassword("Password123!"),
      role: "TOURNAMENT_ADMIN",
      status: "ACTIVE",
      approvedAt: new Date(),
      approvedByUserId: platformAdmin.id
    }
  });

  await prisma.tournamentAdminAssignment.create({
    data: {
      userId: tournamentAdmin.id,
      tournamentId: tournament.id
    }
  });

  const fixtures = generateFixtures({
    format: tournament.format,
    randomSeed: tournament.randomSeed,
    players: players.map((player) => ({
      id: player.id,
      name: player.name
    })),
    teams: []
  });

  const scheduled = generateSchedule({
    fixtures,
    startDate: tournament.startDate,
    courtCount: tournament.courtCount,
    matchDuration: tournament.matchDuration,
    sessionMinutes: tournament.sessionMinutes,
    daysOfWeek: tournament.daysOfWeek,
    windowStart: tournament.startTime,
    windowEnd: tournament.endTime
  });

  await prisma.match.createMany({
    data: scheduled.map((match) => ({
      tournamentId: tournament.id,
      roundNumber: match.roundNumber,
      slotIndex: match.slotIndex,
      courtNumber: match.courtNumber,
      scheduledAt: match.scheduledAt,
      homePlayerId: match.homePlayerId,
      awayPlayerId: match.awayPlayerId,
      byePlayerId: match.byePlayerId,
      isBye: match.isBye,
      winnerRef: match.winnerRef
    }))
  });

  await prisma.auditLog.createMany({
    data: [
      {
        tournamentId: tournament.id,
        action: "CREATE_TOURNAMENT",
        actor: "seed",
        payload: { tournamentId: tournament.id }
      },
      {
        tournamentId: tournament.id,
        action: "GENERATE_FIXTURES",
        actor: "seed",
        payload: { matchCount: scheduled.length }
      }
    ]
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
