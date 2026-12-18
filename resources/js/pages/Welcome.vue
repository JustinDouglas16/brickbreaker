<script setup lang="ts">
import GameGuide from '../components/GameGuide.vue';
import { Head } from '@inertiajs/vue3';
import { onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { Volume2, VolumeX, Pause, Play } from '@lucide/vue';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/space-mono/latin-700.css';
import { landscape } from '../landscape';
import { initial, multiplier } from '../gameState';
import type { start } from '../breaker';
type Row = { player_name: string; score: number; level_reached: number };
const s = reactive(initial()),
    sky = ref<HTMLCanvasElement>(),
    board = ref<HTMLElement>(),
    dialog = ref<HTMLDialogElement>();
const panel = ref(''),
    period = ref('All-time'),
    rows = ref<Row[]>([]),
    status = ref(''),
    initials = ref(''),
    posted = ref(false),
    record = ref(false);
const data = reactive({
    checkpoint: 0,
    points: 0,
    history: [] as Row[],
    stats: {
        Games: 0,
        Level: 0,
        Bricks: 0,
        Combo: 0,
        Powerups: 0,
        Seconds: 0,
        Fastest: 0,
        Completions: 0,
    },
});
let game: ReturnType<typeof start> | undefined,
    ticket = Promise.resolve(''),
    timer = 0;
function persist() {
    try {
        localStorage.setItem('brick-profile', JSON.stringify(data));
        localStorage.setItem('brick-best', String(s.best));
    } catch {}
}
async function api(path: string, body?: object) {
    const response = await fetch('/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': document.querySelector<HTMLMetaElement>(
                'meta[name=csrf-token]',
            )!.content,
        },
        body: JSON.stringify(body),
    });
    if (!response.ok) throw Error();
    return response.status === 204 ? null : response.json();
}
function event(name: string, value = 0) {
    const st = data.stats;
    if (name === 'start') {
        st.Games++;
        posted.value = false;
        status.value = '';
        record.value = false;
        ticket = s.classic
            ? api('runs', {})
                  .then((r) => r.ticket)
                  .catch(() => '')
            : Promise.resolve('');
    }
    if (name === 'save') {
        data.checkpoint = s.level;
        data.points = s.score;
        st.Level = Math.max(st.Level, s.level);
    }
    if (name === 'record') {
        record.value = true;
        clearTimeout(timer);
        timer = window.setTimeout(() => (record.value = false), 2200);
    }
    if (name === 'pickup') st.Powerups++;
    if (name === 'clear') {
        st.Fastest = Math.min(st.Fastest || Infinity, Math.ceil(value));
        if (s.level === 30) st.Completions++;
        data.checkpoint = s.level + 1;
        data.points = s.score;
    }
    if (name === 'end') {
        st.Bricks += s.hits;
        st.Combo = Math.max(st.Combo, s.peak);
        st.Seconds += Math.ceil(s.time);
        data.history.push({
            player_name: s.classic ? 'YOU' : 'CON',
            score: s.score,
            level_reached: s.level,
        });
        data.history.sort((a, b) => b.score - a.score);
        data.history.splice(10);
    }
    persist();
}
async function rank(tab: string) {
    period.value = tab;
    rows.value = [];
    status.value = '';
    if (tab === 'Personal') {
        rows.value = data.history;
        return;
    }
    status.value = 'Loading…';
    try {
        const result = await api('scores?period=' + tab.toLowerCase());
        if (period.value === tab) {
            rows.value = result;
            status.value = '';
        }
    } catch {
        if (period.value === tab)
            status.value = 'Scores unavailable. Try again later.';
    }
}
function show(title: string) {
    if (s.mode === 'playing') game?.pause();
    panel.value = title;
    if (title === 'High scores') void rank('All-time');
    dialog.value?.showModal();
    dialog.value?.scrollTo(0, 0);
}
async function submit() {
    const player_name = initials.value.toUpperCase();
    if (!/^[A-Z]{3}$/.test(player_name)) {
        status.value = 'Enter three letters';
        return;
    }
    status.value = 'Saving…';
    try {
        await api('scores', {
            player_name,
            score: s.score,
            level_reached: s.level,
            bricks_destroyed: s.hits,
            max_combo: s.peak,
            duration_seconds: Math.ceil(s.time),
            ticket: await ticket,
        });
        posted.value = true;
        status.value = 'Score saved!';
    } catch {
        status.value = 'Global save failed. Saved locally.';
    }
}
onMounted(async () => {
    landscape(sky.value!);
    watch(
        () => Math.min(2, Math.floor((s.level - 1) / 10)),
        (world) => {
            if (sky.value) landscape(sky.value, world);
        },
    );
    try {
        Object.assign(
            data,
            JSON.parse(localStorage.getItem('brick-profile') || '{}'),
        );
        s.best = Number(localStorage.getItem('brick-best')) || 0;
        s.sound = localStorage.getItem('brick-sound') !== 'off';
    } catch {}
    const module = await import('../breaker');
    if (board.value) game = module.start(board.value, s, event);
});
watch(
    () => s.sound,
    (v) => {
        try {
            localStorage.setItem('brick-sound', v ? 'on' : 'off');
        } catch {}
    },
);
onUnmounted(() => {
    clearTimeout(timer);
    game?.destroy();
});
</script>
<template>
    <Head title="Brick Breaker" />
    <main class="arcade">
        <aside>
            This game is a work in progress.
            <button @click="show('Changelog')">Changelog</button>
        </aside>
        <canvas
            :class="{
                city: s.level > 10 && s.level <= 20,
                island: s.level > 20,
            }"
            ref="sky"
            class="sky"
        ></canvas>
        <section>
            <h1><span>BRICK</span> <span>BREAKER</span></h1>
            <div class="cab">
                <header>
                    <div>
                        SCORE<b>{{ String(s.score).padStart(6, '0') }}</b>
                    </div>
                    <div>
                        HIGH SCORE<b class="gold">{{
                            String(s.best).padStart(6, '0')
                        }}</b>
                    </div>
                    <div>
                        LEVEL<b>{{ String(s.level).padStart(2, '0') }}</b>
                    </div>
                    <div>
                        LIVES<b
                            ><svg
                                v-for="i in 5"
                                :key="i"
                                viewBox="0 0 11 10"
                                :fill="i <= s.lives ? '#ff5378' : '#49395d'"
                            >
                                <path
                                    d="M1 1h1V0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1Z"
                                />
                                <path
                                    fill="#fff"
                                    opacity=".6"
                                    d="M2 2h2v1H2z"
                                /></svg
                        ></b>
                    </div>
                </header>
                <div class="screen">
                    <div ref="board" class="board"></div>

                    <div v-if="s.mode === 'menu'" class="prompt">
                        <button @click="game?.begin()">
                            <Play fill="currentColor" />PLAY CLASSIC
                        </button>
                        <nav>
                            <button
                                v-if="data.checkpoint"
                                @click="
                                    game?.begin(
                                        data.checkpoint,
                                        data.points,
                                        false,
                                    )
                                "
                            >
                                Continue · LV {{ data.checkpoint }}
                            </button>
                            <button @click="show('High scores')">
                                High scores
                            </button>
                            <button @click="show('Statistics')">
                                Statistics
                            </button>
                            <button @click="show('How to play')">
                                How to play</button
                            ><button @click="show('Settings')">Settings</button>
                        </nav>
                    </div>
                    <div v-else-if="s.mode === 'playing'" class="hud">
                        {{
                            record
                                ? 'NEW HIGH SCORE!'
                                : s.held
                                  ? 'Tap to release'
                                  : s.notice ||
                                    (s.combo >= 3
                                        ? 'COMBO ×' + multiplier(s.combo)
                                        : '')
                        }}
                    </div>
                    <div v-else class="prompt overlay">
                        <template v-if="s.mode === 'lost'">
                            <p>
                                {{ s.record ? 'NEW HIGH SCORE!' : 'GAME OVER' }}
                            </p>
                            <small
                                >{{ s.score }} PTS · LV {{ s.level }} ·
                                {{ s.peak }} COMBO</small
                            >
                            <form
                                v-if="s.classic && s.score && !posted"
                                @submit.prevent="submit"
                            >
                                <input
                                    v-model="initials"
                                    maxlength="3"
                                    aria-label="Three initials"
                                    placeholder="AAA"
                                />
                                <button :disabled="status === 'Saving…'">
                                    Save score
                                </button>
                            </form>
                            <small>{{ status }}</small>
                        </template>
                        <template v-else-if="s.mode === 'clear'">
                            <p>
                                {{
                                    s.level === 30
                                        ? 'CAMPAIGN COMPLETE!'
                                        : 'LEVEL CLEAR!'
                                }}
                            </p>
                            <p>+{{ s.bonus }} PTS</p>
                            <small
                                >{{
                                    s.level >= 30 ? 'Endless' : 'Next level'
                                }}
                                in {{ Math.ceil(s.count) }}</small
                            >
                        </template>
                        <template v-else
                            ><p>
                                {{
                                    s.mode === 'paused' ? 'PAUSED' : 'TRY AGAIN'
                                }}
                            </p>
                            <button @click="game?.activate()">
                                {{ s.mode === 'paused' ? 'RESUME' : 'LAUNCH' }}
                            </button></template
                        >
                        <nav v-if="s.mode !== 'clear'">
                            <button
                                v-if="s.mode === 'paused'"
                                @click="show('How to play')"
                            >
                                How to play
                            </button>
                            <button
                                :disabled="status === 'Saving…'"
                                @click="game?.menu()"
                            >
                                Main menu
                            </button>
                        </nav>
                    </div>
                </div>
                <div v-if="s.mode !== 'menu'" class="effects">
                    {{
                        s.level > 30
                            ? 'Endless'
                            : s.level % 10 === 0
                              ? 'Blast challenge'
                              : s.level > 20
                                ? 'Tropical Island'
                                : s.level > 10
                                  ? 'Midnight City'
                                  : 'Sunset Mountains'
                    }}
                    <span
                        v-for="(time, name) in s.effects"
                        :style="{
                            backgroundSize:
                                (isFinite(time)
                                    ? (time /
                                          (['Wide', 'Double'].includes(name)
                                              ? 15
                                              : [
                                                      'Magnet',
                                                      'Slow',
                                                      'Shrink',
                                                  ].includes(name)
                                                ? 10
                                                : 8)) *
                                      100
                                    : 100) + '% 2px',
                        }"
                        :key="name"
                        >{{ name }}
                        {{ isFinite(time) ? Math.ceil(time) + 's' : '+' }}</span
                    >
                </div>
                <footer>
                    <span class="desktop"
                        ><kbd>&larr;</kbd> <kbd>&rarr;</kbd> or mouse to
                        move</span
                    ><span class="mobile">Drag to move</span>
                    <button
                        v-if="s.mode === 'playing' || s.mode === 'ready'"
                        aria-label="How to play"
                        title="How to play"
                        @click="show('How to play')"
                    >
                        ?</button
                    ><button
                        aria-label="Toggle sound"
                        :aria-pressed="s.sound"
                        @click="
                            s.sound = !s.sound;
                            ($event.currentTarget as HTMLElement).blur();
                        "
                    >
                        <component :is="s.sound ? Volume2 : VolumeX" />
                    </button>
                    <button
                        :aria-label="s.mode === 'paused' ? 'Resume' : 'Pause'"
                        :disabled="!['playing', 'paused'].includes(s.mode)"
                        @click="
                            game?.pause();
                            ($event.currentTarget as HTMLElement).blur();
                        "
                    >
                        <component
                            :is="s.mode === 'paused' ? Play : Pause"
                            fill="currentColor"
                        />
                    </button>
                </footer>
            </div>
        </section>

        <dialog ref="dialog" aria-labelledby="panelTitle">
            <form method="dialog">
                <button aria-label="Close">&times;</button>
            </form>
            <h2 id="panelTitle">{{ panel }}</h2>
            <template v-if="panel === 'Changelog'">
                <h3>v0.2 · Arcade update</h3>
                <p>
                    30 levels, blast challenges every ten stages and endless
                    play after level 30.
                </p>
                <p>
                    Catch green bonuses, dodge red hazards and chain hits for up
                    to 5× points.
                </p>
                <p>
                    Added personal stats, classic rankings and local continues.
                </p>
                <h3>v0.1 · First release</h3>
                <p>Five levels, pixel art, sound and touch controls.</p>
            </template>
            <template v-else-if="panel === 'Statistics'">
                <p v-for="(v, k) in data.stats" :key="k">
                    {{ k }} {{ v }}{{ k === 'Fastest' ? ' s' : '' }}
                </p>
                <p>Bricks, combo and playtime count finished runs.</p>
            </template>
            <template v-else-if="panel === 'Settings'">
                <button @click="s.sound = !s.sound">
                    Sound {{ s.sound ? 'ON' : 'OFF' }}
                </button> </template
            ><GameGuide v-else-if="panel === 'How to play'" />
            <template v-else>
                <div class="tabs">
                    <button
                        v-for="tab in [
                            'All-time',
                            'Weekly',
                            'Daily',
                            'Personal',
                        ]"
                        :key="tab"
                        :aria-pressed="period === tab"
                        @click="rank(tab)"
                    >
                        {{ tab }}
                    </button>
                </div>
                <p v-if="!rows.length">{{ status || 'No scores yet.' }}</p>
                <table v-else>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Name</th>
                            <th>Score</th>
                            <th>Level</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="(row, i) in rows" :key="i">
                            <td>{{ i + 1 }}</td>
                            <td>{{ row.player_name }}</td>
                            <td>{{ row.score }}</td>
                            <td>{{ row.level_reached }}</td>
                        </tr>
                    </tbody>
                </table>
            </template>
        </dialog>
    </main>
