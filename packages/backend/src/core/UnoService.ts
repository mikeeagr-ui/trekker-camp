/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable } from '@nestjs/common';
import * as Redis from 'ioredis';
import { IsNull, LessThan, MoreThan } from 'typeorm';
import type {
	MiUnoGame,
	UnoGamesRepository,
} from '@/models/_.js';
import type { MiUser } from '@/models/User.js';
import { DI } from '@/di-symbols.js';
import { bindThis } from '@/decorators.js';
import { UserEntityService } from '@/core/entities/UserEntityService.js';
import { GlobalEventService } from '@/core/GlobalEventService.js';
import { IdService } from '@/core/IdService.js';
import { UnoGameEntityService } from './entities/UnoGameEntityService.js';

const INVITATION_TIMEOUT_MS = 1000 * 20;
const MATCH_KEY = 'uno:matchAny';
const SPECIFIC_PREFIX = 'uno:matchSpecific:';

@Injectable()
export class UnoService {
	constructor(
		@Inject(DI.redis)
		private redisClient: Redis.Redis,

		@Inject(DI.unoGamesRepository)
		private unoGamesRepository: UnoGamesRepository,

		private userEntityService: UserEntityService,
		private globalEventService: GlobalEventService,
		private unoGameEntityService: UnoGameEntityService,
		private idService: IdService,
	) {
	}

	@bindThis
	public async get(gameId: MiUnoGame['id']): Promise<MiUnoGame | null> {
		return await this.unoGamesRepository.findOne({
			where: { id: gameId },
			relations: { host: true, guest: true },
		});
	}

	@bindThis
	private async cacheGame(game: MiUnoGame) {
		await this.redisClient.setex(`uno:game:cache:${game.id}`, 60 * 60, JSON.stringify(game));
	}

	/** 生成 6 位房间码（不含易混淆字符） */
	@bindThis
	private genRoomCode(): string {
		const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
		let code = '';
		for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
		return code;
	}

	/** 自由匹配或邀请匹配 */
	@bindThis
	public async match(me: MiUser, target: MiUser | null, multiple = false, targetScore = 500): Promise<MiUnoGame | null> {
		if (target != null && target.id === me.id) {
			throw new Error('You cannot match yourself.');
		}

		if (!multiple) {
			const recent = { id: MoreThan(this.idService.gen(Date.now() - 1000 * 60 * 3)), isStarted: false, isEnded: false };
			const conditions = target
				? [
					{ ...recent, hostId: me.id, guestId: target.id },
					{ ...recent, hostId: target.id, guestId: me.id },
				]
				: [
					{ ...recent, hostId: me.id },
					{ ...recent, guestId: me.id },
				];
			const games = await this.unoGamesRepository.find({
				where: conditions,
				relations: { host: true, guest: true },
				order: { id: 'DESC' },
			});
			if (games.length > 0) return games[0];
		}

		// 对方是否已邀请我
		const key = target ? `${SPECIFIC_PREFIX}${me.id}` : `${SPECIFIC_PREFIX}${me.id}`;
		const invitations = await this.redisClient.zrange(key, Date.now() - INVITATION_TIMEOUT_MS, '+inf', 'BYSCORE');
		if (target != null) {
			if (invitations.includes(target.id)) {
				await this.redisClient.zrem(key, target.id);
				return await this.matched(target.id, me.id, 'match', targetScore);
			}
			const pipeline = this.redisClient.pipeline();
			pipeline.zadd(`${SPECIFIC_PREFIX}${target.id}`, Date.now(), me.id);
			pipeline.expire(`${SPECIFIC_PREFIX}${target.id}`, 120, 'NX');
			await pipeline.exec();
			this.globalEventService.publishUnoStream(target.id, 'invited', {
				user: await this.userEntityService.pack(me, target),
			});
			return null;
		}

		if (invitations.length > 0) {
			const invitorId = invitations[Math.floor(Math.random() * invitations.length)];
			await this.redisClient.zrem(key, invitorId);
			return await this.matched(invitorId, me.id, 'match', targetScore);
		}

		const matchings = await this.redisClient.zrange(MATCH_KEY, 0, 2, 'REV');
		const items = matchings.filter(x => !x.startsWith(me.id));
		if (items.length > 0) {
			const matchedUserId = items[0].split(':')[0];
			await this.redisClient.zrem(MATCH_KEY, me.id, matchedUserId);
			return await this.matched(matchedUserId, me.id, 'match', targetScore);
		}

		const pipeline = this.redisClient.pipeline();
		pipeline.zadd(MATCH_KEY, Date.now(), me.id);
		pipeline.expire(MATCH_KEY, 15, 'NX');
		await pipeline.exec();
		return null;
	}

