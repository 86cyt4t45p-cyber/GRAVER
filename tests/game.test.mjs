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

test('Il museo ricostruisce solo i ritrovamenti registrati nei vecchi salvataggi', () => {
    run(`
        const previous = defaultSave();
        delete previous.collection;
        previous.stats.rocks = 180;
        previous.stats.etherRocks = 5;
        previous.stats.abyssPrisms = 2;
        previous.stats.solarGeodes = 1;
        const migrated = parseSave(JSON.stringify(previous));
        const collection = migrated.collection;
        if (collection.etherite !== 5 || collection.abyssPrism !== 2 ||
                collection.solarGeode !== 1 || Object.keys(collection).length !== 3)
            throw Error('Inventario storico ricostruito in modo errato');
        const cleaned = readCollection({ iron: 2.8, stone: -1, unknown: 10, layered: '10' }, {});
        if (cleaned.iron !== 2 || Object.keys(cleaned).length !== 1)
            throw Error('Campi della collezione non validi');
    `);
});

test('Il museo registra le varianti e sopravvive a rinascita ed esportazione', () => {
    run(`
        const sim = createSim(true);
        const rock = activeRock(sim);
        rock.type = IRON_VEIN;
        rock.variant = 'friable';
        shatter(sim, rock, 0, 0);
        const rock2 = activeRock(sim);
        rock2.type = ABYSS_VEIN;
        rock2.layered = true;
        shatter(sim, rock2, 0, 0);
        if (sim.collection.friable !== 1 || sim.collection.layered !== 1 ||
                sim.collection.iron || sim.collection.azurite)
            throw Error('Variante conteggiata nella categoria sbagliata');
        sim.runGold = REBIRTH_DIV;
        if (!rebirth(sim, 'steady')) throw Error('Rinascita non completata');
        const result = decodeSave(exportSave(sim));
        if (result.collection.friable !== 1 || result.collection.layered !== 1 || result.rebirths !== 1)
            throw Error('La collezione è stata persa');
    `);
});

test('Rendimento medio ponderato per durata e distribuzione reale', () => {
    run(`
        const sim = createSim(true);
        const stats = { dps: 1, rps: 1, value: 1, shardMul: 1, luckChance: 0, geodeMul: 1 };
        const expected = (.92 * ROCKS[0].gold + .08 * ROCKS[1].gold) /
            (.92 * ROCKS[0].hp + .08 * ROCKS[1].hp);
        if (Math.abs(theoreticalGps(sim, stats) - expected) > 1e-12)
            throw Error('Errore nella stima media');
        if (ROCK_DISTRIBUTIONS[SOLAR_VEIN].map(rock => rock.type).join() !==
                [ABYSS_PRISM, SOLAR_GEODE, SOLAR_VEIN - 1, SOLAR_VEIN].join())
            throw Error('Miscela solare incoerente con l’estrazione');
        for (const choices of ROCK_DISTRIBUTIONS) {
            if (Math.abs(choices.reduce((sum, item) => sum + item.weight, 0) - 1) > 1e-12)
                throw Error('Probabilità della vena non normalizzate');
        }
    `);
});


test('Le nuove abilità permanenti consumano gemme e restano dopo la rinascita', () => {
    run(`
        const previous = defaultSave();
        previous.shards = 15;
        previous.permanent = ['hand'];
        previous.runGold = 1e15;
        previous.levels.luck = 10;
        records.set(SAVE_KEY, JSON.stringify(previous));
        const sim = createSim(true);
        const base = theoreticalGps(sim);
        if (!buyPermanent(sim, 'combo') || !buyPermanent(sim, 'ore') || !buyPermanent(sim, 'geode'))
            throw Error('Acquisto di una nuova abilità rifiutato');
        if (buyPermanent(sim, 'geode') || shardsAvailable(sim) !== 3 || sim.gold !== previous.gold)
            throw Error('Costo in gemme o acquisto duplicato errato');
        if (theoreticalGps(sim) <= base * 1.12)
            throw Error('La produzione non include il bonus sulle geodi');
        const rock = activeRock(sim);
        rock.pos = 0.2;
        if (!tapSim(sim, 0, 0, 100, 100) || sim.comboT !== 1)
            throw Error('La combo non dura un secondo');
        if (decodeSave(exportSave(sim))?.permanent.length !== 4)
            throw Error('Le abilità non sono esportate');
        if (!rebirth(sim, 'steady') || loadSave().permanent.length !== 4)
            throw Error('Le abilità non sopravvivono alla rinascita');
    `);
});
