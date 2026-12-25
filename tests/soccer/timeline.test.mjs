import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, position, ballPosition, drawPitch } from '../../public/soccer/engine.js';
import { bake } from '../../scripts/bake-soccer.mjs';
import { assess } from '../../resources/soccer/assess.mjs';
import { review } from '../../resources/soccer/rules.mjs';
import { METRES } from '../../resources/soccer/simulate.mjs';

const catalog = JSON.parse(readFileSync(new URL('../../public/soccer/tactics.json', import.meta.url)));

test('catalog entries have unique, link-safe IDs and complete timelines', () => {
    assert.equal(catalog.version, 1);
    assert.ok(catalog.tactics.length);
    assert.equal(new Set(catalog.tactics.map(item => item.id)).size, catalog.tactics.length);
    for (const tactic of catalog.tactics) {
        assert.match(tactic.id, /^[a-z0-9-]+$/);
        for (const field of ['title', 'summary', 'format', 'formation', 'category', 'overview']) {
            assert.ok(tactic[field]);
        }
        assert.equal(tactic.stages[0].time, 0);
        assert.equal(tactic.phases[0].time, 0);
        for (const track of tactic.tracks) {
            assert.equal(track.keys[0][0], 0);
            assert.ok(track.keys.at(-1)[0] >= tactic.duration);
            track.keys.forEach((key, index) => {
                assert.ok(key.every(Number.isFinite));
                if (index) assert.ok(key[0] > track.keys[index - 1][0]);
            });
        }
        const intervals = [...tactic.passes.map(p => [p.s, p.e]), ...tactic.possessions.map(p => [p.start, p.end])].sort((a, b) => a[0] - b[0]);
        assert.equal(intervals[0][0], 0);
        for (let i = 1; i < intervals.length; i++) assert.equal(intervals[i][0], intervals[i - 1][1]);
        for (const time of intervals.flat()) {
            const before = ballPosition(tactic, Math.max(0, time - 0.00001));
            const after = ballPosition(tactic, time + 0.00001);
            assert.ok(Math.hypot(before[0] - after[0], before[1] - after[1]) < 0.01, `Ball jump at ${time}s`);
        }
    }
});

const at = (tactic, player, time) => position(tactic.tracks[player].keys, time);
const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * METRES;

test('the requested GK–M1–M2–ST–M1 sequence finishes with M1', () => {
    const t = catalog.tactics[0];
    assert.deepEqual(t.passes.map(p => [p.from, p.to]), [[0,1],[1,0],[0,3],[3,4],[4,5],[5,3],[3,'goal']]);
    const [, back, intoM1, set, intoST, release, shot] = t.passes;
    assert.equal(intoM1.e, set.s, 'M1 sets first time');
    for (const [player, pass] of [[3, set], [4, intoST]]) {
        assert.ok(at(t, player, pass.s + 1.5)[0] > at(t, player, pass.s)[0] + 1, 'Run right after passing');
    }
    assert.ok(metres(at(t, 3, set.s), at(t, 4, set.s)) < metres(at(t, 3, back.e), at(t, 4, back.e)), 'M2 supports closer to M1');
    for (const i of [3, 4]) assert.ok(at(t, i, set.s)[0] < at(t, i, back.e)[0] - 5, 'Both midfielders drop');
    assert.ok(at(t, 3, release.e)[0] > at(t, 8, release.e)[0], 'M1 receives ahead of recovering marker');
    const start = at(t, 5, 0);
    assert.ok(Math.min(...t.tracks[3].keys.filter(k => k[0] > set.s).map(k => metres(k.slice(1), start))) < 2, 'M1 runs through ST’s original position');
    const st = at(t, 5, shot.s);
    assert.ok(at(t, 3, shot.s)[1] > st[1], 'M1 runs right of ST in the attacking direction');
    assert.ok(at(t, 4, shot.s)[1] < st[1], 'M2 crosses left of ST');
});

test('motion is baked from the choreography', () => {
    for (const tactic of catalog.tactics) assert.deepEqual(JSON.parse(JSON.stringify(bake(tactic))), tactic, `${tactic.id}: run npm run bake:soccer`);
});

test('players never exceed human speed or acceleration', () => {
    for (const tactic of catalog.tactics) for (const track of tactic.tracks) {
        let before = [0, 0];
        track.keys.slice(1).forEach((key, i) => {
            const last = track.keys[i], dt = key[0] - last[0];
            const v = [1, 2].map(n => (key[n] - last[n]) * METRES / dt);
            const label = `${tactic.id}: ${track.name} at ${key[0]}s`;
            assert.ok(Math.hypot(...v) < 7.7, `${label} runs too fast`);
            // 5.5 m/s² plus the rounding of stored coordinates.
            assert.ok(Math.hypot(v[0] - before[0], v[1] - before[1]) / dt < 6.8, `${label} changes speed too abruptly`);
            before = v;
        });
    }
});

