/**
 * Turns a short choreography (who runs where, who passes when) into motion that people and a
 * rolling ball can actually produce. Distances are pitch units; speeds are metres per second.
 */
export const METRES = 0.55; // One pitch unit. The 100 x 64 pitch is 55 x 35 m.
export const DT = 0.02;
export const FRAME = 0.1;
export const LIMITS = { topSpeed: 7.5, launch: 5.5, turn: 5, roll: 2 };
const SUB = Math.round(FRAME / DT);
const GOAL = [100, 32];

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = v => Math.hypot(v[0], v[1]);
const unit = v => { const l = len(v); return l > 1e-6 ? [v[0] / l, v[1] / l] : [0, 0]; };
const clip = (v, max) => { const l = len(v); return l > max ? [v[0] * max / l, v[1] * max / l] : v; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, n = 2) => Number(v.toFixed(n));

/** Moves a body toward a desired velocity (m/s) within human acceleration limits. */
function step(body, wanted) {
    const speed = len(body.v);
    let dv = clip(sub(wanted, body.v), LIMITS.turn * DT);
    const heading = speed > 0.3 ? unit(body.v) : unit(wanted);
    const gain = dv[0] * heading[0] + dv[1] * heading[1];
    // The faster someone already runs, the less they can still accelerate.
    const most = LIMITS.launch * Math.max(0, 1 - speed / (LIMITS.topSpeed + 0.5)) * DT;
    if (gain > most) dv = add(dv, heading, most - gain);
    body.v = clip(add(body.v, dv), LIMITS.topSpeed);
    body.p = add(body.p, body.v, DT / METRES);
}

/** Velocity that reaches a point and brakes in time to stop there. */
function arrive(body, target, speed, brake = 3.2) {
    const gap = sub(target, body.p), metres = len(gap) * METRES;
    if (metres < 0.05) return [0, 0];
    const v = Math.min(speed, Math.sqrt(2 * brake * metres), metres / 0.25);
    return unit(gap).map(n => n * v);
}

function stepRunner(body) {
    if (!body.path?.length) return step(body, [0, 0]);
    // Round off intermediate points instead of stopping on them.
    while (body.path.length > 1 && len(sub(body.path[0], body.p)) * METRES < 1.6) body.path = body.path.slice(1);
    const wanted = body.path.length > 1
        ? unit(sub(body.path[0], body.p)).map(n => n * body.speed)
        : arrive(body, body.path[0], body.speed);
    step(body, wanted);
}

const copy = body => ({ ...body, p: [...body.p], v: [...body.v] });
/** Where a player meets the ball: in front when running, toward the pass when set. */
function contact(body, from) {
    const direction = len(body.v) > 3 ? unit(body.v) : unit(sub(from, body.p));
    return add(body.p, direction, 1.1);
}

