<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader>
	<div class="_spacer" style="--MI_SPACER-w: 900px;">
		<!-- 开始界面 -->
		<div v-if="phase === 'menu'" :class="$style.menu">
			<div class="_panel" :class="$style.logoPanel">
				<div :class="$style.logoWrap" aria-hidden="true">
					<span :class="$style.logoDotA" :style="{ background: CARD_COLORS.red }"></span>
					<span :class="$style.logoDotB" :style="{ background: CARD_COLORS.yellow }"></span>
					<span :class="$style.logoDotC" :style="{ background: CARD_COLORS.green }"></span>
					<span :class="$style.logoDotD" :style="{ background: CARD_COLORS.blue }"></span>
					<span :class="$style.logoText">UNO</span>
					<span :class="$style.logoTag">CAMP EDITION</span>
				</div>
			</div>

			<div class="_panel _gaps" :class="$style.settings">
				<div :class="$style.settingRow">
					<span :class="$style.settingLabel">{{ i18n.ts._uno.players }}</span>
					<div :class="$style.segments">
						<button v-for="n in [2, 3, 4]" :key="n" class="_button" type="button"
							:class="[$style.segment, playerCount === n && $style.segmentOn]"
							@click="playerCount = n">{{ i18n.tsx._uno.people({ n }) }}</button>
					</div>
				</div>
				<div :class="$style.settingRow">
					<span :class="$style.settingLabel">{{ i18n.ts._uno.targetScore }}</span>
					<div :class="$style.segments">
						<button v-for="n in [300, 500, 1000]" :key="n" class="_button" type="button"
							:class="[$style.segment, target === n && $style.segmentOn]"
							@click="target = n">{{ i18n.tsx._uno.points({ n }) }}</button>
					</div>
				</div>
				<div class="_buttonsCenter">
					<MkButton primary gradate rounded :class="$style.startButton" @click="startMatch">
						{{ i18n.ts._uno.start }}
					</MkButton>
					<MkButton rounded @click="showRules">{{ i18n.ts._uno.rules }}</MkButton>
				</div>
				<div :class="$style.soundRow">
					<i class="ti ti-music"></i> {{ i18n.ts.soundWillBePlayed }}
					<MkSwitch v-model="sound">{{ i18n.ts._uno.soundOn }}</MkSwitch>
				</div>
			</div>

			<div class="_panel" :class="$style.howTo">
				<b>{{ i18n.ts._uno.howToPlay }}</b>
				<ol :class="$style.howToList">
					<li>{{ i18n.ts._uno.rule1 }}</li>
					<li>{{ i18n.ts._uno.rule2 }}</li>
					<li>{{ i18n.ts._uno.rule3 }}</li>
					<li>{{ i18n.ts._uno.rule4 }}</li>
					<li>{{ i18n.ts._uno.rule5 }}</li>
				</ol>
			</div>
		</div>

		<!-- 对局界面 -->
		<div v-else :class="$style.game">
			<div :class="$style.main">
				<div :class="$style.hud">
					<span :class="$style.roundLabel">{{ i18n.tsx._uno.round({ n: round }) }}</span>
					<span :class="$style.turnBanner">{{ turnText }}</span>
					<span :class="$style.colorBadge" :style="{ color: currentColor ? colorHex(currentColor) : undefined }">
						{{ currentColor ? i18n.tsx._uno.currentColor({ color: colorName(currentColor) }) : i18n.ts._uno.waiting }}
					</span>
					<span v-if="pendingDraw > 0" :class="$style.pendingBadge">
						{{ i18n.tsx._uno.pendingDraw({ n: pendingDraw }) }}
					</span>
					<button class="_button" :class="$style.menuButton" type="button" @click="backToMenu">
						<i class="ti ti-home"></i>
					</button>
				</div>

				<div :class="$style.table">
					<div :class="$style.opponents">
						<div v-for="(p, i) in opponents" :key="i"
							:class="[$style.opponent, $style['pos' + i], turn === i + 1 && phase === 'playing' && $style.opponentActive]">
							<span :class="$style.avatar">{{ p.avatar }}</span>
							<span :class="$style.opponentName">{{ p.name }}</span>
							<span :class="$style.cardCount">{{ i18n.tsx._uno.cardsLeft({ n: p.hand.length }) }}</span>
							<span :class="$style.miniHand">
								<i v-for="k in Math.min(p.hand.length, 7)" :key="k" :class="$style.miniCard"></i>
							</span>
						</div>
					</div>

					<div :class="$style.piles">
						<button class="_button" type="button" :class="$style.drawPile"
							:aria-label="i18n.ts._uno.draw" :disabled="!myTurn"
							@click="humanDraw">
							<span :class="$style.cardBack"><i>UNO</i></span>
							<span :class="$style.cardBack"><i>UNO</i></span>
							<span :class="[$style.cardBack, $style.cardBackTop]"><i>UNO</i></span>
							<span :class="$style.pileCount">{{ drawPile.length }}</span>
						</button>
						<div :class="$style.discardPile">
							<CardView v-if="topCard" :card="topCard" :class="$style.tableCard" />
						</div>
					</div>
				</div>

				<div :class="$style.hintSlot">
					<Transition
						:enterActiveClass="$style.hintEnterActive"
						:enterFromClass="$style.hintEnterFrom"
						:enterToClass="$style.hintEnterTo"
						:leaveActiveClass="$style.hintLeaveActive"
						:leaveFromClass="$style.hintLeaveFrom"
						:leaveToClass="$style.hintLeaveTo"
					>
						<span v-if="hintText" :key="hintText" :class="$style.hintBar">{{ hintText }}</span>
					</Transition>
				</div>

				<div :class="$style.playerBar">
					<div :class="$style.selfInfo">
						<span :class="$style.avatarSelf">魔</span>
						<span>{{ i18n.ts._uno.you }}<br><small>{{ i18n.tsx._uno.cardsLeft({ n: me.hand.length }) }}</small></span>
					</div>
					<div :class="$style.hand">
						<button v-for="card in me.hand" :key="card.id" class="_button" type="button"
							:class="[$style.handCard, myTurn && isPlayable(card) && $style.playable]"
							:disabled="!myTurn || !isPlayable(card)"
							@click="humanPlay(card)">
							<CardView :card="card" />
						</button>
					</div>
					<div :class="$style.controls">
						<MkButton rounded :disabled="!myTurn" @click="hint">{{ i18n.ts._uno.hint }}</MkButton>
						<MkButton primary rounded :class="$style.unoButton" @click="callUno">{{ i18n.ts._uno.uno }}</MkButton>
						<MkButton rounded :disabled="!myTurn || !drewThisTurn" @click="humanPass">{{ i18n.ts._uno.pass }}</MkButton>
					</div>
				</div>
			</div>

			<aside :class="$style.side">
				<div :class="$style.sideCard">
					<button class="_button" :class="$style.sideHead" type="button" :aria-expanded="scoreOpen" @click="scoreOpen = !scoreOpen">
						<span>{{ i18n.ts._uno.scoreboard }}</span>
						<i class="ti" :class="scoreOpen ? 'ti-chevron-up' : 'ti-chevron-down'"></i>
					</button>
					<div v-show="scoreOpen" :class="$style.scoreBody">
						<div v-for="(p, i) in players" :key="i" :class="$style.scoreRow">
							<i :class="$style.colorDot" :style="{ background: i === 0 ? colorHex('wild') : colorHex(COLOR_KEYS[i - 1]) }"></i>
							<span>{{ i === 0 ? i18n.ts._uno.you : p.name }}</span>
							<b>{{ scores[i] }}</b>
						</div>
					</div>
				</div>
				<div :class="$style.sideCard">
					<button class="_button" :class="$style.sideHead" type="button" :aria-expanded="logOpen" @click="logOpen = !logOpen">
						<span>{{ i18n.ts._uno.gameLog }}</span>
						<i class="ti" :class="logOpen ? 'ti-chevron-up' : 'ti-chevron-down'"></i>
					</button>
					<ul v-show="logOpen" :class="$style.logList">
						<li v-for="(l, i) in log" :key="i" :class="l.kind && $style['log' + l.kind]">{{ l.text }}</li>
					</ul>
				</div>
			</aside>
		</div>
	</div>

	<!-- 弹窗 -->
	<div v-if="modal" :class="$style.overlay" role="dialog" aria-modal="true">
		<div class="_panel" :class="$style.modal">
			<template v-if="modal === 'rules'">
				<h2>{{ i18n.ts._uno.rules }}</h2>
				<ol :class="$style.ruleList">
					<li>{{ i18n.ts._uno.rule1 }}</li>
					<li>{{ i18n.ts._uno.rule2 }}</li>
					<li>{{ i18n.ts._uno.rule3 }}</li>
					<li>{{ i18n.ts._uno.rule4 }}</li>
					<li>{{ i18n.ts._uno.rule5 }}</li>
					<li>{{ i18n.ts._uno.rule6 }}</li>
					<li>{{ i18n.ts._uno.rule7 }}</li>
				</ol>
				<div class="_buttonsCenter">
					<MkButton primary gradate rounded @click="closeModal">{{ i18n.ts._uno.back }}</MkButton>
				</div>
			</template>

			<template v-else-if="modal === 'color'">
				<h2>{{ i18n.ts._uno.pickColor }}</h2>
				<p :class="$style.modalSub">{{ i18n.ts._uno.pickColorDesc }}</p>
				<div :class="$style.colorPicker">
					<button v-for="c in COLOR_KEYS" :key="c" class="_button" type="button"
						:class="$style.colorOption" :style="{ background: colorHex(c) }"
						:aria-label="colorName(c)" @click="chooseColor(c)">
						<i :class="$style.colorInner"></i>
					</button>
				</div>
			</template>

			<template v-else-if="modal === 'challenge'">
				<h2>{{ i18n.ts._uno.challenge }}</h2>
				<p :class="$style.modalSub">{{ i18n.tsx._uno.challengeDesc({ name: challengeAttackerName }) }}</p>
				<div class="_buttonsCenter">
					<MkButton primary gradate rounded @click="resolveChallenge(true)">{{ i18n.ts._uno.challengeYes }}</MkButton>
					<MkButton rounded @click="resolveChallenge(false)">{{ i18n.ts._uno.challengeNo }}</MkButton>
				</div>
			</template>

			<template v-else-if="modal === 'result'">
				<h2>{{ isChampion ? i18n.ts._uno.champion : i18n.ts._uno.roundOver }}</h2>
				<p :class="$style.modalSub">{{ i18n.tsx._uno.winRound({ name: winnerName, n: lastGain }) }}</p>
				<div :class="$style.resultGrid">
					<div v-for="(p, i) in players" :key="i" :class="$style.resultChip">
						<span>{{ i === 0 ? i18n.ts._uno.you : p.name }}</span>
						<b>{{ scores[i] }}</b>
					</div>
				</div>
				<div class="_buttonsCenter">
					<MkButton primary gradate rounded @click="nextRound">
						{{ isChampion ? i18n.ts._uno.playAgain : i18n.ts._uno.nextRound }}
					</MkButton>
					<MkButton rounded @click="backToMenu">{{ i18n.ts._uno.backMenu }}</MkButton>
				</div>
			</template>
		</div>
	</div>

	<div :class="$style.fxLayer" aria-hidden="true">
		<span v-if="unoFx" :class="$style.unoFx">UNO!</span>
		<span v-for="c in confetti" :key="c.id" :class="$style.confetti"
			:style="{ left: c.left + '%', background: c.color, animationDuration: c.duration + 's' }"></span>
	</div>
