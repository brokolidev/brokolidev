import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { position, ballPosition, drawPitch } from '../../public/soccer/engine.js';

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

test('man-marking sequence uses the spare goalkeeper and a first-time set and return', () => {
    const t = catalog.tactics[0];
    assert.equal(t.tracks.filter(p => p.team === 0).length, 6);
    assert.equal(t.tracks.filter(p => p.team === 1).length, 6);
    assert.deepEqual(t.passes.map(p => [p.from, p.to]), [[0,1],[1,0],[0,1],[1,3],[3,4],[4,3],[3,'goal']]);
    for (const p of t.passes) {
        assert.deepEqual(p.a, position(t.tracks[p.from].keys, p.s));
        if (p.to !== 'goal') assert.deepEqual(p.b, position(t.tracks[p.to].keys, p.e));
    }
    assert.equal(t.passes[3].e, t.passes[4].s, 'M1 sets first time');
    assert.equal(t.passes[4].e, t.passes[5].s, 'M2 returns first time before pressure arrives');
    assert.ok(position(t.tracks[3].keys, 8.31)[0] > position(t.tracks[3].keys, 8.3)[0], 'M1 runs immediately');
    const gap = time => Math.hypot(...position(t.tracks[3].keys, time).map((v, i) => v - position(t.tracks[4].keys, time)[i]));
    assert.ok(gap(8.3) < gap(6.2), 'M2 offers close support');
});

test('every outfield player has a marker, with explicit transfers of pressure', () => {
    const t = catalog.tactics[0];
    const gap = (a, b, time) => Math.hypot(...position(t.tracks[a].keys, time).map((v, i) => v - position(t.tracks[b].keys, time)[i]));
    const initial = t.markings.filter(m => m.start === 0);
    assert.deepEqual(initial.map(m => m.attacker).sort(), [1,2,3,4,5]);
    assert.equal(new Set(initial.map(m => m.defender)).size, 5);
    for (const m of initial) assert.ok(gap(m.attacker, m.defender, 0) < 8);
    for (let time = 0; time <= t.duration; time += 0.05) {
        for (const [a, d] of [[2,9],[5,10],[4,11]]) assert.ok(gap(a,d,time) < 8, 'D2, ST and M2 keep their markers');
    }
    assert.ok(gap(7,0,5) < gap(7,1,5), '1 leaves D1 to press GK');
    assert.ok(gap(8,1,7.6) < gap(8,3,7.6), '2 leaves M1 to press D1');
    assert.ok(gap(8,3,7.6) > 12, 'M1 becomes available only after 2 commits');
    assert.ok(position(t.tracks[5].keys, 7.6)[1] > 50, 'ST stretches the pitch with 4 following');
});

test('moving passes avoid opponent markers at mobile and desktop sizes', () => {
    for (const tactic of catalog.tactics) for (const width of [300, 390, 900]) {
        const height = Math.max(250, width * 0.52);
        const markerRadius = width < 480 ? 9 : 12;
        const ballRadius = width < 480 ? 6 : 7;
        for (const pass of tactic.passes) for (let time = pass.s; time <= pass.e; time += 0.005) {
            const ball = ballPosition(tactic, time);
            for (const opponent of tactic.tracks.filter(p => p.team === 1)) {
                const player = position(opponent.keys, time);
                const clearance = Math.hypot((ball[0] - player[0]) * (width - 38) / 100, (ball[1] - player[1]) * (height - 32) / 64);
                assert.ok(clearance > markerRadius + ballRadius, `Pass overlaps ${opponent.name} at ${time}s, width ${width}`);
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
