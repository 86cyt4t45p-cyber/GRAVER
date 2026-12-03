import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';

const game = await readFile(new URL('../assets/game.js', import.meta.url), 'utf8');
const split = game.indexOf(';(async () => {');
assert.ok(split > 0, 'Il test deve isolare la simulazione dal DOM');
new vm.Script(game);
const core = game.slice(0, split);
const storage = `
const records = new Map();
let denied = false;
saveStorage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => {
        if (denied && key === SAVE_KEY) throw Error('quota');
        records.set(key, value);
    },
};
`;

function run(script) {
    return vm.runInNewContext(core + storage + script, { atob, btoa });
}

test('L’acquisto modifica oro e livelli solo se viene salvato', () => {
    run(`
        const original = defaultSave();
        original.gold = 100;
        records.set(SAVE_KEY, JSON.stringify(original));
        const sim = createSim(true);
        const initialGold = sim.gold;
        denied = true;
        if (tryBuy(sim, 'power') || sim.gold !== initialGold || sim.levels.power !== 0)
            throw Error('Acquisto applicato dopo un errore');
        denied = false;
        if (!tryBuy(sim, 'power')) throw Error('Acquisto rifiutato');
        const result = loadSave();
        if (result.gold !== initialGold - 14 || result.levels.power !== 1)
            throw Error('Acquisto non persistito');
        records.set(SAVE_KEY, JSON.stringify(original));
        if (tryBuy(sim, 'power') || !saveStatus.conflict || sim.levels.power !== 1)
            throw Error('Scrittura concorrente sovrascritta');
    `);
});

test('Salvataggi precedenti, backup e limite di importazione', () => {
    run(`
        const previous = defaultSave();
        previous.gold = 1234;
        records.set(SAVE_KEY, 'danneggiato');
        records.set(BACKUP_KEY, JSON.stringify(previous));
        const result = loadSave();
        if (result.gold !== 1234 || saveStatus.recoveredFrom !== BACKUP_KEY)
            throw Error('Backup non recuperato');
        if (decodeSave(encodeSave(previous))?.gold !== 1234)
            throw Error('Formato precedente non importato');
        if (decodeSave('A'.repeat(65537)) !== null)
            throw Error('Importazione oltre il limite');
    `);
});

test('Guadagni offline entro il limite e senza doppio accredito', () => {
    run(`
        const sim = createSim(true);
        const now = 1000000000;
        sim.lastSeen = now - 48 * 3600000;
        const away = applyOffline(sim, now);
        if (away.seconds !== OFFLINE_CAP || !(away.gold > 0))
            throw Error('Limite dei guadagni offline errato');
        if (applyOffline(sim, now).gold !== 0 || applyOffline(sim, now - 1000).gold !== 0)
            throw Error('Intervallo negativo o duplicato accreditato');
    `);
});

test('Il primo acquisto avviene rapidamente anche senza toccare', () => {
    const first = run(`
        Math.random = () => .5;
        const sim = createSim(true);
        let first = 0;
        for (let tick = 1; tick <= 400; tick++) {
            step(sim, .05, 0, 0);
            if (sim.gold >= costOf('power', 0) && tryBuy(sim, 'power')) {
                first = tick / 20;
                break;
            }
        }
        first;
    `);
    assert.ok(first > 0 && first <= 20, 'Primo acquisto oltre 20 secondi');
});
