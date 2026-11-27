<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<div class="_spacer" style="--MI_SPACER-w: 500px;">
	<div class="_gaps">
		<div class="_panel" :class="$style.center">
			<b>{{ i18n.ts._uno.waitingForReady }}</b>
			<div :class="$style.players">
				<div :class="$style.player">
					<MkAvatar style="width: 40px; height: 40px;" :user="game.host"/>
					<b><MkUserName :user="game.host"/></b>
					<span :class="hostReady ? $style.ready : $style.notReady">
						{{ hostReady ? i18n.ts._uno.ready : '…' }}
					</span>
				</div>
				<span>vs</span>
				<div :class="$style.player">
					<template v-if="game.guest">
						<MkAvatar style="width: 40px; height: 40px;" :user="game.guest"/>
						<b><MkUserName :user="game.guest"/></b>
						<span :class="guestReady ? $style.ready : $style.notReady">
							{{ guestReady ? i18n.ts._uno.ready : '…' }}
						</span>
					</template>
					<template v-else>
						<span :class="$style.notReady">?</span>
						<span>{{ i18n.ts._uno.waiting }}</span>
					</template>
				</div>
			</div>
		</div>

		<div v-if="game.roomCode" class="_panel _gaps" :class="$style.center">
			<div>{{ i18n.ts._uno.roomCode }}: <b :class="$style.code">{{ game.roomCode }}</b></div>
			<div class="_buttonsCenter">
				<MkButton rounded @click="copyRoomCode">{{ i18n.ts._uno.copyRoomCode }}</MkButton>
			</div>
			<div v-if="copied" :class="$style.hint">{{ i18n.ts._uno.roomCodeCopied }}</div>
		</div>

		<div class="_panel _gaps" :class="$style.center">
			<MkButton v-if="!myReady" primary gradate rounded @click="setReady(true)">{{ i18n.ts._uno.ready }}</MkButton>
			<MkButton v-else rounded @click="setReady(false)">{{ i18n.ts._uno.cancelReady }}</MkButton>
			<MkButton rounded @click="cancelGame">{{ i18n.ts.cancel }}</MkButton>
		</div>
	</div>
</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import type * as Misskey from 'misskey-js';
import MkButton from '@/components/MkButton.vue';
import MkAvatar from '@/components/MkAvatar.vue';
import MkUserName from '@/components/MkUserName.vue';
import { i18n } from '@/i18n.js';
import { $i } from '@/i.js';
import { useRouter } from '@/router.js';
import * as os from '@/os.js';

const props = defineProps<{
	game: Misskey.entities.UnoGameDetailed;
	connection: Misskey.IChannelConnection<Misskey.Channels['unoGame']>;
}>();

const router = useRouter();
const hostReady = ref(props.game.hostReady);
const guestReady = ref(props.game.guestReady);
const copied = ref(false);
const myReady = computed(() => isHost.value ? hostReady.value : guestReady.value);
const isHost = computed(() => props.game.hostId === $i?.id);

props.connection.on('changeReadyStates', x => {
	hostReady.value = x.host;
	guestReady.value = x.guest;
});

function setReady(value: boolean) {
	props.connection.send('ready', value);
}

async function cancelGame() {
	props.connection.send('cancel', {});
	router.push('/uno');
}

async function copyRoomCode() {
	try {
		await navigator.clipboard.writeText(props.game.roomCode!);
		copied.value = true;
	} catch {
		os.alert({ type: 'error', text: props.game.roomCode! });
	}
}
</script>

<style lang="scss" module>
.center {
	padding: 20px;
	text-align: center;
}
.players {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 24px;
	margin-top: 20px;
	flex-wrap: wrap;
}
.player {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
}
.ready { color: var(--MI_THEME-success); }
.notReady { opacity: 0.6; }
.code {
	font-size: 1.4em;
	letter-spacing: 4px;
	color: var(--MI_THEME-accent);
}
.hint { font-size: 90%; opacity: 0.7; }
</style>
