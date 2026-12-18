import Phaser from 'phaser';
import { layout } from './levels';
export const buffs = [
    'Wide',
    'Multi',
    'Fire',
    'Magnet',
    'Shield',
    'Life',
    'Double',
    'Slow',
];
export const traps = [
    'Shrink',
    'Hyper',
    'Ghost',
    'Fragile',
    'Heavy',
    'Reinforce',
];
import { initial, multiplier, type State } from './gameState';
type Ball = { x: number; y: number; a: number; held: boolean };
type Brick = ReturnType<typeof layout>[number];
export function start(
    parent: HTMLElement,
    s: State,
    event: (name: string, value?: number) => void,
) {
    let paddle = 300,
        target = 300,
        width = 52,
        balls: Ball[] = [],
        blocks: Brick[] = [],
        drops: { x: number; y: number; name: string }[] = [],
        elapsed = 0,
        miss = false,
        last = 0,
        message = 0;
    const colors = [0xff526e, 0xff924c, 0xffda50, 0x55e798, 0x44cff8, 0xb389ff];
    const keys = new Set<string>();
    const particles: { x: number; y: number; t: number; v: number }[] = [];
    let audio: AudioContext | undefined;
    function beep(hz: number) {
        if (!s.sound || !audio) return;
        const o = audio.createOscillator(),
            gain = audio.createGain();
        o.type = 'square';
        o.frequency.value = hz;
        gain.gain.value = 0.04;
        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            audio.currentTime + 0.14,
        );
        o.connect(gain).connect(audio.destination);
        o.start();
        o.stop(audio.currentTime + 0.15);
    }

    function serve() {
        paddle = target = 300;
        balls = [{ x: 300, y: 412, a: 0.13, held: true }];
        s.mode = 'ready';
        s.held = true;
        s.combo = 0;
        s.effects = {};
        width = 52;
        drops = [];
        s.notice = '';
    }
    function level(n: number) {
        s.level = n;
        blocks = layout(n);
        elapsed = last = 0;
        miss = false;
        serve();
        event('save');
    }
    function pause() {
        if (s.mode === 'playing') s.mode = 'paused';
        else if (s.mode === 'paused') s.mode = 'playing';
    }
    function activate() {
        if (document.querySelector('dialog[open]')) return;
        if (s.sound && window.AudioContext) {
            audio ??= new AudioContext();
            void audio.resume();
        }
        if (s.mode === 'paused') {
            pause();
            return;
        }
        if (!['ready', 'playing'].includes(s.mode)) return;
        for (const b of balls)
            if (b.held) {
                b.held = false;
                if (b.a === 0)
                    b.a = Phaser.Math.Clamp((paddle - 300) / 220, -1.1, 1.1);
            }
        s.held = false;
        s.mode = 'playing';
        beep(520);
    }
    function begin(n = 1, score = 0, classic = true) {
        if (document.activeElement instanceof HTMLButtonElement)
            document.activeElement.blur();
        Object.assign(s, initial(), {
            score,
            classic,
            best: s.best,
            sound: s.sound,
        });
        level(n);
        event('start');
        activate();
    }
    function key(e: KeyboardEvent) {
        if (document.querySelector('dialog[open]')) return;
        if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
        if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code))
            e.preventDefault();
        keys.add(e.code);
        if (e.repeat) return;
        if (e.code === 'Space') {
            if (s.mode === 'menu') begin();
            else activate();
        }
        if (['Escape', 'KeyP'].includes(e.code)) pause();
    }
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const blur = () => {
        keys.clear();
        if (s.mode === 'playing') pause();
    };
    function move(e: PointerEvent) {
        if (e.pointerType === 'touch' && !e.buttons) return;
        const box = parent.getBoundingClientRect();
        target = ((e.clientX - box.left) * 600) / box.width;
    }
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    parent.addEventListener('pointermove', move);
    parent.addEventListener('pointerdown', activate);
    function award(points: number) {
        s.score += points;
        if (s.score > s.best) {
            if (!s.record) {
                s.record = true;
                event('record');
            }
            s.best = s.score;
            event('best');
        }
    }
    function pickup(name: string) {
        const f = s.effects;
        s.notice = name;
        message = 1.5;
        beep(traps.includes(name) ? 140 : 1040);
        if (buffs.includes(name)) event('pickup');
        switch (name) {
            case 'Life':
                s.lives = Math.min(5, s.lives + 1);
                break;
            case 'Multi':
                for (const a of [-0.65, 0.65])
                    if (balls.length < 9)
                        balls.push({ x: paddle, y: 411, a, held: false });
                break;
            case 'Fragile':
                delete f.Shield;
                break;
            case 'Reinforce':
                blocks
                    .filter((b) => b.kind === 'normal' && b.hp < 3)
                    .slice(0, 3)
                    .forEach((b) => {
                        b.hp++;
                        b.value += 100;
                    });
                break;
            default:
                f[name] =
                    name === 'Shield'
                        ? Infinity
                        : ['Wide', 'Double'].includes(name)
                          ? 15
                          : ['Magnet', 'Slow', 'Shrink'].includes(name)
                            ? 10
                            : 8;
        }
    }
    function damage(b: Brick) {
        if (b.kind === 'steel' || !blocks.includes(b) || --b.hp > 0) return;
        blocks.splice(blocks.indexOf(b), 1);
        for (let i = 0; i < 7; i++)
            particles.push({
                x: b.x + 26,
                y: b.y + 10,
                t: Math.random() * 0.12,
                v: Math.random() * 240 - 120,
            });
        s.hits++;
        s.combo++;
        s.peak = Math.max(s.peak, s.combo);
        award(b.value * multiplier(s.combo) * (s.effects.Double ? 2 : 1));
        const [good, bad] =
            s.level <= 3
                ? [0.2, 0]
                : s.level <= 10
                  ? [0.15, 0.03]
                  : s.level <= 20
                    ? [0.14, 0.05]
                    : s.level <= 30
                      ? [0.12, 0.07]
                      : [0.12, 0.08];
        const roll = Math.random(),
            pool =
                b.kind === 'mystery' || roll < good
                    ? buffs
                    : roll < good + bad
                      ? traps
                      : [];
        const name =
            b.kind === 'heart'
                ? 'Life'
                : pool[Math.floor(Math.random() * pool.length)];
        if (name) drops.push({ x: b.x + 26, y: b.y, name });
        if (b.kind === 'bomb')
            for (const near of [...blocks])
                if (
                    Math.abs(near.x - b.x) <= 56 &&
                    Math.abs(near.y - b.y) <= 25
                )
                    damage(near);
    }
    function step(dt: number) {
        if (s.mode === 'clear') {
            s.count -= dt;
            if (s.count <= 0) {
                level(s.level + 1);
                activate();
            }
            return;
        }
        if (!['ready', 'playing'].includes(s.mode)) return;
        const f = s.effects;
        width = f.Shrink ? 34 : f.Wide ? 78 : 52;
        const dir =
            Number(keys.has('ArrowRight') || keys.has('KeyD')) -
            Number(keys.has('ArrowLeft') || keys.has('KeyA'));
        if (dir) target = paddle + dir * 520 * dt;
        const limit = f.Heavy ? 265 * dt : 600;
        paddle = Phaser.Math.Clamp(
            paddle + Phaser.Math.Clamp(target - paddle, -limit, limit),
            width,
            600 - width,
        );
        if (s.mode === 'ready') {
            balls[0].x = paddle;
            return;
        }
        elapsed += dt;
        s.time += dt;
        if ((message -= dt) <= 0) s.notice = '';
        for (const k in f)
            if ((f[k] -= dt) <= 0) {
                delete f[k];
                if (k === 'Magnet') activate();
            }
        for (const d of [...drops]) {
            d.y += 145 * dt;
            if (
                d.y >= 410 &&
                d.y <= 441 &&
                Math.abs(d.x - paddle) < width + 10
            ) {
                pickup(d.name);
                drops.splice(drops.indexOf(d), 1);
            } else if (d.y > 475) drops.splice(drops.indexOf(d), 1);
        }
        const speed =
            Math.min(530, 302 + s.level * 6) *
            (f.Slow ? 0.75 : 1) *
            (f.Hyper ? 1.25 : 1);
        for (const b of [...balls]) {
            if (b.held) {
                b.x = paddle;
                continue;
            }
            const old = b.y,
                dx = Math.sin(b.a) * speed * dt;
            b.x += dx;
            b.y -= Math.cos(b.a) * speed * dt;
            if (b.x < 7 || b.x > 593) {
                b.x = Phaser.Math.Clamp(b.x, 7, 593);
                b.a = -b.a;
                beep(220);
            }
            if (b.y < 7) {
                b.y = 7;
                b.a = Math.PI - b.a;
                beep(230);
            }
            if (old <= 413 && b.y > 413 && Math.abs(b.x - paddle) < width + 7) {
                b.a = ((b.x - paddle) / (width + 7)) * 1.12;
                b.y = 412;
                s.combo = 0;
                beep(350);
                if (f.Magnet) {
                    b.a = 0;
                    b.held = s.held = true;
                }
            }
            if (b.y > 448 && f.Shield) {
                delete f.Shield;
                b.a = Math.PI - b.a;
            }
            if (b.y > 467) {
                balls.splice(balls.indexOf(b), 1);
                continue;
            }
            const hit = blocks.find(
                (t) =>
                    b.x > t.x - 7 &&
                    b.x < t.x + 59 &&
                    b.y > t.y - 7 &&
                    b.y < t.y + 28,
            );
            if (hit) {
                if (!f.Fire || hit.kind === 'steel') {
                    if (old <= hit.y - 7 || old >= hit.y + 28) {
                        b.y = old;
                        b.a = Math.PI - b.a;
                    } else {
                        b.x -= dx;
                        b.a = -b.a;
                    }
                } else hit.hp = 1;
                damage(hit);
                beep(860 - hit.row * 45);
            }
        }
        let left = 0;
        for (const block of blocks) if (block.kind !== 'steel') left++;
        if (!left) {
            s.bonus =
                1000 + (miss ? 0 : 500) + (s.level === 30 ? s.lives * 1000 : 0);
            award(s.bonus);
            if (s.level % 5 === 0) s.lives = Math.min(5, s.lives + 1);
            s.mode = 'clear';
            s.count = 2.2;
            event('clear', elapsed);
            beep(1180);
            return;
        }
        // Guided bonus balls introduce multiball and keep the opening boards short.
        const delay =
            s.level <= 3 ? 1.8 + s.level * 0.4 : s.level <= 7 ? 3.5 : 10;
        if ((left === 1 || s.level <= 7) && (last += dt) > delay) {
            last = 0;
            const targetBrick = blocks
                .filter((t) => t.kind !== 'steel')
                .sort((a, b) => b.y - a.y)[0];
            if (balls.length < 9)
                balls.push({
                    x: paddle,
                    y: 411,
                    a: Math.atan2(
                        targetBrick.x + 26 - paddle,
                        401 - targetBrick.y,
                    ),
                    held: false,
                });
            s.notice = left === 1 ? 'Last brick assist' : 'Bonus ball';
            message = 1.5;
        }
        if (!balls.length) {
            miss = true;
            beep(105);
            if (--s.lives) serve();
            else {
                s.mode = 'lost';
                event('end');
            }
        }
    }
    let ctx: CanvasRenderingContext2D, texture: Phaser.Textures.CanvasTexture;
    function draw(dt: number) {
        const c = ctx;
        c.clearRect(0, 0, 600, 460);
        function box(
            x: number,
            y: number,
            w: number,
            h: number,
            color: number,
        ) {
            c.fillStyle = '#' + color.toString(16).padStart(6, '0');
            c.fillRect(Math.round(x), Math.round(y), w, h);
        }
        function label(x: number, y: number, t: string) {
            c.fillStyle = '#180f38';
            c.font = 'bold 16px monospace';
            c.textAlign = 'center';
            c.fillText(t, x, y);
        }
        const palette: Record<string, number> = {
            gold: 0xffce33,
            bomb: 0xff7037,
            heart: 0xff80aa,
            mystery: 0x72ff82,
            steel: 0x9293b0,
        };
        const icons: Record<string, string> = {
            gold: '$',
            bomb: '*',
            heart: '\u2665',
            mystery: '?',
            steel: '===',
        };
        for (const b of blocks) {
            const { x, y, kind, hp } = b;
            box(x, y, 52, 21, palette[kind] ?? colors[b.row % 6]);
            c.globalAlpha = 0.5;
            box(x, y, 52, 3, 0xffffff);
            box(x + 5, y + 4, 7, 2, 0xffffff);
            box(x, y + 17, 52, 4, 0x241237);
            c.globalAlpha = 1;
            label(x + 26, y + 15, icons[kind] ?? (hp > 1 ? String(hp) : ''));
        }
        for (const p of [...particles]) {
            p.t += dt;
            box(
                p.x + p.v * p.t,
                p.y + 540 * p.t * p.t - 140 * p.t,
                4,
                4,
                0xffda58,
            );
            if (p.t > 0.5) particles.splice(particles.indexOf(p), 1);
        }
        for (const d of drops) {
            const trap = traps.includes(d.name);
            box(d.x - 23, d.y - 11, 46, 22, trap ? 0xff6479 : 0x54edb3);
            label(d.x, d.y + 5, (trap ? '-' : '+') + d.name.slice(0, 3));
        }
        if (s.effects.Shield) box(0, 454, 600, 4, 0x44ffff);
        c.globalAlpha = s.effects.Ghost ? 0.28 : 1;
        box(paddle - width, 420, width * 2, 14, 0x6386c5);
        box(paddle - width, 420, width * 2, 10, 0xb2edff);
        box(paddle - width, 420, width * 2, 4, 0xffffff);
        for (const x of [paddle - width, paddle + width - 14]) {
            box(x, 420, 14, 14, 0xff5279);
            box(x, 420, 14, 3, 0xffadbf);
        }
        c.globalAlpha = 1;
        for (const b of balls) {
            const color = s.effects.Fire ? 0xff8333 : 0xffffff;
            box(b.x - 7, b.y - 4, 14, 8, color);
            box(b.x - 4, b.y - 7, 8, 14, color);
            box(b.x - 5, b.y - 5, 10, 10, color);
        }
        texture.refresh();
    }
    blocks = layout(26).filter((b) => b.row < 4);
    const game = new Phaser.Game({
        parent,
        type: Phaser.CANVAS,
        width: 600,
        height: 460,
        transparent: true,
        pixelArt: true,
        audio: { noAudio: true },
        input: { keyboard: false, mouse: false, touch: false },
        scene: {
            create(this: Phaser.Scene) {
                texture = this.textures.createCanvas('field', 600, 460)!;
                ctx = texture.context;
                this.add.image(0, 0, 'field').setOrigin(0);
            },
            update(_time: number, delta: number) {
                const dt = Math.min(delta, 40) / 1000;
                for (let i = 0; i < 6; i++) step(dt / 6);
                draw(dt);
            },
        },
    });
    return {
        pause,
        activate,
        begin,
        menu() {
            s.mode = 'menu';
            blocks = layout(26).filter((b) => b.row < 4);
            balls = [];
            drops = [];
            s.effects = {};
            s.level = 1;
            s.lives = 3;
            s.score = 0;
            paddle = 300;
            width = 52;
        },
        destroy() {
            game.destroy(true);
            void audio?.close();
            window.removeEventListener('keydown', key);
            window.removeEventListener('keyup', up);
            window.removeEventListener('blur', blur);
            parent.removeEventListener('pointermove', move);
            parent.removeEventListener('pointerdown', activate);
        },
    };
}