</PageWithHeader>
</template>

<script setup lang="ts">
import { computed, onUnmounted, reactive, ref } from 'vue';
import MkButton from '@/components/MkButton.vue';
import MkSwitch from '@/components/MkSwitch.vue';
import { i18n } from '@/i18n.js';
import { definePage } from '@/page.js';
import CardView from './uno.card.vue';
import { CARD_COLORS, COLOR_KEYS, GLYPHS } from './uno.const.js';
import type { Card, CardColor, CardValue, Player } from './uno.const.js';

const AI_NAMES = ['尘沙', '鸢尾', '琥珀'];
const AI_AVATARS = ['尘', '鸢', '琥'];

const phase = ref<'menu' | 'playing' | 'colorPick' | 'result'>('menu');
const modal = ref<'rules' | 'color' | 'challenge' | 'result' | null>(null);
const playerCount = ref(4);
const target = ref(500);
const sound = ref(false);
const hintText = ref('');
const scoreOpen = ref(true);
const logOpen = ref(true);
const round = ref(1);
const scores = reactive<number[]>([]);
const players = reactive<Player[]>([]);
const drawPile = reactive<Card[]>([]);
const discardPile = reactive<Card[]>([]);
const turn = ref(0);
const direction = ref(1);
const currentColor = ref<CardColor | null>(null);
const pendingDraw = ref(0);
const skipNext = ref(false);
const drewThisTurn = ref(false);
const pendingUno = ref(-1);
const log = reactive<{ text: string; kind: string }[]>([]);
const unoFx = ref(false);
const confetti = reactive<{ id: number; left: number; color: string; duration: number }[]>([]);
const isChampion = ref(false);
const winnerName = ref('');
const lastGain = ref(0);
const challengeAttackerName = ref('');
const challengeAttackerIdx = ref(-1);
const colorBeforeChallenge = ref<CardColor | null>(null);
const uid = ref(0);

