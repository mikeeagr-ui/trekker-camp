/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export class UnoGame1795789355548 {
    name = 'UnoGame1795789355548'

    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "uno_game" ("id" character varying(32) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL, "startedAt" TIMESTAMP WITH TIME ZONE, "endedAt" TIMESTAMP WITH TIME ZONE, "hostId" character varying(32) NOT NULL, "guestId" character varying(32), "hostReady" boolean NOT NULL DEFAULT false, "guestReady" boolean NOT NULL DEFAULT false, "isStarted" boolean NOT NULL DEFAULT false, "isEnded" boolean NOT NULL DEFAULT false, "winnerId" character varying(32), "surrenderedUserId" character varying(32), "source" character varying(16) NOT NULL DEFAULT 'match', "targetScore" integer NOT NULL DEFAULT 500, "state" jsonb DEFAULT null, "logs" jsonb NOT NULL DEFAULT '[]', "roomCode" character varying(32), CONSTRAINT "UQ_uno_game_roomCode" UNIQUE ("roomCode"), CONSTRAINT "FK_uno_game_host" FOREIGN KEY ("hostId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_uno_game_guest" FOREIGN KEY ("guestId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "PK_uno_game" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_uno_game_createdAt" ON "uno_game" ("createdAt")`);
        await queryRunner.query(`CREATE INDEX "IDX_uno_game_hostId" ON "uno_game" ("hostId")`);
        await queryRunner.query(`CREATE INDEX "IDX_uno_game_guestId" ON "uno_game" ("guestId")`);
    }

    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX "IDX_uno_game_guestId"`);
        await queryRunner.query(`DROP INDEX "IDX_uno_game_hostId"`);
        await queryRunner.query(`DROP INDEX "IDX_uno_game_createdAt"`);
        await queryRunner.query(`DROP TABLE "uno_game"`);
    }
}
