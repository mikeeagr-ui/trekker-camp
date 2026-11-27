/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export class UnoGame1795791715694 {
    name = 'UnoGame1795791715694'

    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "uno_game" ("id" character varying(32) NOT NULL, "startedAt" TIMESTAMP WITH TIME ZONE, "endedAt" TIMESTAMP WITH TIME ZONE, "hostId" character varying(32) NOT NULL, "guestId" character varying(32), "hostReady" boolean NOT NULL DEFAULT false, "guestReady" boolean NOT NULL DEFAULT false, "isStarted" boolean NOT NULL DEFAULT false, "isEnded" boolean NOT NULL DEFAULT false, "winnerId" character varying(32), "surrenderedUserId" character varying(32), "source" character varying(16) NOT NULL DEFAULT 'match', "targetScore" integer NOT NULL DEFAULT '500', "state" jsonb, "logs" jsonb NOT NULL DEFAULT '[]', "roomCode" character varying(32), CONSTRAINT "PK_534c46474baa4006e57c27221bd" PRIMARY KEY ("id")); COMMENT ON COLUMN "uno_game"."startedAt" IS 'The started date of the UnoGame.'; COMMENT ON COLUMN "uno_game"."endedAt" IS 'The ended date of the UnoGame.'`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_04080c578f94293bb9e3c9d712" ON "uno_game"  ("roomCode") `);
        await queryRunner.query(`ALTER TABLE "uno_game" ADD CONSTRAINT "FK_e53e99812ac6d9749566f7096b5" FOREIGN KEY ("hostId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "uno_game" ADD CONSTRAINT "FK_c1b775b77e7483050e3d6605504" FOREIGN KEY ("guestId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "uno_game" DROP CONSTRAINT "FK_c1b775b77e7483050e3d6605504"`);
        await queryRunner.query(`ALTER TABLE "uno_game" DROP CONSTRAINT "FK_e53e99812ac6d9749566f7096b5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_04080c578f94293bb9e3c9d712"`);
        await queryRunner.query(`DROP TABLE "uno_game"`);
    }
}