let unoTimer: ReturnType<typeof setTimeout> | null = null;
let cleanups: (ReturnType<typeof setTimeout>)[] = [];

const me = computed(() => players[0] ?? { name: '', avatar: '', hand: [], isHuman: true });
const opponents = computed(() => players.slice(1));
const topCard = computed(() => discardPile[discardPile.length - 1] ?? null);
const myTurn = computed(() => turn.value === 0 && phase.value === 'playing');
const turnText = computed(() => {
	if (myTurn.value) return i18n.ts._uno.yourTurn;
	const p = players[turn.value];
	return p ? i18n.tsx._uno.opponentTurn({ name: p.name }) : '';
});

function colorHex(c: CardColor): string { return CARD_COLORS[c]; }
const unoText = i18n.ts._uno as unknown as Record<string, string>;
function colorName(c: CardColor): string {
	return unoText['color_' + c] ?? c;
}
function describeCard(card: Card): string {
	if (card.color === 'wild') {
		return card.value === 'wild4' ? i18n.ts._uno.wild4 : i18n.ts._uno.wild;
	}
	const glyph = GLYPHS[card.value] ?? card.value;
	return `${colorName(card.color)} ${glyph}`;
}
function later(fn: () => void, ms: number) {
	const t = setTimeout(fn, ms);
	cleanups.push(t);
	return t;
}
function addLog(text: string, kind = ''): void {
	log.unshift({ text, kind });
	if (log.length > 30) log.pop();
}
function makeCard(color: CardColor, value: CardValue): Card {
	return { id: 'c' + (++uid.value), color, value };
}
function buildDeck(): Card[] {
	const deck: Card[] = [];
	for (const color of COLOR_KEYS) {
		deck.push(makeCard(color, '0'));
		for (let n = 1; n <= 9; n++) {
			deck.push(makeCard(color, String(n) as CardValue));
			deck.push(makeCard(color, String(n) as CardValue));
		}
		for (let i = 0; i < 2; i++) {
			deck.push(makeCard(color, 'skip'));
			deck.push(makeCard(color, 'reverse'));
			deck.push(makeCard(color, 'draw2'));
		}
	}
	for (let i = 0; i < 4; i++) {
		deck.push(makeCard('wild', 'wild'));
		deck.push(makeCard('wild', 'wild4'));
	}
	return deck;
}
function shuffle<T>(arr: T[]): T[] {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}
function pointOf(card: Card): number {
	if (/^[0-9]$/.test(card.value)) return Number(card.value);
	return card.value === 'wild' || card.value === 'wild4' ? 50 : 20;
}
function handPoints(hand: Card[]): number {
	return hand.reduce((sum, c) => sum + pointOf(c), 0);
}
function isPlayable(card: Card): boolean {
	const top = topCard.value;
	if (!top) return true;
	if (pendingDraw.value > 0) return card.value === 'draw2' || card.value === 'wild4';
	if (card.color === 'wild') return true;
	if (card.color === currentColor.value) return true;
	return card.value === top.value;
}
function playableCards(hand: Card[]): Card[] { return hand.filter(isPlayable); }
function nextIndex(from: number): number {
	return (from + direction.value + players.length) % players.length;
}
function advanceIndex(from: number, times = 1): number {
	return (from + direction.value * times + players.length * 2) % players.length;
}
function reshuffleIfNeeded(): void {
	if (drawPile.length > 0 || discardPile.length <= 1) return;
	const top = discardPile.pop()!;
	drawPile.splice(0, drawPile.length, ...shuffle(discardPile.splice(0)));
	discardPile.push(top);
	addLog(i18n.ts._uno.reshuffled);
}
function drawCards(player: Player, count: number): Card[] {
	const drawn: Card[] = [];
	for (let i = 0; i < count; i++) {
		reshuffleIfNeeded();
		const card = drawPile.pop();
		if (!card) break;
		player.hand.push(card);
		drawn.push(card);
	}
	return drawn;
}
function beep(freq: number, duration = 0.1): void {
	if (!sound.value) return;
	try {
		const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.frequency.value = freq;
		gain.gain.setValueAtTime(0.05, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
		osc.connect(gain).connect(ctx.destination);
		osc.start();
		osc.stop(ctx.currentTime + duration);
	} catch { /* ignore */ }
}
function showUnoFx(): void {
	unoFx.value = true;
	later(() => { unoFx.value = false; }, 1200);
}
function showConfetti(): void {
	const palette = ['#3cc6cb', '#e6c977', '#f08a9c', '#5fcf9c', '#4b9df5'];
	for (let i = 0; i < 60; i++) {
		const c = { id: i, left: Math.random() * 100, color: palette[i % palette.length], duration: 2 + Math.random() * 2 };
		confetti.push(c);
		later(() => {
			const idx = confetti.findIndex(x => x.id === c.id);
			if (idx >= 0) confetti.splice(idx, 1);
		}, 5000);
	}
}

function startMatch(): void {
	scores.splice(0, scores.length, ...new Array(playerCount.value).fill(0));
	round.value = 1;
	startRound();
}
function startRound(): void {
	hintText.value = '';
	closeModal();
	phase.value = 'playing';
	players.splice(0, players.length);
	players.push({ name: i18n.ts._uno.you, avatar: '旅', hand: [], isHuman: true });
	for (let i = 0; i < playerCount.value - 1; i++) {
		players.push({ name: AI_NAMES[i], avatar: AI_AVATARS[i], hand: [], isHuman: false });
	}
	drawPile.splice(0, drawPile.length, ...shuffle(buildDeck()));
	discardPile.splice(0, discardPile.length);
	direction.value = 1;
	pendingDraw.value = 0;
	skipNext.value = false;
	pendingUno.value = -1;
	drewThisTurn.value = false;
	log.splice(0, log.length);
	players.forEach(p => drawCards(p, 7));

	let starter = drawPile.pop()!;
	while (starter.color === 'wild') {
		drawPile.unshift(starter);
		shuffle(drawPile);
		starter = drawPile.pop()!;
	}
	discardPile.push(starter);
	currentColor.value = starter.color;
	turn.value = Math.floor(Math.random() * players.length);
	addLog(i18n.tsx._uno.roundStart({ name: players[turn.value].name, n: round.value }), 'hot');
	scheduleTurn();
}
function backToMenu(): void {
	phase.value = 'menu';
	modal.value = null;
}
function scheduleTurn(): void {
	if (phase.value !== 'playing') return;
	const p = players[turn.value];
	if (!p || p.isHuman) return;
	later(() => aiTurn(p), 700 + Math.floor(Math.random() * 500));
}
function aiTurn(player: Player): void {
	if (phase.value !== 'playing' || players[turn.value] !== player) return;
	if (pendingDraw.value > 0) {
		const pay = player.hand.filter(c => c.value === 'draw2' || c.value === 'wild4');
		if (pay.length) {
			const card = pay.find(c => c.value === 'wild4') ?? pay[0];
			doPlay(player, card, true);
			return;
		}
		const drawn = drawCards(player, pendingDraw.value);
		addLog(i18n.tsx._uno.drew({ name: player.name, n: drawn.length }), 'bad');
		pendingDraw.value = 0;
		advanceTo(advanceIndex(turn.value));
		return;
	}
	const playable = playableCards(player.hand);
	if (playable.length === 0) {
		const drawn = drawCards(player, 1);
		addLog(i18n.tsx._uno.drew({ name: player.name, n: drawn.length }));
		if (drawn.length > 0 && isPlayable(drawn[0])) {
			later(() => doPlay(player, drawn[0], true), 500);
		} else {
			advanceTo(advanceIndex(turn.value, skipNext.value ? 2 : 1));
			skipNext.value = false;
		}
		return;
	}
	const scored = playable.map(c => {
		let s = Math.random() * 10;
		if (c.value === 'wild4') s += 34;
		if (c.value === 'draw2') s += 26;
		if (c.value === 'skip') s += 18;
		if (c.value === 'reverse') s += 14;
		if (c.color === 'wild') s += 9;
		s += (8 - player.hand.filter(x => x.color === c.color).length) * 2;
		if (/^[0-9]$/.test(c.value)) s += Number(c.value);
		return s;
	});
	doPlay(player, playable[scored.indexOf(Math.max(...scored))], true);
}
function doPlay(player: Player, card: Card, fromAI: boolean): void {
	if (phase.value !== 'playing' || !isPlayable(card)) return;
	const idx = player.hand.findIndex(c => c.id === card.id);
	if (idx < 0) return;
	player.hand.splice(idx, 1);
	discardPile.push(card);
	drewThisTurn.value = false;
	beep(520);
	addLog(i18n.tsx._uno.played({ name: player.name, card: describeCard(card) }));

	const wasWild4 = card.value === 'wild4';
	const previousColor = currentColor.value;
	if (wasWild4) colorBeforeChallenge.value = previousColor;
	if (card.color === 'wild') {
		if (fromAI) {
			const counts: Partial<Record<CardColor, number>> = {};
			player.hand.forEach(c => { if (c.color !== 'wild') counts[c.color] = (counts[c.color] ?? 0) + 1; });
			const best = [...COLOR_KEYS].sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))[0];
			currentColor.value = best;
		} else {
			modal.value = 'color';
			return;
		}
	} else {
		currentColor.value = card.color;
	}

	if (wasWild4) {
		const defender = players[nextIndex(turn.value)];
		if (fromAI) {
			const hasMatch = defender.hand.some(c => c.color === previousColor && c.color !== 'wild');
			settleChallenge(player, defender, hasMatch && Math.random() < 0.7);
		} else {
			challengeAttackerName.value = player.name;
			challengeAttackerIdx.value = turn.value;
			modal.value = 'challenge';
			return;
		}
	}
	applyAction(card);
	afterPlay(player);
}
function chooseColor(c: CardColor): void {
	modal.value = null;
	currentColor.value = c;
	const card = topCard.value;
	if (card?.value === 'wild4') {
		challengeAttackerName.value = players[turn.value].name;
		challengeAttackerIdx.value = turn.value;
		modal.value = 'challenge';
		return;
	}
	if (card) applyAction(card);
	afterPlay(players[turn.value]);
}
function applyAction(card: Card): void {
	if (card.value === 'draw2' || card.value === 'wild4') {
		pendingDraw.value += card.value === 'draw2' ? 2 : 4;
		addLog(i18n.tsx._uno.stacked({ n: pendingDraw.value }), 'bad');
	} else if (card.value === 'skip') {
		skipNext.value = true;
	} else if (card.value === 'reverse') {
		direction.value *= -1;
		if (players.length === 2) skipNext.value = true;
	}
}
function resolveChallenge(accept: boolean): void {
	const attacker = players[challengeAttackerIdx.value] ?? players[0];
	const defender = players[nextIndex(turn.value)];
	modal.value = null;
	settleChallenge(attacker, defender, accept);
}
function settleChallenge(attacker: Player, defender: Player, accept: boolean): void {
	const attackerIdx = players.indexOf(attacker);
	const defenderIdx = players.indexOf(defender);
	pendingDraw.value = 0;
	let challengerWon = false;
	if (accept) {
		const hasMatch = attacker.hand.some(c => c.color === colorBeforeChallenge.value && c.color !== 'wild');
		if (hasMatch) {
			drawCards(attacker, 4);
			addLog(i18n.tsx._uno.challengeSuccess({ name: attacker.name }), 'hot');
			challengerWon = true;
		} else {
			drawCards(defender, 6);
			addLog(i18n.ts._uno.challengeFail, 'bad');
		}
	} else {
		drawCards(defender, 4);
		addLog(i18n.tsx._uno.drew({ name: defender.name, n: 4 }), 'bad');
	}
	if (attacker.hand.length === 0) {
		endRound(attacker);
		return;
	}
	if (challengerWon) {
		advanceTo(defenderIdx);
		return;
	}
	advanceTo(advanceIndex(attackerIdx, 2));
}
function afterPlay(player: Player): void {
	if (player.hand.length === 0) {
		endRound(player);
		return;
	}
	if (player.hand.length === 1) {
		pendingUno.value = players.indexOf(player);
		if (player.isHuman) {
			addLog(i18n.ts._uno.callUnoHint, 'hot');
			if (unoTimer) clearTimeout(unoTimer);
			unoTimer = setTimeout(() => {
				if (pendingUno.value === 0) {
					pendingUno.value = -1;
					drawCards(player, 2);
					addLog(i18n.ts._uno.forgotUno, 'bad');
				}
			}, 2500);
		} else {
			pendingUno.value = -1;
			showUnoFx();
			addLog(i18n.tsx._uno.calledUno({ name: player.name }), 'hot');
		}
	}
	let next = nextIndex(turn.value);
	if (skipNext.value) {
		next = advanceIndex(turn.value, 2);
		skipNext.value = false;
		addLog(i18n.tsx._uno.skipped({ name: players[nextIndex(turn.value)].name }));
	}
	advanceTo(next);
}
function advanceTo(index: number): void {
	turn.value = index;
	drewThisTurn.value = false;
	hintText.value = '';
	scheduleTurn();
}
function humanPlay(card: Card): void {
	if (!myTurn.value || !isPlayable(card)) return;
	doPlay(me.value, card, false);
}
function humanDraw(): void {
	if (!myTurn.value) return;
	if (pendingDraw.value > 0) {
		const drawn = drawCards(me.value, pendingDraw.value);
		addLog(i18n.tsx._uno.drew({ name: i18n.ts._uno.you, n: drawn.length }), 'bad');
		pendingDraw.value = 0;
		later(() => advanceTo(advanceIndex(0)), 700);
		return;
	}
	const drawn = drawCards(me.value, 1);
	drewThisTurn.value = true;
	addLog(i18n.tsx._uno.drew({ name: i18n.ts._uno.you, n: drawn.length }));
	if (drawn.length === 0 || !isPlayable(drawn[0])) {
		later(() => {
			addLog(i18n.ts._uno.noPlayable);
			advanceTo(advanceIndex(0));
		}, 700);
	}
}
function humanPass(): void {
	if (!myTurn.value || !drewThisTurn.value) return;
	addLog(i18n.ts._uno.passed);
	advanceTo(advanceIndex(0));
}
function callUno(): void {
	if (pendingUno.value !== 0) return;
	pendingUno.value = -1;
	showUnoFx();
	beep(880);
	addLog(i18n.ts._uno.calledUnoMe, 'hot');
}
function hint(): void {
	const playable = playableCards(me.value.hand);
	if (!myTurn.value || playable.length === 0) return;
	hintText.value = i18n.tsx._uno.hintCard({ card: describeCard(playable[0]) });
}
function endRound(winner: Player): void {
	phase.value = 'result';
	isChampion.value = false;
	const winnerIdx = players.indexOf(winner);
	const gain = players.reduce((sum, p, i) => i === winnerIdx ? sum : sum + handPoints(p.hand), 0);
	scores[winnerIdx] += gain;
	winnerName.value = winner.name;
	lastGain.value = gain;
	showConfetti();
	addLog(i18n.tsx._uno.winRound({ name: winner.name, n: gain }), 'hot');
	later(() => {
		isChampion.value = scores.some(s => s >= target.value);
		modal.value = 'result';
	}, 800);
}
function nextRound(): void {
	if (isChampion.value) {
		scores.splice(0, scores.length, ...new Array(playerCount.value).fill(0));
		round.value = 1;
	} else {
		round.value++;
	}
	startRound();
}
function showRules(): void { modal.value = 'rules'; }
function closeModal(): void { modal.value = null; }

