/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { UnoService } from '@/core/UnoService.js';

export const meta = {
	requireCredential: true,
	kind: 'write:account',
	errors: {},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		gameId: { type: 'string', format: 'misskey:id' },
		winnerId: { type: 'string', format: 'misskey:id', nullable: true },
	},
	required: ['gameId'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private unoService: UnoService,
	) {
		super(meta, paramDef, async (ps, me) => {
			await this.unoService.endGame(ps.gameId, me, ps.winnerId ?? null, true);
		});
	}
}
