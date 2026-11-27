<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<div :class="$style.card" :style="{ background: CARD_COLORS[card.color], borderColor: CARD_INK }">
	<template v-if="card.color === 'wild'">
		<div :class="$style.wildInner" :style="{ background: CARD_FACE }">
			<div :class="$style.quad">
				<i v-for="c in COLOR_KEYS" :key="c" :style="{ background: CARD_COLORS[c] }"></i>
			</div>
		</div>
		<span :class="$style.wildLabel">{{ card.value === 'wild4' ? '+4' : 'UNO' }}</span>
	</template>
	<template v-else>
		<span :class="$style.corner" :style="{ color: CARD_FACE }">{{ glyph }}</span>
		<div :class="[$style.oval, $style.ovalInner]" :style="{ background: CARD_FACE }">
			<span :class="$style.glyph" :style="{ color: CARD_INK }">{{ glyph }}</span>
		</div>
		<span :class="[$style.corner, $style.cornerBr]" :style="{ color: CARD_FACE }">{{ glyph }}</span>
	</template>
</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { CARD_COLORS, CARD_FACE, CARD_INK, COLOR_KEYS, GLYPHS } from './uno.const.js';
import type { Card } from './uno.const.js';

const props = defineProps<{
	card: Card;
}>();

const glyph = computed(() => GLYPHS[props.card.value] ?? props.card.value);
</script>

<style lang="scss" module>
.card {
	position: relative;
	width: 66px;
	height: 100px;
	border-radius: 7px;
	border: 2px solid;
	box-shadow: 0 3px 10px color-mix(in srgb, var(--MI_THEME-fg) 25%, transparent);
	overflow: hidden;
	flex: 0 0 auto;
}

.oval {
	position: absolute;
	left: 50%;
	top: 50%;
	width: 46px;
	height: 78px;
	border-radius: 50%;
	transform: translate(-50%, -50%) rotate(-22deg);
}

.ovalInner {
	display: grid;
	place-items: center;
}

.glyph {
	font-size: 30px;
	font-weight: 900;
	line-height: 1;
}

.corner {
	position: absolute;
	left: 4px;
	top: 3px;
	font-size: 9px;
	font-weight: 800;
	z-index: 1;
}

.cornerBr {
	left: auto;
	top: auto;
	right: 4px;
	bottom: 3px;
	transform: rotate(180deg);
}

.wildInner {
	position: absolute;
	left: 50%;
	top: 50%;
	width: 40px;
	height: 68px;
	border-radius: 50%;
	transform: translate(-50%, -50%) rotate(-22deg);
	display: grid;
	place-items: center;
}

.quad {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 2px;
	width: 26px;
	height: 38px;
	border-radius: 50%;
	overflow: hidden;

	i { display: block; }
}

.wildLabel {
	position: absolute;
	bottom: 5px;
	left: 0;
	right: 0;
	text-align: center;
	font-size: 8px;
	font-weight: 800;
	color: var(--MI_THEME-fgOnAccent);
}
</style>
