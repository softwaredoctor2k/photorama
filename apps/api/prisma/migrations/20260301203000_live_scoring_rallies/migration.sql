CREATE TYPE "ScoringSide" AS ENUM ('HOME', 'AWAY');
CREATE TYPE "RallyShotType" AS ENUM ('SMASH', 'DROP', 'NET', 'CLEAR', 'DRIVE', 'LIFT', 'PUSH', 'OTHER');
CREATE TYPE "CourtZone" AS ENUM (
  'FRONT_LEFT',
  'FRONT_CENTER',
  'FRONT_RIGHT',
  'MID_LEFT',
  'MID_CENTER',
  'MID_RIGHT',
  'BACK_LEFT',
  'BACK_CENTER',
  'BACK_RIGHT'
);

CREATE TABLE "RallyEvent" (
  "id" TEXT NOT NULL,
  "matchId" TEXT NOT NULL,
  "sequenceNumber" INTEGER NOT NULL,
  "scoringSide" "ScoringSide" NOT NULL,
  "scoringPlayerId" TEXT,
  "faultSide" "ScoringSide",
  "faultPlayerId" TEXT,
  "shotType" "RallyShotType" NOT NULL,
  "courtZone" "CourtZone" NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RallyEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RallyEvent_matchId_sequenceNumber_key" ON "RallyEvent"("matchId", "sequenceNumber");

ALTER TABLE "RallyEvent" ADD CONSTRAINT "RallyEvent_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RallyEvent" ADD CONSTRAINT "RallyEvent_scoringPlayerId_fkey" FOREIGN KEY ("scoringPlayerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RallyEvent" ADD CONSTRAINT "RallyEvent_faultPlayerId_fkey" FOREIGN KEY ("faultPlayerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;
