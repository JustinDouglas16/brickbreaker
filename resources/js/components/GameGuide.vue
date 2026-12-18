<script setup lang="ts">
import type { Directive } from 'vue';
import { buffs, traps, sprites } from '../sprites';
const bricks = [
    ['Normal', 'normal', 1, 'One hit. Worth 100 points.'],
    ['Reinforced', 'normal', 2, 'Two hits. Worth 200 points.'],
    ['Armored', 'normal', 3, 'Three hits. Worth 300 points.'],
    ['Gold', 'gold', 1, 'Worth 500 points.'],
    [
        'Explosive',
        'bomb',
        1,
        'Damages adjacent bricks and can trigger a chain reaction.',
    ],
    ['Mystery', 'mystery', 1, 'Drops a random power-up.'],
    ['Heart', 'heart', 1, 'Drops a life. Catch it to claim it.'],
    [
        'Steel',
        'steel',
        1,
        'Bounces the ball back. You can clear the level without breaking it.',
    ],
] as const;
const descriptions: Record<string, string> = {
    Wide: 'Widens the paddle by 50% for 15 seconds.',
    Multi: 'Launches two extra balls, up to nine in play.',
    Fire: 'Blasts through breakable bricks for 8 seconds.',
    Magnet: 'Catches balls for 10 seconds. Move to aim, then tap or press Space to release.',
    Shield: 'Saves one ball that slips past the paddle.',
    Life: 'Adds one life, up to five.',
    Double: 'Doubles brick points for 15 seconds.',
    Slow: 'Slows balls by 25% for 10 seconds.',
    Shrink: 'Narrows the paddle by about 35% for 10 seconds.',
    Hyper: 'Speeds balls up by 25% for 8 seconds.',
    Ghost: 'Makes the paddle faint for 8 seconds.',
    Fragile: 'Removes your shield immediately.',
    Heavy: 'Slows paddle movement for 8 seconds.',
    Reverse: 'Flips left and right for 8 seconds. Move right to steer left, or left to steer right.',
    Reinforce: 'Adds one hit and 100 points to up to three eligible bricks.',
};
const vSprite: Directive<HTMLCanvasElement, string | (typeof bricks)[number]> =
    {
        mounted(canvas, { value }) {
            const art = sprites(canvas.getContext('2d')!);
            if (typeof value === 'string')
                art.capsule({ x: 26, y: 11, name: value });
            else
                art.brick({
                    x: 0,
                    y: 0,
                    kind: value[1],
                    hp: value[2],
                    row: value[2] - 1,
                });
        },
    };
</script>
<template>
    <div class="guide">
        <p>
            Break every brick except steel. Hit the ball near the paddle edges
            for a sharper angle.
        </p>
        <details open>
            <summary>Controls</summary>
            <p>
                Move with the mouse, arrow keys, A/D or a finger drag. Tap,
                click or press Space to launch. Pause or resume with P, Escape
                or the pause button.
            </p>
        </details>
        <details>
            <summary>Bricks</summary>
            <div v-for="item in bricks" :key="item[0]">
                <canvas
                    v-sprite="item"
                    width="52"
                    height="22"
                    aria-hidden="true"
                />
                <p><strong>{{ item[0] }}</strong> {{ item[3] }}</p>
            </div>
            <p>
                Numbers show hits remaining. Special bricks are worth 100 points
                unless marked otherwise.
            </p>
        </details>
        <details v-for="group in [buffs, traps]" :key="group[0]">
            <summary>
                {{ group === buffs ? 'Power-ups' : 'Power-downs' }}
            </summary>
            <p>
                {{
                    group === buffs
                        ? 'Catch green capsules. Different bonuses combine. Repeat pickups refresh timed effects.'
                        : 'Dodge red capsules. They activate on contact with your paddle.'
                }}
            </p>
            <div v-for="name in group" :key="name">
                <canvas
                    v-sprite="name"
                    width="52"
                    height="22"
                    aria-hidden="true"
                />
                <p><strong>{{ name }}</strong> {{ descriptions[name] }}</p>
            </div>
        </details>
        <details>
            <summary>Scoring and combos</summary>
            <p>
                Break bricks between paddle returns to build a combo. The third
                brick earns 2× points, the sixth earns 3×, the tenth earns 4×
                and the fifteenth earns 5×.
            </p>
            <p>
                Clear a level for 1,000 points. Keep every life for 500 more.
                Finish level 30 for 1,000 per remaining life, then play endless
                levels.
            </p>
        </details>
        <details>
            <summary>Lives and continues</summary>
            <p>
                Start with three lives. Missing the last ball costs one. Earn a
                life every five levels, up to five. Losing a life or changing
                levels clears active effects.
            </p>
            <p>
                Classic starts at level one and qualifies for global rankings.
                Continue restores your saved level and score with three lives.
                Continued scores stay on this device.
            </p>
        </details>
    </div>
</template>
<style scoped>
.guide {
    font-size: 14px;
    line-height: 1.55;
}
details {
    border-top: 1px solid #54477b;
    padding: 5px 0;
}
summary {
    cursor: pointer;
    color: #ffda59;
    padding: 10px 0;
    font-size: 16px;
}
p {
    margin-bottom: 12px;
}
details div {
    display: flex;
    align-items: flex-start;
    gap: 14px;
}
canvas {
    flex: none;
    margin-top: 3px;
    image-rendering: pixelated;
}
strong {
    color: #bcecff;
    display: block;
}
</style>
