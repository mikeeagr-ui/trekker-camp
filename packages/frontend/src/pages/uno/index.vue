<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader>
	<div class="_spacer" style="--MI_SPACER-w: 700px;">
		<div class="_gaps">
			<div class="_panel" :class="$style.logoPanel">
				<div :class="$style.logoWrap" aria-hidden="true">
					<span :class="$style.logoText">UNO</span>
					<span :class="$style.logoTag">CAMP EDITION</span>
				</div>
			</div>

			<!-- 等待匹配 -->
			<div v-if="matchingAny || matchingUser" class="_panel _gaps" :class="$style.centerPanel">
				<b :class="$style.waitTitle">
					{{ matchingUser ? i18n.tsx._uno.waitingFor({ name: matchingUser.name ?? '' }) : i18n.ts._uno.lookingForPlayer }}
					<MkEllipsis/>
				</b>
				<div class="_buttonsCenter">
					<MkButton rounded @click="cancelMatching">{{ i18n.ts._uno.cancelMatching }}</MkButton>
				</div>
			</div>

			<!-- 未登录：只展示登录入口，避免误以为可以直接开局 -->
			<div v-else-if="!$i" class="_panel _gaps" :class="$style.centerPanel">
				<b :class="$style.waitTitle">{{ i18n.ts._uno.title }}</b>
				<div class="_buttonsCenter">
					<MkButton primary gradate rounded @click="openSignin">{{ i18n.ts.login }}</MkButton>
				</div>
			</div>

			<template v-else>
				<!-- 模式入口 -->
				<div class="_panel _gaps" :class="$style.menuPanel">
					<div :class="$style.settingRow">
						<span>{{ i18n.ts._uno.targetScore }}</span>
						<div :class="$style.segments">
							<button v-for="n in [300, 500, 1000]" :key="n" class="_button" type="button"
								:class="[$style.segment, targetScore === n && $style.segmentOn]"
								@click="targetScore = n">{{ i18n.tsx._uno.points({ n }) }}</button>
						</div>
					</div>
					<div class="_buttonsCenter">
						<MkButton primary gradate rounded @click="matchAny">{{ i18n.ts._uno.freeMatch }}</MkButton>
						<MkButton rounded @click="matchUser">{{ i18n.ts._uno.inviteMatch }}</MkButton>
						<MkButton rounded @click="createRoom">{{ i18n.ts._uno.createRoom }}</MkButton>
						<MkButton rounded @click="showJoinDialog">{{ i18n.ts._uno.joinRoom }}</MkButton>
					</div>
					<div class="_buttonsCenter">
						<MkButton rounded @click="router.push('/uno/solo')">{{ i18n.ts._uno.soloMode }}</MkButton>
						<MkButton rounded @click="showRules">{{ i18n.ts._uno.rules }}</MkButton>
					</div>
				</div>

				<!-- 邀请 -->
				<MkFolder v-if="invitations.length > 0" :defaultOpen="true">
					<template #label>{{ i18n.ts._uno.invitations }}</template>
					<div class="_gaps_s">
						<button v-for="user in invitations" :key="user.id" v-panel type="button"
							:class="$style.invitation" class="_button" @click="accept(user)">
							<MkAvatar style="width: 32px; height: 32px; margin-right: 8px;" :user="user" :showIndicator="true"/>
							<b><MkUserName :user="user"/></b>
						</button>
					</div>
				</MkFolder>

				<!-- 我的对局 -->
				<MkFolder :defaultOpen="true">
					<template #label>{{ i18n.ts._uno.myGames }}</template>
					<MkPagination :paginator="myGamesPaginator">
						<template #default="{ items }">
							<div :class="$style.gameList">
								<MkA v-for="g in items" :key="g.id" v-panel :class="$style.gameItem" :to="`/uno/g/${g.id}`">
									<span>{{ g.host?.name ?? '?' }} vs {{ g.guest?.name ?? '?' }}</span>
									<span :class="$style.gameStatus">{{ statusText(g) }}</span>
								</MkA>
							</div>
						</template>
					</MkPagination>
				</MkFolder>
			</template>
		</div>
	</div>
</PageWithHeader>
</template>

<script setup lang="ts">
import { markRaw, onDeactivated, onMounted, onUnmounted, ref } from 'vue';
import * as Misskey from 'misskey-js';
import { useInterval } from '@@/js/use-interval.js';
import { misskeyApi } from '@/utility/misskey-api.js';
import { definePage } from '@/page.js';
import { useStream } from '@/stream.js';
import { useRouter } from '@/router.js';
import { $i } from '@/i.js';
import { i18n } from '@/i18n.js';
import * as os from '@/os.js';
import { pleaseLogin } from '@/utility/please-login.js';
import { Paginator } from '@/utility/paginator.js';
import MkButton from '@/components/MkButton.vue';
import MkFolder from '@/components/MkFolder.vue';
import MkPagination from '@/components/MkPagination.vue';

type UnoGame = {
	id: string;
	hostId: string;
	guestId: string | null;
	host?: { name?: string; username?: string } | null;
	guest?: { name?: string; username?: string } | null;
	isStarted: boolean;
	isEnded: boolean;
	winnerId: string | null;
	roomCode: string | null;
};

const router = useRouter();
const targetScore = ref(500);
const matchingAny = ref(false);
const matchingUser = ref<Misskey.entities.UserLite | null>(null);
const invitations = ref<Misskey.entities.UserLite[]>([]);

