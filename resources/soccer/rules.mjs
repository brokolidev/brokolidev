/**
 * Rules every tactic must follow, judged from where the players are rather than from what the simulated
 * defence happened to do. Each rule returns how far a play falls short (in metres or similar), so 0 means it holds.
 */
import { METRES } from './simulate.mjs';

export const RULES = {
    react: 0.2, // Seconds before a defender who reads the pass sets off.
    reach: 0.8, // Metres a defender can stretch.
    spare: 0.3, // Metres every defender must still be short of the ball.
    split: 4, // A pass may not go between two defenders who are both closer to it than this.
    lastSplit: 6, // The same for the last pass, where defenders are quickest to close the gap.
    turn: 3, // Room needed to receive with your back to goal and then play forward.
    second: 2.5, // The second-nearest defender must be at least this far from a receiver.
    finisher: 2.5, // Room for whoever receives the last pass.
    last: 1, // The last pass gets a wider margin than the others.
    pressed: 1.5, // Room a player needs to pick out a pass, unless it is first time.
    drive: 3.5, // No defender may stand this close to the path of a run with the ball.
    carry: 12, // Longest run with the ball.
};

const RED = [7, 8, 9, 10, 11];
const at = (t, i, time) => { const k = t.tracks[i].keys; return k[Math.max(0, Math.min(k.length - 1, Math.round(time * 10)))].slice(1); };
const ballAt = (t, time) => t.ball[Math.min(t.ball.length - 1, Math.round(time * 10))].slice(1);
const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * METRES;
const velocity = (t, i, time) => { const a = at(t, i, time - 0.1), b = at(t, i, time + 0.1); return [(b[0] - a[0]) * METRES / 0.2, (b[1] - a[1]) * METRES / 0.2]; };
const near = (t, player, time) => RED.map(i => metres(at(t, i, time), at(t, player, time))).sort((a, b) => a - b);

/** Metres by which the best-placed defender misses this pass if they read it and go straight for it. */
export function interception(t, pass) {
    const last = pass === t.passes.at(-2);
    let spare = 99, by;
    for (const i of last ? [6, ...RED] : RED) { // The goalkeeper can come for the last pass too.
        const p = at(t, i, pass.s), v = velocity(t, i, pass.s), end = at(t, pass.to, pass.e);
        // A marker behind the receiver is shielded from the ball by the receiver's body.
        // Around goal defenders come across the front, so there only one directly behind counts as shielded.
        const a = [pass.a[0] - end[0], pass.a[1] - end[1]];
        const facing = q => { const b = [q[0] - end[0], q[1] - end[1]]; return (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1); };
        const behind = last ? Math.max(facing(p), facing(at(t, i, pass.e))) < -0.3 : facing(at(t, i, pass.e)) < 0.2;
        for (let time = pass.s + 0.1; time <= pass.e + 1e-6; time += 0.1) {
            const ball = ballAt(t, time);
            if (behind && metres(ball, pass.b) < 1.5) break;
            // Assume the defender is balanced and ready: momentum may help them, but never excuses them.
            const run = Math.max(0, time - pass.s - RULES.react), gap = metres(p, ball);
            const toward = gap > 0.01 ? (v[0] * (ball[0] - p[0]) + v[1] * (ball[1] - p[1])) * METRES / gap : 0;
            const cover = 7 * run - (7 - Math.max(0, Math.min(7, toward))) * 1.1 * (1 - Math.exp(-run / 1.1));
            if (gap - cover - RULES.reach < spare) { spare = gap - cover - RULES.reach; by = t.tracks[i].name; }
        }
    }
    return { spare, by };
}