onUnmounted(() => {
	cleanups.forEach(clearTimeout);
	if (unoTimer) clearTimeout(unoTimer);
});

definePage(() => ({
	title: i18n.ts._uno.title,
	icon: 'ti ti-device-gamepad',
}));
</script>

<style lang="scss" module>
.menu {
	margin: 0 auto;
	max-width: 680px;
}

.logoPanel {
	display: flex;
	justify-content: center;
	padding: 32px 16px;
}

.logoWrap {
	position: relative;
	width: 320px;
	height: 130px;
	display: grid;
	place-items: center;
}

.logoText {
	position: relative;
	z-index: 2;
	font-size: 68px;
	font-weight: 900;
	font-style: italic;
	letter-spacing: -6px;
	color: var(--MI_THEME-fgOnAccent);
	transform: rotate(-9deg);
	text-shadow: 3px 4px 0 var(--MI_THEME-accent);
}

.logoTag {
	position: absolute;
	z-index: 3;
	bottom: 12px;
	right: 34px;
	font-size: 11px;
	font-weight: 700;
	letter-spacing: 2px;
	color: var(--MI_THEME-accent);
}

.logoDotA, .logoDotB, .logoDotC, .logoDotD {
	position: absolute;
	width: 44px;
	height: 44px;
	border-radius: 50%;
	opacity: 0.85;
}
.logoDotA { left: 18px; top: 18px; }
.logoDotB { right: 18px; top: 18px; }
.logoDotC { left: 30px; bottom: 14px; }
.logoDotD { right: 30px; bottom: 14px; }

