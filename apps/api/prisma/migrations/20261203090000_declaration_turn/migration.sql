-- Roadmap item 76 (QUESTIONS.md VEH-49, PRD Requirement 9.16): every other vehicle is
-- declared as it is onboarded. One count of turns for the whole System, in one row.
CREATE TABLE "declaration_turn" (
    "id" INTEGER NOT NULL,
    "taken" BIGINT NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "declaration_turn_pkey" PRIMARY KEY ("id")
);

-- The one row. No turn has been taken, so the next one, the first, declares.
INSERT INTO "declaration_turn" ("id", "taken", "updated_at") VALUES (1, 0, CURRENT_TIMESTAMP);
