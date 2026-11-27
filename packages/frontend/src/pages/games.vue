<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader>
	<div class="_spacer" style="--MI_SPACER-w: 800px;">
		<div class="_gaps">
			<div class="_panel" :class="$style.link">
				<MkA to="/bubble-game">
					<img :src="'/client-assets/trekker-camp/characters/maou/bubble-game-logo-v1.png'" style="display: block; max-width: 100%; max-height: 200px; margin: auto;"/>
				</MkA>
			</div>
			<div class="_panel" :class="$style.link">
				<MkA to="/reversi">
					<img :src="'/client-assets/trekker-camp/characters/maou/reversi-logo-v1.png'" style="display: block; max-width: 100%; max-height: 200px; margin: auto;"/>
				</MkA>
			</div>
			<div class="_panel" :class="$style.link">
				<MkA to="/uno">
					<div :class="$style.unoLogo">
						<span :class="$style.unoWord">UNO</span>
						<span :class="$style.unoSub">CAMP EDITION</span>
					</div>
				</MkA>
			</div>
		</div>
	</div>
</PageWithHeader>
</template>

<script lang="ts" setup>
import { i18n } from '@/i18n.js';
import { definePage } from '@/page.js';

definePage(() => ({
	title: 'Misskey Games',
	icon: 'ti ti-device-gamepad',
}));
</script>

<style module>
.link:focus-within {
	outline: 2px solid var(--MI_THEME-focus);
	outline-offset: -2px;
}
.unoLogo {
	position: relative;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 4px;
	height: 140px;
	background: color-mix(in srgb, var(--MI_THEME-accent) 8%, var(--MI_THEME-panel));
}
.unoWord {
	font-size: 64px;
	font-weight: 900;
	font-style: italic;
	letter-spacing: -5px;
	color: var(--MI_THEME-fgOnAccent);
	transform: rotate(-8deg);
	text-shadow: 3px 3px 0 var(--MI_THEME-accent);
}
.unoSub {
	font-size: 11px;
	font-weight: 700;
	letter-spacing: 2px;
	color: var(--MI_THEME-accent);
}
</style>