</template>
<style scoped>
.arcade {
    min-height: 100svh;
    display: grid;
    place-items: center;
    background: #201940;
    color: white;
    font-family: 'Press Start 2P', monospace;
    isolation: isolate;
    padding: 20px 0;
    user-select: none;
}
.sky {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    image-rendering: pixelated;
}
section {
    width: min(94vw, 78svh, 740px);
    container-type: inline-size;
}
h1 {
    text-align: center;
    white-space: nowrap;
    font-size: 6.85cqw;
    letter-spacing: -0.32cqw;
    line-height: 1.3;
    transform: skew(-7deg);
    margin: 0 0 4cqw;
    color: #fff4bd;
    text-shadow:
        0 0.55cqw #ffad46,
        0 1.1cqw #b55238,
        0 1.7cqw #241338,
        0.5cqw 1.7cqw #241338;
    -webkit-text-stroke: 0.1cqw #281337;
}
h1 span + span {
    color: #ff7992;
    text-shadow:
        0 0.55cqw #ee436b,
        0 1.1cqw #9e2759,
        0 1.7cqw #241338,
        0.5cqw 1.7cqw #241338;
}
.cab {
    background: #231d46;
    border: 0.55cqw solid #100d2c;
    box-shadow:
        inset 0 0 0 0.43cqw #8974bd,
        inset 0 0 0 0.9cqw #44336e,
        0 0.8cqw #110e27,
        0 2cqw 5cqw #10092766;
    padding: 0 2.2cqw;
    border-radius: 1.5cqw;
}
header,
footer {
    display: flex;
    align-items: center;
}
header {
    height: 12cqw;
    justify-content: space-between;
    padding: 0 2.1cqw;
    font-size: 1.65cqw;
    color: #baace1;
}
b {
    display: flex;
    gap: 0.62cqw;
    margin-top: 1.15cqw;
    color: white;
    font-size: 2.75cqw;
    font-weight: 400;
    line-height: 1;
}
b svg {
    width: 3cqw;
}
.gold {
    color: #ffda66;
}
.screen {
    position: relative;
    background-color: #0f1028;
    background-image:
        radial-gradient(#8175b233 0.9px, transparent 1px),
        linear-gradient(#14132f, #0c0e24);
    background-size:
        3cqw 3cqw,
        100% 100%;
    border: 0.45cqw solid #100c25;
    box-shadow: 0 0.32cqw #554681;
}
.board {
    aspect-ratio: 600/460;
    touch-action: none;
}
.board :deep(canvas) {
    width: 100% !important;
    height: 100% !important;
    display: block;
}
.prompt {
    position: absolute;
    top: 65%;
    left: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
    white-space: nowrap;
    font-size: 2.5cqw;
}
.prompt p {
    margin-bottom: 2cqw;
}
button {
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}
.prompt button {
    background: #ffda59;
    color: #251738;
    gap: 1.5cqw;
    padding: 2.1cqw 3.3cqw;
    box-shadow:
        inset 0 0.55cqw #fff6b3,
        0 0.8cqw #db823c,
        0 1.3cqw #08091a;
}
button:hover:enabled {
    filter: brightness(1.18);
}
button:active {
    transform: translateY(2px);
}
button svg {
    width: 3cqw;
    height: 3cqw;
}
small,
footer {
    font:
        700 2.1cqw 'Space Mono',
        monospace;
    color: #c4bce1;
}
small {
    display: block;
    margin-top: 2.1cqw;
}
footer {
    height: 10cqw;
    gap: 1.4cqw;
    padding: 0 1cqw;
}
footer span {
    margin-right: auto;
}
kbd,
footer button {
    background: #382f5b;
    border: 0.24cqw solid #635582;
    box-shadow: 0 0.38cqw #120f29;
    border-radius: 0.6cqw;
    color: #ede8ff;
}
kbd {
    padding: 0.1cqw 1cqw;
    font: 700 2.5cqw monospace;
}
footer button {
    width: 6cqw;
    height: 5.6cqw;
}
button:disabled {
    opacity: 0.55;
    cursor: default;
}
.mobile {
    display: none;
}
@media (pointer: coarse), (max-width: 600px) {
    .desktop,
    small {
        display: none;
    }
    .mobile {
        display: block;
    }
    footer {
        height: 14cqw;
        font-size: 3cqw;
    }
    footer button {
        width: 11cqw;
        height: 10cqw;
    }
    footer svg {
        width: 5cqw;
        height: 5cqw;
    }
    .prompt button {
        font-size: 3.4cqw;
        padding: 3cqw 5cqw;
    }
    header {
        height: 15cqw;
        font-size: 2cqw;
    }
    b {
        font-size: 3.2cqw;
    }
}

.arcade {
    padding: 50px 0 14px;
}
section {
    width: min(94vw, 72svh, 740px);
}
aside {
    position: absolute;
    top: 0;
    width: 100%;
    text-align: center;
    background: #15112e;
    color: #ffdc80;
    font: 700 clamp(11px, 2vw, 14px)/36px 'Space Mono';
}
aside button {
    margin-left: 1em;
    text-decoration: underline;
    color: white;
}
.city {
    filter: hue-rotate(-45deg) brightness(0.7);
}
.island {
    filter: hue-rotate(275deg);
}
.prompt {
    top: 56%;
}
.prompt nav {
    display: grid;
    margin-top: 3cqw;
}
.prompt nav button,
dialog button {
    box-shadow: none;
    color: #bcecff;
    background: transparent;
    font: 700 max(14px, 2.6cqw) 'Space Mono';
    padding: 0.55cqw;
}
.prompt nav button:hover,
dialog button:hover,
dialog button[aria-pressed='true'] {
    color: #ffda59;
}
.overlay {
    top: 50%;
    background: #161430f5;
    padding: 4cqw;
    border: 2px solid #685790;
    min-width: 56%;
}
.overlay small {
    display: block;
    margin: 2cqw 0;
}
input {
    width: 12cqw;
    padding: 1cqw;
    text-transform: uppercase;
    border: 2px solid #8374b2;
    margin-right: 2cqw;
}
.hud {
    position: absolute;
    top: 3px;
    text-align: center;
    width: 100%;
    color: #ffdb66;
    pointer-events: none;
    font-size: 2cqw;
    animation: pulse 0.7s infinite alternate;
}
@keyframes pulse {
    to {
        opacity: 0.7;
    }
}
.effects {
    font: 700 max(11px, 1.8cqw) 'Space Mono';
    text-align: center;
    color: #ffda59;
    padding-top: 1cqw;
}
.effects span {
    background: linear-gradient(#54edb3, #54edb3) no-repeat left bottom;
    padding-bottom: 2px;
    margin-left: 1em;
    color: #afffed;
}
dialog {
    margin: auto;
    width: min(92vw, 480px);
    max-height: 84svh;
    background: #201a40;
    color: #eeeaff;
    padding: 24px;
    border: 3px solid #8777bf;
    font: 700 15px/1.6 'Space Mono';
}
dialog::backdrop {
    background: #08061ac9;
}
dialog form {
    float: right;
}
dialog h2 {
    font: 16px/2 'Press Start 2P';
    color: #ffda59;
    margin-bottom: 18px;
}
dialog h3 {
    margin-top: 18px;
    color: #ffa2b7;
}
dialog p {
    margin-top: 10px;
}
dialog button {
    font-size: 14px;
    padding: 5px;
}
.tabs {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
}
table {
    width: 100%;
    text-align: center;
    margin-top: 12px;
}
@media (max-width: 600px) {
    .prompt nav button {
        padding: 1cqw;
    }
    .prompt {
        top: 58%;
    }
    .overlay {
        top: 50%;
    }
}
</style>
