/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export type CardColor = 'red' | 'yellow' | 'green' | 'blue' | 'wild';
export type CardValue = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';
export type Card = { id: string; color: CardColor; value: CardValue };
export type Player = { name: string; avatar: string; hand: Card[]; isHuman: boolean };

export const COLOR_KEYS: CardColor[] = ['red', 'yellow', 'green', 'blue'];

// UNO 牌面内容色，属于游戏素材色而非主题 UI 色
export const CARD_COLORS: Record<CardColor, string> = {
	red: '#e8455a',
	yellow: '#ffc93d',
	green: '#3fc98a',
	blue: '#4b9df5',
	wild: '#22263a',
};

export const CARD_FACE = '#f6f7f4';
export const CARD_INK = '#171a2a';

export const GLYPHS: Partial<Record<CardValue, string>> = {
	skip: '⊘',
	reverse: '⇄',
	draw2: '+2',
	wild4: '+4',
};