test('passes and shots travel at realistic speeds and slow down', () => {
    for (const tactic of catalog.tactics) for (const pass of tactic.passes) {
        const middle = (pass.s + pass.e) / 2;
        const speed = metres(pass.a, pass.b) / (pass.e - pass.s);
        const label = `${tactic.id}: pass at ${pass.s}s`;
        if (pass.to === 'goal') assert.ok(speed > 14 && speed < 25, label);
        else {
            assert.ok(speed > 4 && speed < 15, `${label} averages ${speed}`);
            assert.ok(metres(pass.a, ballPosition(tactic, middle)) > metres(ballPosition(tactic, middle), pass.b), `${label} decelerates`);
        }
    }
});

test('plays beat defenders who react on their own, whether quickly or slowly', () => {
    for (const tactic of catalog.tactics) for (const react of [0.2, 0.25, 0.3, 0.35, 0.4]) {
        const { passes, shot } = assess(bake(tactic, react));
        const label = `${tactic.id} with ${react}s reactions`;
        for (const pass of passes) assert.ok(pass.gap > 0.8, `${label}: ${pass.by} cuts out ${pass.pass} at ${pass.s}s`);
        assert.ok(shot.distance < 12 && shot.angle > 30, `${label}: poor shooting position`);
        assert.ok(shot.lane > 0.8, `${label}: shot is blocked`);
        assert.ok(shot.pressure > 1.5, `${label}: shooter is under pressure`);
        assert.ok(shot.behind >= 3, `${label}: open to a counter-attack`);
    }
});

test('every tactic follows the shared rules, however quickly the defence reacts', () => {
    for (const tactic of catalog.tactics) for (const react of [0.2, 0.25, 0.3, 0.35, 0.4]) {
        const broken = review(bake(tactic, react)).map(b => `${b.rule} ${b.pass} (${b.short.toFixed(2)} short) ${b.detail}`);
        assert.deepEqual(broken, [], `${tactic.id} at ${react}s`);
    }
});

test('nobody leaves the pitch', () => {
    for (const { id, tracks } of catalog.tactics) for (const { name, keys } of tracks) for (const [time, x, y] of keys) {
        assert.ok(x > 0 && x < 100 && y > 0 && y < 64, `${id}: ${name} is off the pitch at ${time}s`);
    }
});

/** Outfield defenders' distances to a player, nearest first. */
const markers = (t, player, time) => [7, 8, 9, 10, 11].map(i => metres(at(t, i, time), at(t, player, time))).sort((a, b) => a - b);

test('the final pass never goes to a double-marked player', () => {
    for (const t of catalog.tactics) {
        const last = t.passes.at(-2);
        for (const time of [last.s, last.e]) assert.ok(markers(t, last.to, time)[1] > 2.5, `${t.id}: two defenders on the receiver at ${time}s`);
    }
});

test('the switch reaches D1 facing forward, not with a defender on his back', () => {
    const t = catalog.tactics.find(item => item.id === 'overload-switch-weakside-isolation');
    for (const react of [0.2, 0.25, 0.3, 0.35, 0.4]) {
        const played = bake(t, react), pass = played.passes.find(p => p.from === 0 && p.to === 1);
        assert.ok(markers(played, 1, pass.e)[0] > 3.5, `D1 is marked tightly (reaction ${react})`);
        assert.ok((pass.b[0] - pass.a[0]) * METRES < 3, 'the ball comes across D1, not from behind the play');
    }
});

test('the switch play finds its finisher in space', () => {
    const t = catalog.tactics.find(item => item.id === 'overload-switch-weakside-isolation');
    for (const react of [0.2, 0.25, 0.3, 0.35, 0.4]) {
        const played = bake(t, react), last = played.passes.at(-2);
        for (const time of [last.s, last.e]) assert.ok(markers(played, last.to, time)[0] > 2.5, `receiver is marked at ${time}s (reaction ${react})`);
        // Seen from the passer, no defender may be standing in the lane when the ball is played.
        const line = [last.b[0] - last.a[0], last.b[1] - last.a[1]];
        for (const i of [7, 8, 9, 10, 11]) {
            const p = at(played, i, last.s), u = ((p[0] - last.a[0]) * line[0] + (p[1] - last.a[1]) * line[1]) / (line[0] ** 2 + line[1] ** 2);
            if (u > 0.05 && u < 1.1) assert.ok(metres(p, [last.a[0] + line[0] * u, last.a[1] + line[1] * u]) > 1.8, `lane is blocked (reaction ${react})`);
        }
        assert.ok(assess(played).shot.keeper > 2, 'the shot is not straight at the goalkeeper');
    }
});

