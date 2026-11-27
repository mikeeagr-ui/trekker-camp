/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { UnoService } from '@/core/UnoService.js';
import { UnoGameEntityService } from '@/core/entities/UnoGameEntityService.js';

export const meta = {
	requireCredential: true,
	kind: 'write:account',
	res: {
		type: 'object',
		optional: false, nullable: false,
		ref: 'UnoGameDetailed',
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		targetScore: { type: 'integer', minimum: 100, maximum: 9999, default: 500 },
	},
	required: [],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private unoService: UnoService,
		private unoGameEntityService: UnoGameEntityService,
	) {
		super(meta, paramDef, async (ps, me) => {
			const game = await this.unoService.createRoom(me, ps.targetScore);
			return await this.unoGameEntityService.packDetail(game);
		});
	}
}
