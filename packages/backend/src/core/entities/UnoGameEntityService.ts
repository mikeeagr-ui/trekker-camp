/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable } from '@nestjs/common';
import { DI } from '@/di-symbols.js';
import type { UnoGamesRepository } from '@/models/_.js';
import { awaitAll } from '@/misc/prelude/await-all.js';
import type { Packed } from '@/misc/json-schema.js';
import type { MiUnoGame } from '@/models/UnoGame.js';
import { bindThis } from '@/decorators.js';
import { IdService } from '@/core/IdService.js';
import { UserEntityService } from './UserEntityService.js';

@Injectable()
export class UnoGameEntityService {
	constructor(
		@Inject(DI.unoGamesRepository)
		private unoGamesRepository: UnoGamesRepository,

		private userEntityService: UserEntityService,
		private idService: IdService,
	) {
	}

	@bindThis
	public async packDetail(
		src: MiUnoGame['id'] | MiUnoGame,
		hint?: {
			packedHost?: Packed<'UserLite'>,
			packedGuest?: Packed<'UserLite'>,
		},
	): Promise<Packed<'UnoGameDetailed'>> {
		const game = typeof src === 'object' ? src : await this.unoGamesRepository.findOneByOrFail({ id: src });

		const host = hint?.packedHost ?? await this.userEntityService.pack(game.host ?? game.hostId);
		const guest = game.guestId && (hint?.packedGuest ?? await this.userEntityService.pack(game.guest ?? game.guestId));

		return await awaitAll({
			id: game.id,
			createdAt: this.idService.parse(game.id).date.toISOString(),
			startedAt: game.startedAt && game.startedAt.toISOString(),
			endedAt: game.endedAt && game.endedAt.toISOString(),
			hostId: game.hostId,
			guestId: game.guestId,
			host,
			guest,
			hostReady: game.hostReady,
			guestReady: game.guestReady,
			isStarted: game.isStarted,
			isEnded: game.isEnded,
			winnerId: game.winnerId,
			winner: game.winnerId ? [host, guest].find(u => u?.id === game.winnerId)! : null,
			surrenderedUserId: game.surrenderedUserId,
			source: game.source,
			targetScore: game.targetScore,
			roomCode: game.roomCode,
			state: game.state,
			logs: game.logs,
		});
	}

	@bindThis
	public async packDetailMany(games: MiUnoGame[]) {
		const hosts = games.map(({ host, hostId }) => host ?? hostId);
		const guests = games.map(({ guest, guestId }) => guest ?? guestId).filter((x): x is NonNullable<typeof x> => x != null);
		const userMap = await this.userEntityService.packMany([...hosts, ...guests])
			.then(users => new Map(users.map(u => [u.id, u])));
		return Promise.all(games.map(game => this.packDetail(game, {
			packedHost: userMap.get(game.hostId),
			packedGuest: game.guestId ? userMap.get(game.guestId) : undefined,
		})));
	}

	@bindThis
	public async packLite(
		src: MiUnoGame['id'] | MiUnoGame,
		hint?: {
			packedHost?: Packed<'UserLite'>,
			packedGuest?: Packed<'UserLite'>,
		},
	): Promise<Packed<'UnoGameLite'>> {
		const game = typeof src === 'object' ? src : await this.unoGamesRepository.findOneByOrFail({ id: src });
		const host = hint?.packedHost ?? await this.userEntityService.pack(game.host ?? game.hostId);
		const guest = game.guestId && (hint?.packedGuest ?? await this.userEntityService.pack(game.guest ?? game.guestId));
		return await awaitAll({
			id: game.id,
			createdAt: this.idService.parse(game.id).date.toISOString(),
			startedAt: game.startedAt && game.startedAt.toISOString(),
			endedAt: game.endedAt && game.endedAt.toISOString(),
			isStarted: game.isStarted,
			isEnded: game.isEnded,
			hostId: game.hostId,
			guestId: game.guestId,
			host,
			guest,
			winnerId: game.winnerId,
			winner: game.winnerId ? [host, guest].find(u => u?.id === game.winnerId)! : null,
			surrenderedUserId: game.surrenderedUserId,
			source: game.source,
			targetScore: game.targetScore,
			roomCode: game.roomCode,
		});
	}

	@bindThis
	public async packLiteMany(games: MiUnoGame[]) {
		const hosts = games.map(({ host, hostId }) => host ?? hostId);
		const guests = games.map(({ guest, guestId }) => guest ?? guestId).filter((x): x is NonNullable<typeof x> => x != null);
		const userMap = await this.userEntityService.packMany([...hosts, ...guests])
			.then(users => new Map(users.map(u => [u.id, u])));
		return Promise.all(games.map(game => this.packLite(game, {
			packedHost: userMap.get(game.hostId),
			packedGuest: game.guestId ? userMap.get(game.guestId) : undefined,
		})));
	}
}