	@bindThis
	public async cancelMatch(me: MiUser, targetUserId: string | null): Promise<void> {
		if (targetUserId != null) {
			await this.redisClient.zrem(`${SPECIFIC_PREFIX}${targetUserId}`, me.id);
		} else {
			await this.redisClient.zrem(MATCH_KEY, me.id);
		}
	}

	@bindThis
	public async getInvitations(me: MiUser) {
		const ids = await this.redisClient.zrange(
			`${SPECIFIC_PREFIX}${me.id}`,
			Date.now() - INVITATION_TIMEOUT_MS,
			'+inf',
			'BYSCORE');
		if (ids.length === 0) return [];
		return await this.userEntityService.packMany(ids);
	}

	/** 自建房间：房主创建后分享 roomCode，对手用 roomCode 加入 */
	@bindThis
	public async createRoom(me: MiUser, targetScore: number): Promise<MiUnoGame> {
		let roomCode = this.genRoomCode();
		for (let i = 0; i < 10; i++) {
			const exists = await this.unoGamesRepository.findOneBy({ roomCode, isStarted: false, isEnded: false });
			if (exists == null) break;
			roomCode = this.genRoomCode();
		}
		const game = await this.unoGamesRepository.insertOne({
			id: this.idService.gen(),
			hostId: me.id,
			guestId: null,
			hostReady: false,
			guestReady: false,
			isStarted: false,
			isEnded: false,
			logs: [],
			source: 'room',
			targetScore,
			roomCode,
		}, { relations: { host: true, guest: true } });
		await this.cacheGame(game);
		return game;
	}

	@bindThis
	public async joinRoom(me: MiUser, roomCode: string): Promise<MiUnoGame> {
		const game = await this.unoGamesRepository.findOne({
			where: { roomCode, isStarted: false, isEnded: false },
			relations: { host: true, guest: true },
		});
		if (game == null) throw new Error('ROOM_NOT_FOUND');
		if (game.hostId === me.id) return game;
		if (game.guestId != null && game.guestId !== me.id) throw new Error('ROOM_FULL');

		const updated = await this.unoGamesRepository.updateOne({ id: game.id }, {
			guestId: me.id,
			guestReady: false,
		}, { relations: { host: true, guest: true } });
		await this.cacheGame(updated);

		const packed = await this.unoGameEntityService.packDetail(updated);
		this.globalEventService.publishUnoStream(game.hostId, 'matched', { game: packed });
		return updated;
	}

	@bindThis
	public async gameReady(gameId: MiUnoGame['id'], user: MiUser, ready: boolean): Promise<void> {
		const game = await this.get(gameId);
		if (game == null || game.isStarted || game.isEnded) return;
		if (game.hostId !== user.id && game.guestId !== user.id) return;

		const patch = game.hostId === user.id ? { hostReady: ready } : { guestReady: ready };
		await this.unoGamesRepository.updateOne({ id: game.id }, patch, { relations: { host: true, guest: true } });
		const fresh = await this.get(gameId);
		if (fresh == null) return;

		this.globalEventService.publishUnoGameStream(gameId, 'changeReadyStates', {
			host: fresh.hostReady,
			guest: fresh.guestReady,
		});

		if (fresh.hostReady && fresh.guestReady && fresh.guestId != null) {
			setTimeout(async () => {
				const current = await this.get(gameId);
				if (current == null || current.isStarted || current.isEnded) return;
				if (!current.hostReady || !current.guestReady) return;
				const started = await this.unoGamesRepository.updateOne({ id: gameId }, {
					isStarted: true,
					startedAt: new Date(),
				}, { relations: { host: true, guest: true } });
				const packed = await this.unoGameEntityService.packDetail(started);
				this.globalEventService.publishUnoGameStream(gameId, 'started', { game: packed });
			}, 2000);
		}
	}