/** Metres from the lane to the nearest defender on its emptier side, as the pass is struck. */
export function corridor(t, pass) {
    const line = [pass.b[0] - pass.a[0], pass.b[1] - pass.a[1]], long = Math.hypot(...line), side = [99, 99];
    for (const i of RED) {
        const p = at(t, i, pass.s), q = [p[0] - pass.a[0], p[1] - pass.a[1]];
        const along = (q[0] * line[0] + q[1] * line[1]) / long ** 2, off = (q[0] * line[1] - q[1] * line[0]) / long * METRES;
        if (along > 0.1 && along < (pass === t.passes.at(-2) ? 1.1 : 0.95)) side[off > 0 ? 0 : 1] = Math.min(side[off > 0 ? 0 : 1], Math.abs(off));
    }
    return Math.max(...side);
}

/** Every broken rule in a baked tactic: [{ rule, pass, short, detail }]. */
export function review(t) {
    const broken = [], name = i => t.tracks[i]?.name ?? 'goal';
    const need = (rule, pass, value, minimum, detail = '') => { if (value < minimum) broken.push({ rule, pass: `${name(pass.from)}>${name(pass.to)}`, short: minimum - value, detail }); };
    t.passes.forEach((pass, n) => {
        if (pass.to === 'goal') return;
        const next = t.passes[n + 1], { spare, by } = interception(t, pass);
        need('lane', pass, spare, next.to === 'goal' ? RULES.last : RULES.spare, `${by} gets there`);
        need('split', pass, corridor(t, pass), next.to === 'goal' ? RULES.lastSplit : RULES.split);
        need('crowded', pass, Math.min(near(t, pass.to, pass.s)[1], near(t, pass.to, pass.e)[1]), RULES.second);
        const into = [pass.b[0] - pass.a[0], pass.b[1] - pass.a[1]];
        // Facing your own goal: the ball came from behind you, or you were running back to meet it.
        const facingBack = into[0] > 0.5 * Math.hypot(...into) || velocity(t, pass.to, pass.e)[0] < -1.5;
        // Going forward always means turning. Going square does too, unless it is a first-time set.
        const progress = next.to === 'goal' ? 99 : (next.b[0] - Math.min(next.a[0], pass.b[0])) * METRES;
        if (facingBack && (progress > 2.5 || (next.s > pass.e && progress > -1))) {
            // Someone already running at goal has only the defenders in front of them to worry about.
            const me = at(t, pass.to, pass.e), running = velocity(t, pass.to, pass.e)[0] > 2.5;
            const room = Math.min(...RED.map(i => at(t, i, pass.e)).filter(p => !running || p[0] > me[0] + 0.5).map(p => metres(p, me)));
            need('turn', pass, room, RULES.turn);
        }
        if (next.s > pass.e && next.to !== 'goal') {
            need('pressed', next, near(t, pass.to, next.s)[0], RULES.pressed);
            need('crowded', next, near(t, pass.to, next.s)[1], RULES.second);
        }
        if (next.to === 'goal') need('finisher', pass, Math.min(near(t, pass.to, pass.s)[0], near(t, pass.to, pass.e)[0]), RULES.finisher);
    });
    for (const p of t.possessions) {
        const from = at(t, p.player, p.start), to = at(t, p.player, p.end), line = [to[0] - from[0], to[1] - from[1]], long = Math.hypot(...line);
        if (p.start > 0 && p.player !== 0 && long * METRES > 4) for (const i of RED) {
            const d = at(t, i, p.start), q = [d[0] - from[0], d[1] - from[1]];
            const along = (q[0] * line[0] + q[1] * line[1]) / long ** 2, off = Math.abs(q[0] * line[1] - q[1] * line[0]) / long * METRES;
            if (along > 0.1 && along < 1 && off < RULES.drive) broken.push({ rule: 'drive', pass: name(p.player), short: RULES.drive - off, detail: `${name(i)} is in the way` });
        }
        let run = 0;
        for (let time = p.start; time < p.end - 0.05; time += 0.1) run += metres(at(t, p.player, time), at(t, p.player, time + 0.1));
        if (run > RULES.carry) broken.push({ rule: 'carry', pass: name(p.player), short: run - RULES.carry, detail: `${run.toFixed(1)} m` });
    }
    return broken;
}
