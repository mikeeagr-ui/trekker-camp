<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader>
	<div v-if="game == null"><MkLoading/></div>
	<GameSetting v-else-if="!game.isStarted" :game="game" :connection="connection as any"/>
	<GameBoard v-else :game="game" :connection="connection as any"/>
</PageWithHeader>
</template>

<script setup lang="ts">
import { ref, shallowRef, watch, onMounted, onUnmounted } from 'vue';
import type * as Misskey from 'misskey-js';
import GameSetting from './game.setting.vue';
import GameBoard from './game.board.vue';
import { misskeyApi } from '@/utility/misskey-api.js';
import { definePage } from '@/page.js';
import { useStream } from '@/stream.js';
import { $i } from '@/i.js';
import { useRouter } from '@/router.js';
import * as os from '@/os.js';
import { i18n } from '@/i18n.js';
import { useInterval } from '@@/js/use-interval.js';

const router = useRouter();
const props = defineProps<{
	gameId: string;
}>();

const game = shallowRef<Misskey.entities.UnoGameDetailed | null>(null);
const connection = shallowRef<Misskey.IChannelConnection<Misskey.Channels['unoGame']> | null>(null);

watch(() => props.gameId, () => fetchGame());

function connect() {
	if (connection.value) connection.value.dispose();
	if (!game.value || game.value.isEnded) return;
	connection.value = useStream().useChannel('unoGame', { gameId: game.value.id });
	connection.value.on('started', x => { game.value = x.game; });
	connection.value.on('ended', x => { game.value = x.game; });
	connection.value.on('canceled', x => {
		if (x.userId !== $i?.id) {
			os.alert({ type: 'warning', text: i18n.ts._uno.matchCanceled });
			router.push('/uno');
		}
	});
}

async function fetchGame() {
	try {
		game.value = await misskeyApi<Misskey.entities.UnoGameDetailed>('uno/show-game' as any, { gameId: props.gameId });
		connect();
	} catch {
		os.alert({ type: 'error', text: i18n.ts._uno.noSuchRoom });
		router.push('/uno');
	}
}

// 消息丢失时的兜底轮询
useInterval(async () => {
	if (!game.value || game.value.isEnded) return;
	const fresh = await misskeyApi<Misskey.entities.UnoGameDetailed>('uno/show-game' as any, { gameId: props.gameId });
	if (fresh.isStarted !== game.value.isStarted || fresh.isEnded !== game.value.isEnded) {
		game.value = fresh;
	}
}, 10000, { immediate: false, afterMounted: true });

onMounted(fetchGame);
onUnmounted(() => connection.value?.dispose());

definePage(() => ({
	title: i18n.ts._uno.title,
	icon: 'ti ti-device-gamepad',
}));
</script>