.settings {
	padding: 16px;
}

.settingRow {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	flex-wrap: wrap;
}

.settingLabel {
	font-size: 90%;
	opacity: 0.8;
}

.segments {
	display: flex;
	gap: 6px;
}

.segment {
	padding: 8px 14px;
	border-radius: 8px;
	background: var(--MI_THEME-buttonBg);
	font-size: 90%;

	&:hover { background: var(--MI_THEME-buttonHoverBg); }
}

.segmentOn {
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
	font-weight: 700;
}

.startButton {
	min-width: 160px;
}

.soundRow {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 85%;
	opacity: 0.8;
	flex-wrap: wrap;
}

.howTo {
	padding: 16px;
	font-size: 90%;
}

.howToList {
	margin: 8px 0 0;
	padding-left: 20px;
	line-height: 1.8;
}

.game {
	display: grid;
	grid-template-columns: minmax(0, 1fr) 208px;
	gap: 14px;
	align-items: start;
	align-content: center;
	min-height: calc(100svh - 150px);
}

.main {
	display: flex;
	flex-direction: column;
	gap: 10px;
	min-width: 0;
}

.side {
	display: flex;
	flex-direction: column;
	gap: 10px;
	min-width: 0;
}

.sideCard {
	border-radius: var(--MI-radius);
	overflow: hidden;
	background: var(--MI_THEME-panel);
}