function simulateAttack(starts, plan) {
    const bodies = starts.map(p => ({ p: [...p], v: [0, 0] }));
    const runs = plan.runs.map(([player, event, delay, speed, ...path]) => ({ player, event, delay, speed, path }));
    const events = { start: 0 };
    const history = [];
    const passes = [];
    let next = 0, holding = 0, received = 0, flight = null, end = Infinity;
    const due = (run, i, now, map) => run.event in map && Math.round((map[run.event] + run.delay) / DT) === i;
    const command = (body, player, i, map) => {
        for (const run of runs) if (run.player === player && due(run, i, 0, map)) { body.path = run.path; body.speed = run.speed; }
    };
    for (let i = 0; i * DT <= end + 1e-9; i++) {
        const now = round(i * DT);
        if (i % SUB === 0) {
            if (flight && now >= flight.e - 1e-9) {
                events[`e${next - 1}`] = now;
                if (flight.to === 'goal') end = round(now + 1.6, 1);
                holding = flight.to; received = now; flight = null;
            }
            const pass = plan.passes[next];
            if (!flight && pass && now >= round(received + pass.hold, 1) - 1e-9 && (pass.reach === undefined || bodies[pass.from].p[0] >= pass.reach)) {
                if (pass.from !== holding) throw new Error(`Pass ${next}: ${pass.from} does not have the ball`);
                const previous = passes.at(-1);
                const shot = pass.to === 'goal';
                const oneTouch = previous && now === previous.e;
                const from = bodies[pass.from];
                const target = shot ? pass.target : bodies[pass.to].p;
                const a = oneTouch ? previous.b : add(from.p, unit(sub(target, from.p)), 1.1);
                const map = { ...events, [`s${next}`]: now };
                let b, e;
                const ghost = shot ? null : copy(bodies[pass.to]);
                for (let k = 1; k <= 40; k++) {
                    const t = k * FRAME;
                    if (ghost) for (let j = 0; j < SUB; j++) { command(ghost, pass.to, i + (k - 1) * SUB + j, map); stepRunner(ghost); }
                    b = shot ? target : contact(ghost, a);
                    const decel = shot ? 1 : LIMITS.roll;
                    const v0 = (len(sub(b, a)) * METRES + decel * t * t / 2) / t;
                    if (v0 <= pass.speed && t >= (pass.lead ?? 0)) { flight = { s: now, e: round(now + t, 1), from: pass.from, to: pass.to, a: a.map(n => round(n)), b: b.map(n => round(n)), v: v0, decel }; break; }
                }
                if (!flight) throw new Error(`Pass ${next} never arrives`);
                passes.push(flight); events[`s${next}`] = now; next++;
            }
        }
        bodies.forEach((body, player) => command(body, player, i, events));
        history.push(bodies.map(body => ({ p: [...body.p], v: [...body.v] })));
        bodies.forEach(stepRunner);
        if (now > 40) throw new Error('Play never ends');
    }
    return { history, passes, events, duration: end };
}

/** Ball position at every step: rolling and slowing during passes, touched ahead while dribbling. */
function simulateBall(attack) {
    const { history, passes, duration } = attack;
    const ball = [];
    for (let i = 0; i < history.length; i++) {
        const t = i * DT;
        const pass = passes.find(p => t >= p.s - 1e-9 && t < p.e - 1e-9);
        if (pass) {
            const u = t - pass.s, total = len(sub(pass.b, pass.a)) * METRES;
            ball.push(add(pass.a, sub(pass.b, pass.a), (pass.v * u - pass.decel * u * u / 2) / total));
            continue;
        }
        const last = passes.findLast(p => p.e <= t + 1e-9), next = passes.find(p => p.s > t);
        if (!next) { ball.push(add(last.b, [0.7, 0], Math.min(1, t - last.e))); continue; }
        const start = last ? last.e : 0, hold = next.s - start, u = clamp((t - start) / hold, 0, 1);
        const body = history[i][next.from];
        const inPoint = last ? sub(last.b, history[Math.round(start / DT)][next.from].p) : [1.1, 0];
        const outPoint = sub(next.a, history[Math.round(next.s / DT)][next.from].p);
        const speed = len(body.v);
        // Short touches: the ball leaves the foot and the player catches up with it.
        const touch = 1.1 + 0.09 * speed * (1 - Math.cos((t - start) * Math.PI * 2 / 0.7));
        const carry = speed > 1 ? unit(body.v).map(n => n * touch) : inPoint;
        const inside = clamp((t - start) / Math.min(0.3, hold / 2), 0, 1), outside = clamp((next.s - t) / Math.min(0.3, hold / 2), 0, 1);
        const blend = u < 0.5 ? add(inPoint, sub(carry, inPoint), inside) : add(outPoint, sub(carry, outPoint), outside);
        ball.push(add(body.p, blend));
    }
    return ball;
}

