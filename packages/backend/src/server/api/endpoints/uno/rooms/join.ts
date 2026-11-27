/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { UnoService } from '@/core/UnoService.js';
import { UnoGameEntityService } from '@/core/entities/UnoGameEntityService.js';
import { ApiError } from '../../../error.js';

export const meta = {
	requireCredential: true,
	kind: 'write:account',
	errors: {
		noSuchRoom: {
			message: 'No such room.',
			code: 'NO_SUCH_ROOM',
			id: '6cb4beb2-4c1a-474f-86e7-f6fb61e04012',
		},
		roomFull: {
			message: 'The room is full.',
			code: 'ROOM_FULL',
			id: 'afccbda0-0eba-4f5c-8982-70ecabb02196',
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
		roomCode: { type: 'string', minLength: 6, maxLength: 6 },
	},
	required: ['roomCode'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private unoService: UnoService,
		private unoGameEntityService: UnoGameEntityService,
	) {
		super(meta, paramDef, async (ps, me) => {
			let game;
			try {
				game = await this.unoService.joinRoom(me, ps.roomCode.toUpperCase());
			} catch (err: any) {
				if (err.message === 'ROOM_NOT_FOUND') throw new ApiError(meta.errors.noSuchRoom);
				if (err.message === 'ROOM_FULL') throw new ApiError(meta.errors.roomFull);
				throw err;
			}
			return await this.unoGameEntityService.packDetail(game);
		});
	}
}
