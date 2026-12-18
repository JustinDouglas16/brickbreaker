import Phaser from 'phaser';
export type State = {
    score: number;
    best: number;
    lives: number;
    level: number;
    mode: 'ready' | 'playing' | 'paused' | 'lost' | 'won' | 'clear';
    sound: boolean;
};
export function start(parent: HTMLElement, s: State) {
    let paddle = 300,
        x = 300,
        y = 412,
        vx = 0,
        vy = 0,
        speed = 0;
    let blocks: { x: number; y: number; row: number }[] = [];
    const colors = [0xff526e, 0xff924c, 0xffda50, 0x55e798, 0x44cff8, 0xb389ff];
    const keys = new Set<string>();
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
        paddle = x = 300;
        y = 412;
        s.mode = 'ready';
        speed = 300 + s.level * 26;
        vx = speed * 0.4;
        vy = -speed * Math.sqrt(0.84);
    }
    function level() {
        blocks = [];
        for (let r = 0; r < 6; r++)
            for (let i = 0; i < 10; i++) {
                const d = Math.abs(i - 4.5);
                if (
                    [
                        false,
                        (i + r) % 4 === 0,
                        d > r + 1,
                        d < Math.abs(r - 2.5),
                        (i + r) % 3 === 1,
                    ][s.level - 1]
                )
                    continue;
                blocks.push({ x: 22 + i * 56, y: 26 + r * 25, row: r });
            }
        serve();
    }
    level();
    function pause() {
        if (s.mode === 'playing') s.mode = 'paused';
        else if (s.mode === 'paused') s.mode = 'playing';
    }
    function activate() {
        if (s.sound && window.AudioContext) {
            audio ??= new AudioContext();
            void audio.resume();
        }
        if (s.mode === 'playing') return;
        if (s.mode === 'lost' || s.mode === 'won') {
            s.level = 1;
            s.score = 0;
            s.lives = 3;
            level();
        } else if (s.mode === 'clear') {
            s.level++;
            level();
        } else s.mode = 'playing';
        beep(540);
    }
    function key(e: KeyboardEvent) {
        if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
        if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code))
            e.preventDefault();
        keys.add(e.code);
        if (e.repeat) return;
        if (e.code === 'Space') activate();
        if (['Escape', 'KeyP'].includes(e.code)) pause();
    }
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const blur = () => {
        keys.clear();
        if (s.mode === 'playing') pause();
    };
    function move(e: PointerEvent) {
        if (
            (e.pointerType === 'touch' && !e.buttons) ||
            !['ready', 'playing'].includes(s.mode)
        )
            return;
        const box = parent.getBoundingClientRect();
        paddle = Phaser.Math.Clamp(
            ((e.clientX - box.left) * 600) / box.width,
            52,
            548,
        );
    }
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    parent.addEventListener('pointermove', move);
    parent.addEventListener('pointerdown', activate);
    const particles: {
        x: number;
        y: number;
        v: number;
        t: number;
        color: number;
    }[] = [];
    function step(dt: number) {
        if (!['ready', 'playing'].includes(s.mode)) return;
        const dir =
            Number(keys.has('ArrowRight') || keys.has('KeyD')) -
            Number(keys.has('ArrowLeft') || keys.has('KeyA'));
        paddle = Phaser.Math.Clamp(paddle + dir * 510 * dt, 52, 548);
        if (s.mode === 'ready') {
            x = paddle;
            return;
        }
        const oldY = y;
        x += vx * dt;
        y += vy * dt;
        if (x < 7 || x > 593) {
            vx *= -1;
            x = Phaser.Math.Clamp(x, 7, 593);
            beep(220);
        }
        if (y < 7) {
            vy = Math.abs(vy);
            y = 7;
            beep(220);
        }
        if (vy > 0 && oldY <= 413 && y >= 413 && Math.abs(paddle - x) < 58) {
            const angle = ((x - paddle) / 58) * 1.12;
            vx = Math.sin(angle) * speed;
            vy = -Math.cos(angle) * speed;
            y = 413;
            beep(360);
        }
        if (y > 467) {
            beep(105);
            if (--s.lives) serve();
            else s.mode = 'lost';
            return;
        }
        const index = blocks.findIndex(
            (b) => x > b.x - 7 && x < b.x + 59 && y > b.y - 7 && y < b.y + 28,
        );
        if (index < 0) return;
        const b = blocks.splice(index, 1)[0];
        if (oldY <= b.y - 7 || oldY >= b.y + 28) {
            vy *= -1;
            y = oldY;
        } else {
            x -= vx * dt;
            vx *= -1;
        }
        for (let i = 0; i < 10; i++)
            particles.push({
                x: b.x + 26,
                y: b.y + 10,
                v: Math.random() * 220 - 110,
                t: Math.random() * 0.15,
                color: colors[b.row],
            });
        beep(900 - b.row * 70);
        s.score += 10 * (6 - b.row);
        if (s.score > s.best) {
            s.best = s.score;
            try {
                localStorage.setItem('brick-best', String(s.best));
            } catch {}
        }
        if (!blocks.length) s.mode = s.level === 5 ? 'won' : 'clear';
    }
    let g: Phaser.GameObjects.Graphics;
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
                g = this.add.graphics();
            },
            update(_time: number, delta: number) {
                const dt = Math.min(delta, 40) / 1000;
                for (let i = 0; i < 6; i++) step(dt / 6);
                g.clear();
                function box(
                    a: number,
                    b: number,
                    w: number,
                    h: number,
                    color: number,
                    alpha = 1,
                ) {
                    g.fillStyle(color, alpha).fillRect(
                        Math.round(a),
                        Math.round(b),
                        w,
                        h,
                    );
                }
                for (const b of blocks) {
                    const { x: a, y: c, row } = b;
                    box(a, c, 52, 21, colors[row]);
                    box(a, c, 52, 3, 0xffffff, 0.46);
                    box(a, c, 3, 17, 0xffffff, 0.23);
                    box(a, c + 17, 52, 4, 0x240b43, 0.34);
                    box(a + 49, c, 3, 17, 0x240b43, 0.18);
                    box(a + 5, c + 4, 7, 2, 0xffffff, 0.5);
                }
                particles.forEach((p, i) => {
                    p.t += dt;
                    box(
                        p.x + p.v * p.t,
                        p.y + 480 * p.t * p.t - 130 * p.t,
                        4,
                        4,
                        p.color,
                    );
                    if (p.t > 0.5) particles.splice(i, 1);
                });
                box(paddle - 52, 420, 104, 14, 0x6386c5);
                box(paddle - 52, 420, 104, 10, 0xb2edff);
                box(paddle - 48, 420, 96, 4, 0xffffff);
                for (const a of [paddle - 52, paddle + 38]) {
                    box(a, 420, 14, 14, 0xdb345f);
                    box(a, 420, 14, 9, 0xff5679);
                    box(a, 420, 14, 3, 0xffadbf);
                }
                box(x - 7, y - 4, 14, 8, 0xffffff);
                box(x - 4, y - 7, 8, 14, 0xffffff);
                box(x - 5, y - 5, 10, 10, 0xffffff);
            },
        },
    });
    return {
        pause,
        activate,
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