	/** 房主广播权威状态与操作 */
	@bindThis
	public async broadcast(gameId: MiUnoGame['id'], user: MiUser, state: any, log?: any): Promise<void> {
		const game = await this.get(gameId);
		if (game == null || game.hostId !== user.id || game.isEnded) return;

		const patch: Partial<MiUnoGame> = { state };
		if (log != null) patch.logs = [...game.logs, log].slice(-500);
		await this.unoGamesRepository.updateOne({ id: gameId }, patch, { relations: { host: true, guest: true } });
		await this.cacheGame(await this.get(gameId));

		this.globalEventService.publishUnoGameStream(gameId, 'state', { state, log });
	}

	/** 访客发送操作请求给房主 */
	@bindThis
	public async requestAction(gameId: MiUnoGame['id'], user: MiUser, action: any): Promise<void> {
		const game = await this.get(gameId);
		if (game == null || game.guestId !== user.id || game.isEnded) return;
		this.globalEventService.publishUnoGameStream(gameId, 'actionRequest', { userId: user.id, action });
	}

	@bindThis
	public async endGame(gameId: MiUnoGame['id'], user: MiUser, winnerId: string | null, surrendered: boolean): Promise<void> {
		const game = await this.get(gameId);
		if (game == null || game.hostId !== user.id || game.isEnded) return;
		const ended = await this.unoGamesRepository.updateOne({ id: gameId }, {
			isEnded: true,
			endedAt: new Date(),
			winnerId,
			surrenderedUserId: surrendered ? user.id : null,
		}, { relations: { host: true, guest: true } });
		const packed = await this.unoGameEntityService.packDetail(ended);
		this.globalEventService.publishUnoGameStream(gameId, 'ended', { game: packed });
	}

	@bindThis
	public async cancelGame(gameId: MiUnoGame['id'], user: MiUser): Promise<void> {
		const game = await this.get(gameId);
		if (game == null || game.isStarted || game.isEnded) return;
		if (game.hostId !== user.id && game.guestId !== user.id) return;
		await this.unoGamesRepository.delete({ id: gameId });
		this.globalEventService.publishUnoGameStream(gameId, 'canceled', { userId: user.id });
	}

	@bindThis
	public async cleanOutdatedGames(): Promise<void> {
		await this.unoGamesRepository.delete({
			id: LessThan(this.idService.gen(Date.now() - 1000 * 60 * 10)),
			isStarted: false,
		});
		await this.unoGamesRepository.delete({
			id: LessThan(this.idService.gen(Date.now() - 1000 * 60 * 60 * 6)),
			isEnded: false,
		});
	}

	@bindThis
	private async matched(parentId: string, childId: string, source: string, targetScore: number): Promise<MiUnoGame> {
		const game = await this.unoGamesRepository.insertOne({
			id: this.idService.gen(),
			hostId: parentId,
			guestId: childId,
			hostReady: false,
			guestReady: false,
			isStarted: false,
			isEnded: false,
			logs: [],
			source,
			targetScore,
			roomCode: null,
		}, { relations: { host: true, guest: true } });
		await this.cacheGame(game);

		const packed = await this.unoGameEntityService.packDetail(game);
		this.globalEventService.publishUnoStream(parentId, 'matched', { game: packed });
		return game;
	}
}
