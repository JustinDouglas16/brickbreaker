export const initial = () => ({
    score: 0,
    best: 0,
    lives: 3,
    level: 1,
    sound: true,
    mode: 'menu',
    combo: 0,
    peak: 0,
    hits: 0,
    time: 0,
    bonus: 0,
    record: false,
    classic: true,
    held: false,
    effects: {} as Record<string, number>,
    notice: '',
    count: 0,
});
export type State = ReturnType<typeof initial>;
export function multiplier(combo: number) {
    return combo >= 15
        ? 5
        : combo >= 10
          ? 4
          : combo >= 6
            ? 3
            : combo >= 3
              ? 2
              : 1;
}
