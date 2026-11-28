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

test('wide combination retains the agreed receiving and running sequence', () => {
    const tactic = catalog.tactics.find(item => item.id === 'goalkeeper-return-wide-combination');
    assert.equal(tactic.tracks.filter(p => p.team === 0).length, 6);
    assert.equal(tactic.tracks.filter(p => p.team === 1).length, 6);
    assert.equal(tactic.passes[2].e, tactic.passes[3].s, 'M1 must play first time');
    const m1 = tactic.tracks.find(p => p.team === 0 && p.name === 'M1');
    const m2 = tactic.tracks.find(p => p.team === 0 && p.name === 'M2');
    const st = tactic.tracks.find(p => p.team === 0 && p.name === 'ST');
    assert.ok(position(m1.keys, 5.01)[0] > position(m1.keys, 5)[0], 'M1 runs immediately');
    const distance = t => Math.hypot(...position(m1.keys, t).map((v, i) => v - position(m2.keys, t)[i]));
    assert.ok(distance(5) < distance(4.4), 'M2 supports closer');
    assert.ok(position(st.keys, 5.55)[1] > 50, 'ST pulls wide');
    assert.deepEqual(tactic.passes[4].b, position(st.keys, tactic.passes[4].e), 'Pass to ST feet');
    assert.deepEqual(tactic.passes[5].b, position(m1.keys, tactic.passes[5].e), 'ST finds M1');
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
