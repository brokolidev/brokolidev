/** Writes the simulated motion into public/soccer/tactics.json. Text in that file is edited by hand. */
import { readFileSync, writeFileSync } from 'node:fs';
import { choreography } from '../resources/soccer/choreography.mjs';
import { simulate } from '../resources/soccer/simulate.mjs';

export function bake(tactic, react) {
    const plan = choreography[tactic.id];
    const play = simulate(tactic.tracks.map(track => track.keys[0].slice(1)), plan,
        Object.fromEntries(tactic.markings.map(m => [m.defender - 6, m.attacker])), react);
    const timed = (items, refs) => {
        if (items.length !== refs.length) throw new Error(`${tactic.id}: ${items.length} texts for ${refs.length} times`);
        return items.map((item, i) => ({ ...item, time: play.when(refs[i]) }));
    };
    return {
        ...tactic,
        duration: play.duration,
        tracks: tactic.tracks.map((track, i) => ({ ...track, keys: play.tracks[i] })),
        ball: play.ball,
        passes: play.passes,
        possessions: play.possessions,
        stages: timed(tactic.stages, plan.stages),
        phases: timed(tactic.phases, plan.phases),
        trails: play.trails,
        markings: tactic.markings.map(m => ({ ...m, start: 0, end: play.duration })),
        ...(plan.scan && { scan: { ...tactic.scan, start: play.when(plan.scan[0]), end: play.when(plan.scan[1]) } }),
    };
}

if (import.meta.main ?? process.argv[1]?.endsWith('bake-soccer.mjs')) {
    const file = new URL('../public/soccer/tactics.json', import.meta.url);
    const catalog = JSON.parse(readFileSync(file));
    catalog.tactics = catalog.tactics.map(tactic => bake(tactic));
    // Keep coordinate lists on one line so the file stays small and diffs stay readable.
    const json = JSON.stringify(catalog, null, 1).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (_, list) => `[${list.replace(/\s+/g, '')}]`);
    writeFileSync(file, json + '\n');
}
