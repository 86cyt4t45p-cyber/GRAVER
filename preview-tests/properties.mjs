import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import fc from 'fast-check';

const html = await readFile('previews/graver-v0.7.26.html', 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(code);
const core = code.split(';(async () => {')[0];

function check(initial, actions) {
  return vm.runInNewContext(core + `
    let now = 1700000000000;
    Date.now = () => now;
    const memory = new Map();
    let fail = false;
    saveStorage = {
      getItem: key => memory.get(key) ?? null,
      setItem: (key, value) => {
        if (fail && key === SAVE_KEY) throw Error('Quota');
        memory.set(key, value);
      },
    };
    const previous = defaultSave();
    delete previous.contracts;
    previous.gold = initial.gold;
    previous.runGold = initial.gold;
    previous.stats.taps = 120;
    previous.stats.maxCombo = 2;
    previous.collection = Object.fromEntries(MINERALS.slice(0, 8).map(item => [item.id, 1]));
    memory.set(SAVE_KEY, JSON.stringify(previous));
    let sim = createSim(true);
    for (const action of actions) {
      now += 1000;
      const before = currentSave(sim);
      fail = action.fail;
      switch (action.kind) {
        case 'claim': {
          const id = CONTRACTS[action.index % CONTRACTS.length].id;
          const claimed = claimContract(sim, id);
          if ((!claimed && sim.gold !== before.gold) || claimed && (fail || before.contracts.claimed.includes(id)))
            throw Error('Riscossione duplicata o non atomica');
          break;
        }
        case 'shop':
          buyShopBoost(sim, SHOP_IDS[action.index % SHOP_IDS.length], now);
          break;
        case 'upgrade':
          tryBuy(sim, UPGRADE_IDS[action.index % UPGRADE_IDS.length]);
          break;
        case 'earn':
          earn(sim, initial.gain);
          break;
        case 'rebirth':
          rebirth(sim, 'steady');
          break;
        case 'reload':
          if (!fail && persist(sim)) {
            singleton = null;
            sim = createSim(true);
            if (sim.contracts.claimed.join() !== before.contracts.claimed.join()) throw Error('Premio perso riaprendo');
          }
          break;
      }
      const saved = currentSave(sim);
      const exported = decodeSave(encodeSave(saved));
      if (!validSave(saved) || !exported || sim.gold < 0 || sim.gold > GOLD_LIMIT ||
          sim.shards > SHARD_LIMIT || new Set(sim.contracts.claimed).size !== sim.contracts.claimed.length ||
          exported.contracts.claimed.join() !== sim.contracts.claimed.join())
        throw Error('Stato o salvataggio incoerente');
    }
    true;
  `, { atob, btoa, initial, actions });
}

fc.assert(fc.property(
  fc.record({ gold: fc.oneof(fc.integer({ min: 0, max: 1e8 }), fc.constant(1e299)),
              gain: fc.oneof(fc.integer({ min: 0, max: 1e8 }), fc.constant(1e300)) }),
  fc.array(fc.record({ kind: fc.constantFrom('claim','shop','upgrade','earn','rebirth','reload'),
                      index: fc.nat(30), fail: fc.boolean() }), { minLength: 4, maxLength: 14 }),
  (initial, actions) => assert.equal(check(initial, actions), true),
), { seed: 726, numRuns: 2500 });
console.log('2.500 sequenze generative completate');