const myGamesPaginator = markRaw(new Paginator('uno/games' as any, {
	limit: 10,
	params: { my: true },
}));

function statusText(g: UnoGame): string {
	if (g.isEnded) return i18n.ts._uno.ended;
	if (g.isStarted) return i18n.ts._uno.playing;
	return i18n.ts._uno.waiting;
}

if ($i) {
	const connection = useStream().useChannel('uno');
	connection.on('matched', x => startGame((x.game as any).id));
	connection.on('invited', x => {
		if (!invitations.value.some(u => u.id === x.user.id)) invitations.value.unshift(x.user);
	});
	onUnmounted(() => connection.dispose());
}

function startGame(gameId: string) {
	matchingAny.value = false;
	matchingUser.value = null;
	router.push(`/uno/g/${gameId}` as Parameters<typeof router.push>[0]);
}

async function heartbeat() {
	if (matchingUser.value) {
		const game = await misskeyApi<any>('uno/match' as any, { userId: matchingUser.value.id, targetScore: targetScore.value });
		if (game) startGame(game.id);
	} else if (matchingAny.value) {
		const game = await misskeyApi<any>('uno/match' as any, { userId: null, targetScore: targetScore.value });
		if (game) startGame(game.id);
	}
}

async function matchAny(ev: MouseEvent) {
	const isLoggedIn = await pleaseLogin();
	if (!isLoggedIn) return;
	matchingAny.value = true;
	heartbeat();
	// 点击空白处不触发菜单，保持简单
	ev.stopPropagation();
}

async function matchUser() {
	const isLoggedIn = await pleaseLogin();
	if (!isLoggedIn) return;
	const user = await os.selectUser({ includeSelf: false, localOnly: true });
	if (user == null) return;
	matchingUser.value = user;
	heartbeat();
}

async function accept(user: Misskey.entities.UserLite) {
	const game = await misskeyApi<any>('uno/match' as any, { userId: user.id, targetScore: targetScore.value });
	if (game) startGame(game.id);
}

async function cancelMatching() {
	await misskeyApi<any>('uno/cancel-match' as any, { userId: matchingUser.value?.id ?? null });
	matchingAny.value = false;
	matchingUser.value = null;
}

async function createRoom() {
	const isLoggedIn = await pleaseLogin();
	if (!isLoggedIn) return;
	const game = await misskeyApi<any>('uno/rooms/create' as any, { targetScore: targetScore.value });
	startGame(game.id);
}

async function showJoinDialog() {
	const isLoggedIn = await pleaseLogin();
	if (!isLoggedIn) return;
	const { canceled, result } = await os.inputText({
		type: 'text',
		title: i18n.ts._uno.joinRoom,
		placeholder: i18n.ts._uno.roomCodePlaceholder,
		default: '',
		minLength: 6,
		maxLength: 6,
	});
	if (canceled || !result) return;
	try {
		const game = await misskeyApi<any>('uno/rooms/join' as any, { roomCode: String(result).toUpperCase() });
		startGame(game.id);
	} catch {
		os.alert({ type: 'error', text: i18n.ts._uno.noSuchRoom });
	}
}

function showRules() {
	os.alert({ type: 'info', text: [
		i18n.ts._uno.rule1, i18n.ts._uno.rule2, i18n.ts._uno.rule3,
		i18n.ts._uno.rule4, i18n.ts._uno.rule5, i18n.ts._uno.rule6, i18n.ts._uno.rule7,
	].join('\n\n') });
}

async function openSignin() {
	const { dispose } = await os.popupAsyncWithDialog(import('@/components/MkSigninDialog.vue').then((x) => x.default), {
		autoSet: true,
	}, {
		closed: () => dispose(),
	});
}

useInterval(heartbeat, 5000, {
	immediate: false,
	afterMounted: true,
	keepRunningWhenHidden: true,
});

onMounted(() => {
	if ($i) misskeyApi<any>('uno/invitations' as any).then(x => { invitations.value = x; });
});

onDeactivated(cancelMatching);
onUnmounted(cancelMatching);

definePage(() => ({
	title: i18n.ts._uno.title,
	icon: 'ti ti-device-gamepad',
}));
</script>

<style lang="scss" module>
.logoPanel {
	display: flex;
	justify-content: center;
	padding: 20px 16px;
}
.logoWrap {
	position: relative;
	width: min(260px, 100%);
	height: 100px;
	display: grid;
	place-items: center;
}
.logoText {
	font-size: clamp(38px, 10vw, 64px);
	font-weight: 900;
	font-style: italic;
	letter-spacing: -6px;
	color: var(--MI_THEME-fgOnAccent);
	transform: rotate(-9deg);
	text-shadow: 3px 4px 0 var(--MI_THEME-accent);
}
.logoTag {
	position: absolute;
	bottom: 4px;
	right: 8px;
	font-size: 10px;
	font-weight: 700;
	letter-spacing: 2px;
	color: var(--MI_THEME-accent);
}
.menuPanel {
	padding: 16px;
}
.settingRow {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	flex-wrap: wrap;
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
.centerPanel {
	padding: 24px;
	text-align: center;
}
.waitTitle {
	font-size: 1.1em;
}
.invitation {
	display: flex;
	align-items: center;
	width: 100%;
	padding: 12px;
	text-align: left;
	line-height: 32px;
}
.gameList {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	gap: 8px;
}
.gameItem {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 10px 12px;
	font-size: 90%;
	border-radius: 8px;
}
.gameStatus {
	opacity: 0.7;
}
</style>
