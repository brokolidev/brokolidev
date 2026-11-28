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

test('the requested GK–M1–M2–ST–M1 sequence finishes with M1', () => {
    const t = catalog.tactics[0];
    assert.deepEqual(t.passes.map(p => [p.from, p.to]), [[0,1],[1,0],[0,3],[3,4],[4,5],[5,3],[3,'goal']]);
    for (const p of t.passes) {
        assert.deepEqual(p.a, position(t.tracks[p.from].keys, p.s));
        if (p.to !== 'goal') assert.deepEqual(p.b, position(t.tracks[p.to].keys, p.e));
    }
    assert.equal(t.passes[2].e, t.passes[3].s, 'M1 sets first time');
    for (const [index, time] of [[3,5.2],[4,6.1]]) {
        assert.ok(position(t.tracks[index].keys,time+.01)[0] > position(t.tracks[index].keys,time)[0], 'Run immediately after passing');
    }
    const gap = time => Math.hypot(...position(t.tracks[3].keys,time).map((v,i)=>v-position(t.tracks[4].keys,time)[i]));
    assert.ok(gap(5.2)<gap(3.4), 'M2 supports closer to M1');
    for(const i of [3,4]) assert.ok(position(t.tracks[i].keys,5.2)[0]<position(t.tracks[i].keys,3.4)[0], 'Both midfielders drop');
    assert.ok(position(t.tracks[4].keys,7.3)[0]>position(t.tracks[4].keys,6.1)[0]+8, 'M2 already running before ST receives');
    assert.ok(position(t.tracks[3].keys,9.6)[0]>position(t.tracks[8].keys,9.6)[0], 'M1 receives ahead of recovering marker');
    assert.deepEqual(position(t.tracks[3].keys,8.7),position(t.tracks[5].keys,0),'M1 runs through ST’s original position');
    for(const time of [8.5,9.6]) {
        const st=position(t.tracks[5].keys,time);
        assert.ok(position(t.tracks[3].keys,time)[1]>st[1],'M1 runs right of ST in the attacking direction');
        assert.ok(position(t.tracks[4].keys,time)[1]<st[1],'M2 crosses left of ST');
    }
});

test('all five players remain assigned a marker, including D2 and the running M2', () => {
    const t=catalog.tactics[0];
    assert.equal(t.tracks.filter(p=>p.team===0).length,6);
    assert.equal(t.tracks.filter(p=>p.team===1).length,6);
    assert.deepEqual(t.markings.map(m=>m.attacker).sort(),[1,2,3,4,5]);
    assert.equal(new Set(t.markings.map(m=>m.defender)).size,5);
    for(const m of t.markings){
        assert.equal(m.start,0);assert.equal(m.end,t.duration);
        const a=position(t.tracks[m.attacker].keys,0),d=position(t.tracks[m.defender].keys,0);
        assert.ok(Math.hypot(a[0]-d[0],a[1]-d[1])<8);
    }
    for(const time of [3.4,5.2,6.1]){
        const a=position(t.tracks[4].keys,time),d=position(t.tracks[11].keys,time);
        assert.ok(Math.hypot(a[0]-d[0],a[1]-d[1])<8,'5 follows M2 down');
    }
    assert.ok(position(t.tracks[11].keys,9.6)[0]>position(t.tracks[11].keys,6.5)[0]+20,'5 actively chases M2');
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

test('all tactics enforce 2-2-1 full man-marking, exact pass endpoints, realistic active defenders, and status tags', () => {
    assert.equal(catalog.tactics.length, 6);
    assert.equal(catalog.tactics[0].id, 'goalkeeper-return-wide-combination');
    assert.equal(catalog.tactics[0].status, 'completed');
    for (const tactic of catalog.tactics.slice(1)) {
        assert.equal(tactic.formation, '2-2-1');
        assert.equal(tactic.status, 'in-development');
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
            assert.deepEqual(p.a, position(tactic.tracks[p.from].keys, p.s), `${tactic.id}: pass start matches passer`);
            if (p.to !== 'goal') {
                assert.deepEqual(p.b, position(tactic.tracks[p.to].keys, p.e), `${tactic.id}: pass end matches receiver`);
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
