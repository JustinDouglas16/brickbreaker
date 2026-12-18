<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import { Volume2, VolumeX, Pause, Play } from '@lucide/vue';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/space-mono/latin-700.css';
import { landscape } from '../landscape';
import type { State, start } from '../breaker';
const s = reactive<State>({
    score: 0,
    best: 0,
    level: 1,
    lives: 3,
    sound: true,
    mode: 'ready',
});
const sky = ref<HTMLCanvasElement>(),
    board = ref<HTMLElement>();
let game: ReturnType<typeof start> | undefined;
onMounted(async () => {
    landscape(sky.value!);
    try {
        s.best = Number(localStorage.getItem('brick-best')) || 0;
    } catch {}
    const module = await import('../breaker');
    if (board.value) game = module.start(board.value, s);
});
onUnmounted(() => game?.destroy());
const labels = {
    ready: 'LAUNCH',
    playing: '',
    paused: 'RESUME',
    lost: 'PLAY AGAIN',
    won: 'PLAY AGAIN',
    clear: 'NEXT LEVEL',
};
const titles = {
    ready: '',
    playing: '',
    paused: 'PAUSED',
    lost: 'GAME OVER',
    won: 'YOU WIN!',
    clear: 'LEVEL CLEAR',
};
</script>
<template>
    <Head title="Brick Breaker" />
    <main class="arcade">
        <canvas ref="sky" class="sky"></canvas>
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
                                v-for="i in 3"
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
                    <div v-if="s.mode !== 'playing'" class="prompt">
                        <p v-if="titles[s.mode]">{{ titles[s.mode] }}</p>
                        <button @click="game?.activate()">
                            <Play fill="currentColor" />{{ labels[s.mode] }}
                        </button>
                        <small v-if="s.mode === 'ready'">or press SPACE</small>
                    </div>
                </div>
                <footer>
                    <span class="desktop"
                        ><kbd>←</kbd> <kbd>→</kbd> or mouse to move</span
                    ><span class="mobile">Drag to move</span>
                    <button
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
</style>
