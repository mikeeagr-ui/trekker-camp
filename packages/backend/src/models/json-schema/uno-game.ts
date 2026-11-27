/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export const baseUnoProperties = {
	id: {
		type: 'string',
		optional: false, nullable: false,
		format: 'id',
	},
	createdAt: {
		type: 'string',
		optional: false, nullable: false,
		format: 'date-time',
	},
	startedAt: {
		type: 'string',
		optional: false, nullable: true,
		format: 'date-time',
	},
	endedAt: {
		type: 'string',
		optional: false, nullable: true,
		format: 'date-time',
	},
	isStarted: {
		type: 'boolean',
		optional: false, nullable: false,
	},
	isEnded: {
		type: 'boolean',
		optional: false, nullable: false,
	},
	hostId: {
		type: 'string',
		optional: false, nullable: false,
		format: 'id',
	},
	guestId: {
		type: 'string',
		optional: false, nullable: true,
		format: 'id',
	},
	host: {
		type: 'object',
		optional: false, nullable: false,
		ref: 'UserLite',
	},
	guest: {
		type: 'object',
		optional: false, nullable: true,
		ref: 'UserLite',
	},
	hostReady: {
		type: 'boolean',
		optional: false, nullable: false,
	},
	guestReady: {
		type: 'boolean',
		optional: false, nullable: false,
	},
	winnerId: {
		type: 'string',
		optional: false, nullable: true,
		format: 'id',
	},
	winner: {
		type: 'object',
		optional: false, nullable: true,
		ref: 'UserLite',
	},
	surrenderedUserId: {
		type: 'string',
		optional: false, nullable: true,
		format: 'id',
	},
	source: {
		type: 'string',
		optional: false, nullable: false,
	},
	targetScore: {
		type: 'number',
		optional: false, nullable: false,
	},
	roomCode: {
		type: 'string',
		optional: false, nullable: true,
	},
} as const;

export const packedUnoGameLiteSchema = {
	type: 'object',
	properties: baseUnoProperties,
} as const;

export const packedUnoGameDetailedSchema = {
	type: 'object',
	properties: {
		...baseUnoProperties,
		state: {
			type: 'object',
			optional: false, nullable: true,
		},
		logs: {
			type: 'array',
			optional: false, nullable: false,
			items: {
				type: 'object',
				optional: false, nullable: false,
			},
		},
	},
} as const;