function simulateDefence(starts, plan, attack, ball, marks) {
    const { history, passes, events } = attack;
    const bodies = starts.map(p => ({ p: [...p], v: [0, 0] }));
    const out = [];
    const shot = passes.at(-1);
    const at = ([event, delay = 0]) => events[event] + delay;
    const jobs = (plan.defence || []).map(job => ({ ...job, from: at(job.from), until: at(job.until) }));
    for (let i = 0; i < history.length; i++) {
        const t = i * DT;
        out.push(bodies.map(body => ({ p: [...body.p], v: [...body.v] })));
        bodies.forEach((body, d) => {
            if (d === 0) {
                // Goalkeeper: stay between ball and goal, then react to the shot.
                if (t >= shot.s + 0.25) return step(body, t < shot.e + 0.1 ? unit(sub([98.5, shot.b[1]], body.p)).map(n => n * 4.5) : [0, 0]);
                const seen = ball[Math.max(0, i - 10)], away = len(sub(seen, GOAL)) * METRES;
                const spot = add(GOAL, unit(sub(seen, GOAL)), clamp(1.2 + away * 0.12, 1.5, 4) / METRES);
                return step(body, arrive(body, spot, 4));
            }
            const job = jobs.find(j => j.defender === d && t >= j.from && t < j.until);
            const delay = job?.delay ?? 0.3; // Seeing a movement and reacting to it takes time.
            const seen = Math.max(0, i - Math.round(delay / DT));
            const man = history[seen][job?.mark ?? marks[d]], watched = ball[seen];
            let target, speed = 7.2;
            if (job?.to) { target = job.to; speed = job.speed ?? 4; }
            else {
                const metres = len(sub(watched, man.p)) * METRES;
                const gap = job?.gap ?? plan.gap?.[d] ?? clamp(1.7 + (metres - 6) * 0.13, 1.7, 3.6);
                const goalSide = unit(sub(GOAL, man.p));
                target = add(add(man.p, man.v, 0.3 / METRES), goalSide, gap / METRES);
                // Away from the ball, shade toward it to help cover the middle.
                target = add(target, clip(sub(watched, man.p), 1), clamp((metres - 8) * 0.25, 0, 4));
                if (job?.shade) target = add(target, job.shade);
                speed = job?.speed ?? clamp(len(man.v) + 1.8, 3, 7.2);
            }
            let wanted = arrive(body, target, speed);
            for (const other of [...history[i], ...out[i].filter((_, n) => n !== d)]) {
                // Look 0.7 s ahead and step around people instead of running through them.
                const off = sub(body.p, other.p).map(n => n * METRES), drift = sub(body.v, other.v);
                const soon = clamp(-(off[0] * drift[0] + off[1] * drift[1]) / Math.max(0.01, len(drift) ** 2), 0, 0.7);
                const closest = add(off, drift, soon), metres = len(closest);
                if (metres < 1.5) wanted = add(wanted, unit(metres > 0.2 ? closest : off), (1.5 - metres) * 7);
            }
            step(body, wanted);
        });
    }
    return out;
}

/** marks[n] is the attacker that defender n (6 + n in the track list) follows. */
export function simulate(starts, plan, marks) {
    const attack = simulateAttack(starts.slice(0, 6), plan);
    const ball = simulateBall(attack);
    const defence = simulateDefence(starts.slice(6), plan, attack, ball, marks);
    const frames = [];
    for (let i = 0; i < ball.length; i += SUB) frames.push(i);
    const bake = pick => frames.map(i => [round(i * DT, 1), ...pick(i).map(n => round(n))]);
    const when = ([event, delay = 0]) => {
        if (!(event in attack.events)) throw new Error(`Unknown event ${event}`);
        return round(clamp(attack.events[event] + delay, 0, attack.duration), 1);
    };
    const tracks = starts.map((_, n) => bake(i => (n < 6 ? attack.history[i][n] : defence[i][n - 6]).p));
    const passes = attack.passes.map(({ s, e, from, to, a, b }) => ({ s, e, from, to, a, b }));
    const possessions = [];
    passes.forEach((pass, i) => {
        const start = i ? passes[i - 1].e : 0;
        if (pass.s > start) possessions.push({ start, end: pass.s, player: pass.from });
    });
    const trails = plan.trails.map(([player, from, until]) => {
        const start = when(from), end = when(until);
        return { start, end, player, points: tracks[player].filter(k => k[0] >= start && k[0] <= end).filter((_, i, all) => i % 4 === 0 || i === all.length - 1).map(k => k.slice(1)) };
    });
    return { duration: attack.duration, events: attack.events, tracks, ball: bake(i => ball[i]), passes, possessions, trails, when };
}
