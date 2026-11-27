/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { UnoService } from '@/core/UnoService.js';
import { UnoGameEntityService } from '@/core/entities/UnoGameEntityService.js';
import { ApiError } from '../../error.js';
import { GetterService } from '../../GetterService.js';

export const meta = {
	requireCredential: true,

	kind: 'write:account',

	errors: {
		noSuchUser: {
			message: 'No such user.',
			code: 'NO_SUCH_USER',
			id: '161b1328-1944-413e-bf08-e22048c922c3',
		},
		isYourself: {
			message: 'Target user is yourself.',
			code: 'TARGET_IS_YOURSELF',
			id: '4d678be8-a306-4b6c-896d-d49d5dc82f0c',
		},
	},

	res: {
		type: 'object',
		optional: true,
		ref: 'UnoGameDetailed',
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		userId: { type: 'string', format: 'misskey:id', nullable: true },
		multiple: { type: 'boolean', default: false },
		targetScore: { type: 'integer', minimum: 100, maximum: 9999, default: 500 },
	},
	required: [],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private getterService: GetterService,
		private unoService: UnoService,
		private unoGameEntityService: UnoGameEntityService,
	) {
		super(meta, paramDef, async (ps, me) => {
			if (ps.userId === me.id) throw new ApiError(meta.errors.isYourself);

			const target = ps.userId ? await this.getterService.getUser(ps.userId).catch(err => {
				if (err.id === '15348ddd-432d-49c2-8a5a-8069753becff') throw new ApiError(meta.errors.noSuchUser);
				throw err;
			}) : null;

			const game = await this.unoService.match(me, target, ps.multiple, ps.targetScore);
			if (game == null) return;
			return await this.unoGameEntityService.packDetail(game);
		});
	}
}
