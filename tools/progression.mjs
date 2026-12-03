import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const path = process.argv[2] ?? new URL('../assets/game.js', import.meta.url);
const script = await readFile(path, 'utf8');
const split = script.indexOf(';(async () => {');
if (split < 0) throw new Error('Impossibile isolare il motore dal browser');
const core = script.slice(0, split);
const styles = { passivo: 0, regolare: 8, rapido: 4 };
const result = [];
for (const [style, tapEvery] of Object.entries(styles)) {
    for (const seed of [7, 42, 117]) {
        const sample = vm.runInNewContext(core + `
            let random = seed;
            Math.random = () => ((random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 4294967296);
            const saved = new Map();
            saveStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
            const sim = createSim(true);
            const milestones = {};
            for (let tick = 1; tick <= 12000; tick++) {
                step(sim, .05, 0, 0);
                if (tapEvery && tick % tapEvery === 0) tapSim(sim, 0, 0, 0, 0);
                if (tick % 5 !== 0) continue;
                const upgrade = cheapestUpgrade(sim.levels);
                if (upgrade && sim.gold >= upgrade.price && tryBuy(sim, upgrade.id)) {
                    const vein = veinIndex(sumLevels(sim.levels));
                    milestones.first ??= tick / 20;
                    if (vein >= 1) milestones.copper ??= tick / 20;
                    if (vein >= 2) milestones.iron ??= tick / 20;
                }
            }
            ({ ...milestones, levels: sumLevels(sim.levels), rocks: sim.stats.rocks,
               minerals: Object.keys(sim.collection ?? {}).length });
        `, { atob, btoa, seed, tapEvery });
        result.push({ style, seed, ...sample });
    }
}
console.table(result);
