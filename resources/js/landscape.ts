export function landscape(canvas: HTMLCanvasElement, world = 0) {
    const w = (canvas.width = 480),
        h = (canvas.height = 300);
    const c = canvas.getContext('2d')!;
    let seed = 39;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function rect(x: number, y: number, a: number, b: number, color: string) {
        c.fillStyle = color;
        c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b));
    }
    const sky = c.createLinearGradient(0, 0, 0, h);
    [
        '#19173f',
        '#392675',
        '#7945ae',
        '#ed749e',
        '#ffb280',
        '#78468b',
        '#201c4c',
    ].forEach((s, i) => sky.addColorStop(i / 6, s));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
        const x = rand() * w,
            y = rand() * 142;
        rect(x, y, 1, 1, i % 3 ? '#ac91db' : '#fff5c8');
        if (i % 14 === 0) {
            rect(x - 1, y, 3, 1, '#ffeac9');
            rect(x, y - 1, 1, 3, '#ffeac9');
        }
    }
    for (let i = 0; i < 36; i++) {
        const x = rand() * w,
            y = 78 + rand() * 96;
        for (let j = 0; j < 12; j++)
            rect(x + rand() * 37, y - rand() * 6, rand() * 25, 2, '#ffabb54a');
        rect(x, y, 58, 1, '#ffcab860');
    }
    for (let y = -19; y <= 19; y++) {
        const r = Math.sqrt(361 - y * y);
        if (y < 6 || y % 4) rect(68 - r, 163 + y, 2 * r, 1, '#ffedab');
    }
    function ridge(base: number, amp: number, color: string, light: string) {
        let noise = 0,
            prev = 220;
        for (let x = 0; x < w; x++) {
            noise = noise * 0.94 + rand() * 3 - 1.5;
            const y = Math.floor(
                base +
                    amp *
                        (Math.sin(x * 0.044 + base) +
                            0.45 * Math.sin(x * 0.099) +
                            0.22 * Math.cos(x * 0.23)) +
                    noise,
            );
            rect(x, y, 1, 224 - y, color);
            if (y > prev) rect(x, y, 1, 2 + rand() * 4, light);
            prev = y;
        }
    }
    ridge(179, 15, '#a45390', '#db7294');
    ridge(192, 13, '#603b83', '#955397');
    ridge(210, 8, '#352962', '#51377a');
    for (let i = 0; i < 850; i++) {
        const x = rand() * w,
            y = 224 + rand() * 76;
        rect(
            x,
            y,
            rand() * 13,
            1,
            Math.abs(x - 68) < rand() * 45
                ? '#ffc29499'
                : i % 2
                  ? '#ffa6cc40'
                  : '#35236455',
        );
    }

    if (world === 1) {
        for (let x = 0; x < w; x += 17) {
            const y = Math.floor(110 + rand() * 85);
            rect(x, y, 16, 224 - y, '#151530');
            rect(x + 7, y - 12, 1, 12, '#121328');
            for (let j = y + 4; j < 220; j += 6)
                for (let i = x + 2; i < x + 15; i += 4)
                    if (rand() < 0.52)
                        rect(i, j, 2, 3, rand() < 0.4 ? '#ffd78f' : '#7dc5ef');
        }
        return;
    }
    if (world === 2) {
        for (const side of [1, -1]) {
            const base = side === 1 ? 12 : 468;
            for (let y = 0; y < 115; y++)
                rect(
                    base + side * 32 * (y / 115) ** 2,
                    290 - y,
                    5,
                    2,
                    '#211535',
                );
            for (let i = -3; i <= 3; i++)
                for (let t = 0; t < 42; t++)
                    rect(
                        base + side * (32 + i * t * 0.45),
                        175 - Math.sin(t * 0.075) * 22 + t * Math.abs(i) * 0.22,
                        5,
                        6,
                        '#211535',
                    );
            for (let x = 0; x < 135; x++)
                rect(base + side * (x - 14), 269 + x * 0.19, 2, 45, '#211535');
        }
        return;
    }
    for (let layer = 0; layer < 2; layer++)
        for (let x = 0; x < w; x++) {
            const d = Math.min(x, w - x),
                y = 223 + layer * 31 + d * 0.42 + Math.sin(x * 0.07) * 6;
            const ink = layer ? '#100f2b' : '#241c4c';
            rect(x, y, 1, 90, ink);
            if (rand() < 0.23) {
                const size =
                    (0.3 + rand()) *
                    (layer ? 85 : 48) *
                    Math.max(0.18, 1 - d / 150);
                for (let j = 0; j < size; j++) {
                    const r = Math.floor(
                        ((j % (size / 4)) * 0.55 + j * 0.13) *
                            (0.7 + rand() * 0.4),
                    );
                    rect(x - r, y - size + j, 2 * r + 1, 2, ink);
                }
            }
        }
}