.sideHead {
	display: flex;
	align-items: center;
	justify-content: space-between;
	width: 100%;
	padding: 9px 12px;
	font-size: 12px;
	font-weight: 700;
	line-height: 1.2;
	background: var(--MI_THEME-folderHeaderBg);

	i { opacity: 0.6; }
}

.hud {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
	font-size: 12px;
}

.roundLabel {
	opacity: 0.7;
}

.turnBanner {
	font-weight: 700;
	color: var(--MI_THEME-accent);
}

.colorBadge {
	padding: 3px 10px;
	border-radius: 999px;
	background: var(--MI_THEME-panel);
}

.pendingBadge {
	padding: 3px 10px;
	border-radius: 999px;
	background: var(--MI_THEME-error);
	color: var(--MI_THEME-fgOnAccent);
}

.menuButton {
	margin-left: auto;
	width: 32px;
	height: 32px;
	border-radius: 8px;
	background: var(--MI_THEME-buttonBg);
}

.table {
	position: relative;
	min-height: clamp(300px, 44svh, 460px);
	border-radius: var(--MI-radius);
	background: linear-gradient(145deg,
		color-mix(in srgb, var(--MI_THEME-accent) 18%, var(--MI_THEME-panel)),
		var(--MI_THEME-panel));
	overflow: hidden;
}

