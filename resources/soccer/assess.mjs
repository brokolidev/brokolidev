/** Judges a baked play the way a coach would: did each pass get through, and was the finish worth it? */
import { METRES } from './simulate.mjs';

const at = (keys, time) => keys[Math.min(keys.length - 1, Math.round(time * 10))].slice(1);
const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * METRES;

export function assess(tactic) {
    const { tracks, ball, passes } = tactic;
    const red = [7, 8, 9, 10, 11];
    const report = passes.filter(p => p.to !== 'goal').map(pass => {
        let gap = 99, by;
        for (let t = pass.s; t <= pass.e + 0.001; t += 0.1) for (const i of red) {
            const d = metres(at(ball, t), at(tracks[i].keys, t));
            if (d < gap) { gap = d; by = tracks[i].name; }
        }
        const pressure = Math.min(...red.map(i => metres(at(tracks[pass.to].keys, pass.e), at(tracks[i].keys, pass.e))));
        return { pass: `${tracks[pass.from].name}>${tracks[pass.to].name}`, s: pass.s, e: pass.e, gap, by, pressure };
    });
    const shot = passes.at(-1), from = shot.a, line = [shot.b[0] - from[0], shot.b[1] - from[1]];
    // Distance of each outfield defender from the shot line at the moment of the strike.
    const lane = Math.min(...red.map(i => {
        const p = at(tracks[i].keys, shot.s), u = ((p[0] - from[0]) * line[0] + (p[1] - from[1]) * line[1]) / (line[0] ** 2 + line[1] ** 2);
        return u < 0 ? 99 : metres(p, [from[0] + line[0] * u, from[1] + line[1] * u]);
    }));
    const a = Math.atan2(39 - from[1], 100 - from[0]) - Math.atan2(25 - from[1], 100 - from[0]);
    const keeper = at(tracks[6].keys, shot.s), k = Math.max(0, Math.min(1, ((keeper[0] - from[0]) * line[0] + (keeper[1] - from[1]) * line[1]) / (line[0] ** 2 + line[1] ** 2)));
    return {
        passes: report,
        shot: {
            distance: metres(from, [100, 32]), angle: a * 180 / Math.PI, lane,
            keeper: metres(keeper, [from[0] + line[0] * k, from[1] + line[1] * k]),
            pressure: Math.min(...red.map(i => metres(from, at(tracks[i].keys, shot.s)))),
            // Teammates, goalkeeper included, already behind the ball if it is lost.
            behind: [0, 1, 2, 3, 4, 5].filter(i => at(tracks[i].keys, shot.s)[0] < from[0] - 15).length,
        },
    };
}
