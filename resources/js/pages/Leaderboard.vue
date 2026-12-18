<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { onMounted, ref, computed } from 'vue';
import { landscape } from '../landscape';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/space-mono/latin-700.css';
type Row = { player_name: string; score: number; level_reached: number };
const props = defineProps<{ scores: Row[]; period: string }>();
const sky = ref<HTMLCanvasElement>(),
    local = ref<Row[]>([]);
const tabs = {
    all: 'All-time',
    weekly: 'Weekly',
    daily: 'Daily',
    personal: 'Personal',
};
const rows = computed(() =>
    props.period === 'personal' ? local.value : props.scores,
);
onMounted(() => {
    landscape(sky.value!);
    try {
        local.value =
            JSON.parse(localStorage.getItem('brick-profile') || '{}').history ??
            [];
    } catch {}
});
</script>
<template>
    <Head title="Leaderboard" />
    <main>
        <canvas ref="sky" aria-hidden="true"></canvas>
        <section>
            <a href="/" class="back">&larr; Back to game</a>
            <h1>Leaderboard</h1>
            <p>
                {{
                    period === 'personal'
                        ? 'Your top 10 on this device'
                        : 'Top 10 runs worldwide'
                }}
            </p>
            <nav aria-label="Leaderboard period">
                <a
                    v-for="(label, key) in tabs"
                    :key="key"
                    :href="
                        key === 'all'
                            ? '/leaderboard'
                            : '/leaderboard?period=' + key
                    "
                    :aria-current="period === key ? 'page' : undefined"
                    >{{ label }}</a
                >
            </nav>
            <table v-if="rows.length">
                <thead>
                    <tr>
                        <th>Rank</th>
                        <th>Player</th>
                        <th>Level</th>
                        <th>Score</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(row, index) in rows" :key="index">
                        <td>{{ String(index + 1).padStart(2, '0') }}</td>
                        <td>{{ row.player_name }}</td>
                        <td>{{ row.level_reached }}</td>
                        <td>{{ row.score.toLocaleString('en-US') }}</td>
                    </tr>
                </tbody>
            </table>
            <p v-else>No scores yet. Play a run to set the first score.</p>
            <a class="play" href="/">Play now</a>
        </section>
    </main>
</template>
<style scoped>
main {
    min-height: 100svh;
    display: grid;
    place-items: center;
    background: #201940;
    isolation: isolate;
    color: white;
    font: 700 clamp(13px, 3vw, 17px) 'Space Mono';
    padding: 24px 0;
}
canvas {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
    z-index: -1;
}
section {
    width: min(94vw, 640px);
    background: #16132ef7;
    border: 4px solid #8974bd;
    box-shadow: 0 7px #100d2c;
    padding: clamp(12px, 4vw, 32px);
    text-align: center;
}
.back {
    display: block;
    text-align: left;
    color: #bcecff;
}
h1,
.play {
    font: clamp(18px, 5vw, 32px) 'Press Start 2P';
    color: #ffda59;
    text-shadow: 0 3px #a44449;
    margin: 28px 0 12px;
}
p {
    color: #cec3ef;
}
nav {
    display: flex;
    margin: 22px 0;
    justify-content: space-between;
    gap: 3px;
}
nav a {
    flex: 1;
    background: #332957;
    padding: 10px 0;
}
a:hover,
nav [aria-current] {
    color: #ffda59;
}
nav [aria-current] {
    box-shadow: inset 0 -3px #ffda59;
}
table {
    width: 100%;
    text-align: left;
}
td,
th {
    padding: 8px 4px;
    border-bottom: 1px solid #38345d;
}
th {
    color: #bcecff;
}
td:last-child,
th:last-child {
    text-align: right;
}
tbody tr:first-child {
    color: #ffda59;
}
.play {
    display: inline-block;
    font-size: 14px;
    background: #ffda59;
    color: #221838;
    padding: 16px;
    text-shadow: none;
    box-shadow: 0 5px #c06b39;
}
.play:hover {
    color: #221838;
    background: #ffe899;
}
</style>