.opponents {
	position: absolute;
	inset: 0;
	pointer-events: none;
}

.opponent {
	position: absolute;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 2px;
	padding: 6px 8px;
	border-radius: 12px;
	background: var(--MI_THEME-panel);
	border: 1px solid var(--MI_THEME-divider);
	white-space: nowrap;
	font-size: 10px;
	line-height: 1.3;
	text-align: center;
	min-width: 68px;
}

.opponentActive {
	border-color: var(--MI_THEME-accent);
	box-shadow: 0 0 0 2px var(--MI_THEME-accentedBg);
}

.pos0 { left: 12px; top: 50%; transform: translateY(-50%); }
.pos1 { left: 50%; top: 12px; transform: translateX(-50%); }
.pos2 { right: 12px; top: 50%; transform: translateY(-50%); }

.avatar, .avatarSelf {
	display: grid;
	place-items: center;
	width: 28px;
	height: 28px;
	border-radius: 50%;
	background: var(--MI_THEME-accent);
	color: var(--MI_THEME-fgOnAccent);
	font-size: 12px;
	font-weight: 700;
	flex: 0 0 auto;
}

.opponentName { font-weight: 700; }
.cardCount { opacity: 0.7; }

.miniHand { display: flex; }

.miniCard {
	display: block;
	width: 11px;
	height: 17px;
	border-radius: 2px;
	margin-left: -5px;
	background: var(--MI_THEME-panelHighlight);
	border: 1px solid var(--MI_THEME-divider);
	transform: rotate(-8deg);

	&:first-child { margin-left: 0; }
}

.piles {
	position: absolute;
	left: 50%;
	top: 50%;
	transform: translate(-50%, -50%);
	display: flex;
	align-items: center;
	gap: 20px;
}

.drawPile {
	position: relative;
	width: 92px;
	height: 136px;

	&:disabled { cursor: default; opacity: 0.55; }
}

.cardBack {
	position: absolute;
	inset: 0;
	display: grid;
	place-items: center;
	border-radius: 8px;
	border: 2px solid var(--MI_THEME-fg);
	background: var(--MI_THEME-panelHighlight);

	&:nth-child(1) { transform: translate(-5px, -4px) rotate(-4deg); }
	&:nth-child(2) { transform: translate(-2px, -2px) rotate(-2deg); }

	i {
		font-style: normal;
		font-weight: 900;
		font-size: 19px;
		letter-spacing: -1px;
		color: var(--MI_THEME-accent);
		transform: rotate(-20deg);
	}
}

.cardBackTop { transform: none; }

.pileCount {
	position: absolute;
	right: -8px;
	bottom: -8px;
	min-width: 22px;
	height: 22px;
	display: grid;
	place-items: center;
	border-radius: 999px;
	background: var(--MI_THEME-accent);
	color: var(--MI_THEME-fgOnAccent);
	font-size: 10px;
	font-weight: 700;
}

.discardPile { width: 92px; height: 136px; }
.tableCard { zoom: 1.35; transform: rotate(3deg); }

.hintSlot {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 22px;
	overflow: hidden;
}

.hintBar {
	padding: 2px 12px;
	border-radius: 999px;
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
	font-size: 12px;
	font-weight: 700;
	line-height: 1.4;
	white-space: nowrap;
}

