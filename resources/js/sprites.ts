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
    'Reverse',
    'Reinforce',
];
const colors = [0xff526e, 0xff924c, 0xffda50, 0x55e798, 0x44cff8, 0xb389ff];
export function sprites(c: CanvasRenderingContext2D) {
    function box(x: number, y: number, w: number, h: number, color: number) {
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

    function brick(b: {
        x: number;
        y: number;
        kind: string;
        hp: number;
        row: number;
    }) {
        const { x, y, kind, hp } = b;
        box(x, y, 52, 21, palette[kind] ?? colors[b.row % 6]);
        c.globalAlpha = 0.5;
        box(x, y, 52, 3, 0xffffff);
        box(x + 5, y + 4, 7, 2, 0xffffff);
        box(x, y + 17, 52, 4, 0x241237);
        c.globalAlpha = 1;
        label(x + 26, y + 15, icons[kind] ?? (hp > 1 ? String(hp) : ''));
    }
    function capsule(d: { name: string; x: number; y: number }) {
        const trap = traps.includes(d.name);
        box(d.x - 23, d.y - 11, 46, 22, trap ? 0xff6479 : 0x54edb3);
        label(d.x, d.y + 5, (trap ? '-' : '+') + d.name.slice(0, 3));
    }
    return { box, brick, capsule };
}
