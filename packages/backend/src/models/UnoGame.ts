/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { PrimaryColumn, Entity, Index, JoinColumn, Column, ManyToOne } from 'typeorm';
import { id } from './util/id.js';
import { MiUser } from './User.js';

/**
 * UNO 联机对局。
 * 游戏状态由房主（host）客户端权威维护，服务端仅保存对局元数据与最近一次广播的状态快照。
 */
@Entity('uno_game')
export class MiUnoGame {
	@PrimaryColumn(id())
	public id: string;

	@Column('timestamp with time zone', {
		nullable: true,
		comment: 'The started date of the UnoGame.',
	})
	public startedAt: Date | null;

	@Column('timestamp with time zone', {
		nullable: true,
		comment: 'The ended date of the UnoGame.',
	})
	public endedAt: Date | null;

	@Column(id())
	public hostId: MiUser['id'];

	@ManyToOne(() => MiUser, {
		onDelete: 'CASCADE',
	})
	@JoinColumn()
	public host: MiUser | null;

	@Column({
		...id(),
		nullable: true,
	})
	public guestId: MiUser['id'] | null;

	@ManyToOne(() => MiUser, {
		onDelete: 'CASCADE',
	})
	@JoinColumn()
	public guest: MiUser | null;

	@Column('boolean', {
		default: false,
	})
	public hostReady: boolean;

	@Column('boolean', {
		default: false,
	})
	public guestReady: boolean;

	@Column('boolean', {
		default: false,
	})
	public isStarted: boolean;

	@Column('boolean', {
		default: false,
	})
	public isEnded: boolean;

	@Column({
		...id(),
		nullable: true,
	})
	public winnerId: MiUser['id'] | null;

	@Column({
		...id(),
		nullable: true,
	})
	public surrenderedUserId: MiUser['id'] | null;

	/** 房间来源：match（自由/邀请匹配）| room（自建房间） */
	@Column('varchar', {
		length: 16,
		default: 'match',
	})
	public source: string;

	/** 目标分数 */
	@Column('integer', {
		default: 500,
	})
	public targetScore: number;

	/** 房主最近广播的游戏状态快照（JSON） */
	@Column('jsonb', {
		nullable: true, default: null,
	})
	public state: any | null;

	/** 操作日志（由房主广播） */
	@Column('jsonb', {
		default: [],
	})
	public logs: any[];

	@Index({ unique: true })
	@Column('varchar', {
		length: 32, nullable: true,
	})
	public roomCode: string | null;
}