.hintEnterActive {
	transition: opacity 0.18s ease, transform 0.34s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.hintEnterFrom {
	opacity: 0;
	transform: translateY(10px) scale(0.8);
}

.hintEnterTo {
	opacity: 1;
	transform: translateY(0) scale(1);
}

.hintLeaveActive {
	transition: opacity 0.16s ease, transform 0.16s ease;
}

.hintLeaveFrom {
	opacity: 1;
	transform: scale(1);
}

.hintLeaveTo {
	opacity: 0;
	transform: translateY(-4px) scale(0.92);
}

.scoreBody {
	padding: 4px 12px 10px;
}

.scoreRow {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 4px 0;
	border-bottom: 1px solid var(--MI_THEME-divider);

	b { margin-left: auto; }
}

.colorDot {
	width: 8px;
	height: 8px;
	border-radius: 50%;
}

.logList {
	list-style: none;
	margin: 0;
	padding: 8px 12px 12px;
	max-height: 260px;
	overflow-y: auto;
	line-height: 1.55;
	font-size: 11px;
	opacity: 0.85;

	li { margin-bottom: 5px; }
}

.loghot { color: var(--MI_THEME-accent); opacity: 1; }
.logbad { color: var(--MI_THEME-error); }

.playerBar {
	display: flex;
	align-items: flex-end;
	gap: 12px;
	min-height: 140px;
}

.selfInfo {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 11px;
	flex: 0 0 auto;

	small { opacity: 0.7; }
}

.avatarSelf { width: 36px; height: 36px; }

.hand {
	flex: 1;
	display: flex;
	justify-content: safe center;
	align-items: flex-end;
	min-width: 0;
	overflow-x: auto;
	padding: 0 8px 4px;
}

.handCard {
	flex: 0 0 auto;
	margin-left: -18px;
	background: none;
	padding: 0;
	transform-origin: bottom center;
	transition: transform 0.15s ease;

	&:first-child { margin-left: 0; }
	&:nth-child(even) { transform: rotate(-4deg) translateY(4px); }
	&:nth-child(odd) { transform: rotate(3deg); }
	&:disabled { cursor: default; }
}

.playable {
	cursor: pointer;

	&:hover { transform: translateY(-18px) scale(1.06) rotate(0); z-index: 2; }
}

.controls {
	display: flex;
	flex-direction: column;
	gap: 6px;
	flex: 0 0 auto;
}

.unoButton {
	font-style: italic;
	font-weight: 900;
}

.overlay {
	position: fixed;
	inset: 0;
	z-index: 1000;
	display: grid;
	place-items: center;
	padding: 16px;
	background: var(--MI_THEME-modalBgFilter, rgba(0, 0, 0, 0.5));
}

.modal {
	width: min(460px, 100%);
	max-height: 86vh;
	overflow-y: auto;
	padding: 20px;

	h2 { margin: 0 0 10px; font-size: 18px; }
}

.modalSub { font-size: 90%; opacity: 0.75; margin: 0 0 14px; }

.ruleList {
	font-size: 90%;
	line-height: 1.7;
	padding-left: 20px;
}

.colorPicker {
	display: flex;
	justify-content: center;
	gap: 12px;
	margin: 18px 0;
}

.colorOption {
	width: 58px;
	height: 82px;
	border-radius: 8px;
	border: 2px solid var(--MI_THEME-fg);
	display: grid;
	place-items: center;
	transition: transform 0.15s ease;

	&:hover { transform: translateY(-6px); }
}

.colorInner {
	width: 30px;
	height: 54px;
	border-radius: 50%;
	background: var(--MI_THEME-panel);
	transform: rotate(-22deg);
}

.resultGrid {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	justify-content: center;
	margin: 14px 0;
}

.resultChip {
	display: flex;
	flex-direction: column;
	align-items: center;
	min-width: 92px;
	padding: 8px 12px;
	border-radius: 8px;
	background: var(--MI_THEME-panelHighlight);
	font-size: 90%;

	b { font-size: 18px; color: var(--MI_THEME-accent); }
}

.fxLayer {
	position: fixed;
	inset: 0;
	pointer-events: none;
	overflow: hidden;
	z-index: 1100;
}

.unoFx {
	position: absolute;
	left: 50%;
	top: 40%;
	transform: translate(-50%, -50%) rotate(-8deg);
	font-size: 72px;
	font-weight: 900;
	font-style: italic;
	color: var(--MI_THEME-error);
	text-shadow: 3px 3px 0 var(--MI_THEME-fg);
	animation: unoBurst 1.2s ease-out forwards;
}

@keyframes unoBurst {
	0% { opacity: 0; transform: translate(-50%, -50%) rotate(-25deg) scale(0.4); }
	25% { opacity: 1; transform: translate(-50%, -50%) rotate(-6deg) scale(1.1); }
	75% { opacity: 1; }
	100% { opacity: 0; transform: translate(-50%, -90%) rotate(-8deg) scale(1.1); }
}

.confetti {
	position: absolute;
	top: -20px;
	width: 8px;
	height: 14px;
	border-radius: 2px;
	animation: confettiFall linear forwards;
}

@keyframes confettiFall {
	to { transform: translateY(105vh) rotate(720deg); opacity: 0.1; }
}

@media (max-width: 900px) {
	.game {
		grid-template-columns: 1fr;
		min-height: 0;
	}

	.handCard { margin-left: -26px; }
}
</style>