test('the switch play frees its finisher by passing, not dribbling', () => {
    const t = catalog.tactics.find(item => item.id === 'overload-switch-weakside-isolation');
    const shot = t.passes.at(-1);
    assert.ok(assess(t).shot.pressure > 2.5, 'finisher is unmarked');
    for (const back of [1, 2]) assert.ok(at(t, back, shot.s)[0] < 50, 'defenders stay behind the play');
    for (const p of t.possessions) assert.ok(metres(at(t, p.player, p.start), at(t, p.player, p.end)) < 12, 'nobody carries the ball far');
});

test('players do not run through each other', () => {
    for (const tactic of catalog.tactics) for (const [frame, [time]] of tactic.tracks[0].keys.entries()) {
        for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
            const gap = metres(tactic.tracks[i].keys[frame].slice(1), tactic.tracks[j].keys[frame].slice(1));
            assert.ok(gap > 0.7, `${tactic.id}: ${i} and ${j} overlap at ${time}s`);
        }
    }
});

test('all tactics enforce 2-2-1 full man-marking, exact pass endpoints, realistic active defenders, and status tags', () => {
    assert.equal(catalog.tactics.length, 6);
    assert.equal(catalog.tactics[0].id, 'goalkeeper-return-wide-combination');
    assert.equal(catalog.tactics[0].status, 'completed');
    for (const tactic of catalog.tactics.slice(1)) {
        assert.equal(tactic.formation, '2-2-1');
        assert.ok(['completed', 'in-development'].includes(tactic.status));
        // Verify every opponent outfield defender & GK moves dynamically rather than standing frozen
        for (const opp of tactic.tracks.filter(p => p.team === 1)) {
            assert.ok(opp.keys.length >= 15, `${tactic.id}: opponent ${opp.name} has fluid continuous motion keyframes`);
            let totalDist = 0;
            for (let i = 1; i < opp.keys.length; i++) {
                totalDist += Math.hypot(opp.keys[i][1] - opp.keys[i - 1][1], opp.keys[i][2] - opp.keys[i - 1][2]);
            }
            assert.ok(totalDist > 8, `${tactic.id}: opponent ${opp.name} actively shifts and tracks play`);
        }
    }
    for (const tactic of catalog.tactics) {
        assert.equal(tactic.tracks.filter(p => p.team === 0).length, 6);
        assert.equal(tactic.tracks.filter(p => p.team === 1).length, 6);
        assert.deepEqual(tactic.markings.map(m => m.attacker).sort(), [1, 2, 3, 4, 5]);
        assert.equal(new Set(tactic.markings.map(m => m.defender)).size, 5);
        for (const m of tactic.markings) {
            assert.equal(m.start, 0);
            assert.equal(m.end, tactic.duration);
            const a = position(tactic.tracks[m.attacker].keys, 0);
            const d = position(tactic.tracks[m.defender].keys, 0);
            assert.ok(Math.hypot(a[0] - d[0], a[1] - d[1]) < 8, `${tactic.id}: initial marking distance`);
        }
        for (const p of tactic.passes) {
            assert.ok(metres(p.a, position(tactic.tracks[p.from].keys, p.s)) < 1.1, `${tactic.id}: pass start matches passer`);
            if (p.to !== 'goal') {
                assert.ok(metres(p.b, position(tactic.tracks[p.to].keys, p.e)) < 1.1, `${tactic.id}: pass end matches receiver`);
            }
        }
    }
});

test('Canvas renders timeline stages and previews without an SVG dependency', () => {
    const context = new Proxy({}, { get: (target, key) => target[key] ?? (() => {}), set: (target, key, value) => (target[key] = value, true) });
    for (const width of [300, 900]) for (const tactic of catalog.tactics) {
        const canvas = { clientWidth: width, style: {}, getContext: () => context };
        for (const stage of tactic.stages) drawPitch(canvas, tactic, stage.time);
        drawPitch(canvas, tactic, 0, { thumbnail: true });
        assert.ok(canvas.width > 0 && canvas.height > 0);
    }
});

test('playback never moves before the start or past the end', () => {
    assert.equal(advance(0, -0.008, 1, 10), 0, 'first frame stamped before the click');
    assert.equal(advance(1, 0.05, 2, 10), 1.1);
    assert.equal(advance(1, 5, 1, 10), 1.1, 'a stalled tab does not skip ahead');
    assert.equal(advance(9.99, 0.1, 1, 10), 10);
});
