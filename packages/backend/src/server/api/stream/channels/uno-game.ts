/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { bindThis } from '@/decorators.js';
import { isJsonObject } from '@/misc/json-value.js';
import type { JsonObject, JsonValue } from '@/misc/json-value.js';
import { UnoService } from '@/core/UnoService.js';
import Channel, { type ChannelRequest } from '../channel.js';

@Injectable({ scope: Scope.TRANSIENT })
export class UnoGameChannel extends Channel {
	public readonly chName = 'unoGame';
	public static shouldShare = false;
	public static requireCredential = false as const;
	private gameId: string | null = null;

	constructor(
		@Inject(REQUEST)
		request: ChannelRequest,

		private unoService: UnoService,
	) {
		super(request);
	}

	@bindThis
	public async init(params: JsonObject) {
		if (typeof params.gameId !== 'string') return;
		this.gameId = params.gameId;
		this.subscriber.on(`unoGameStream:${this.gameId}`, this.send);
	}

	@bindThis
	public onMessage(type: string, body: JsonValue) {
		if (this.gameId == null || this.user == null) return;
		switch (type) {
			case 'ready':
				if (typeof body === 'boolean') this.unoService.gameReady(this.gameId, this.user, body);
				break;
			case 'state':
				if (isJsonObject(body)) {
					this.unoService.broadcast(this.gameId, this.user, body.state, body.log);
				}
				break;
			case 'action':
				if (isJsonObject(body)) {
					this.unoService.requestAction(this.gameId, this.user, body.action);
				}
				break;
			case 'end':
				if (isJsonObject(body)) {
					this.unoService.endGame(this.gameId, this.user, typeof body.winnerId === 'string' ? body.winnerId : null, body.surrendered === true);
				}
				break;
			case 'cancel':
				this.unoService.cancelGame(this.gameId, this.user);
				break;
		}
	}

	@bindThis
	public dispose() {
		if (this.gameId != null) {
			this.subscriber.off(`unoGameStream:${this.gameId}`, this.send);
		}
	}
}
