/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { UnoService } from '@/core/UnoService.js';
import { UnoGameEntityService } from '@/core/entities/UnoGameEntityService.js';
import { ApiError } from '../../error.js';

export const meta = {
	requireCredential: false,
	errors: {
		noSuchGame: {
			message: 'No such game.',
			code: 'NO_SUCH_GAME',
			id: 'd65e781a-e684-4e91-be52-ea31af6a4d63',
		},
	},
	res: {
		type: 'object',
		optional: false, nullable: false,
		ref: 'UnoGameDetailed',
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		gameId: { type: 'string', format: 'misskey:id' },
	},
	required: ['gameId'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private unoService: UnoService,
		private unoGameEntityService: UnoGameEntityService,
	) {
		super(meta, paramDef, async (ps, me) => {
			const game = await this.unoService.get(ps.gameId);
			if (game == null) throw new ApiError(meta.errors.noSuchGame);
			return await this.unoGameEntityService.packDetail(game);
		});
	}
}
