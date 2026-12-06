// 1. Bilanciamento · costanti, potenziamenti, rocce e vene
const UPGRADE_IDS = ["power", "speed", "size", "value", "luck"];
const MIN_CYCLE = 0.28;
const OFFLINE_EFF = 0.62;
const OFFLINE_CAP = 12 * 3600;
const LUCK_MAX = 0.35;
const GEODE_BASE = 3;
const GEODE_PER_LEVEL = 0.25;
const TAP_COOLDOWN = 0.15;
const TAP_ADVANCE = 0.045;
const TAP_GOLD = 0.02;
const ABILITIES = {
    multitap: { vein: 1, cost: 550, duration: 8, cooldown: 60, multiplier: 10 },
    fire: { vein: 2, cost: 5000, duration: 12, cooldown: 75, multiplier: 2.5 },
};
const ABILITY_IDS = Object.keys(ABILITIES);
const PERMANENT_ABILITIES = {
    hand: { name: "Mano esperta", description: "+10% oro dai tocchi", cost: 1, multiplier: 1.10 },
    wheel: { name: "Macina rinforzata", description: "+10% danno della ruota", cost: 2, multiplier: 1.10 },
    night: { name: "Turno di notte", description: "+15% oro in assenza", cost: 3, multiplier: 1.15 },
    combo: { name: "Ritmo costante", description: "La combo dura 1 s invece di 0,8 s", cost: 2, multiplier: 1.25 },
    ore: { name: "Crivello di precisione", description: "+12% oro quando frantumi una roccia", cost: 4, multiplier: 1.12 },
    geode: { name: "Maestro delle geodi", description: "+20% oro dalle geodi frantumate", cost: 5, multiplier: 1.20 },
};
const PERMANENT_IDS = Object.keys(PERMANENT_ABILITIES);
const SHOP_BOOSTS = {
    rocks: { name: "Setaccio dorato", icon: "◆", label: "ROCCE", description: "+50% oro alla rottura", duration: 60, multiplier: 1.5, priceSeconds: 15, minimum: 20 },
    taps: { name: "Guanti del minatore", icon: "✦", label: "TOCCHI", description: "×2 oro per tocco", duration: 45, multiplier: 2, priceSeconds: 8, minimum: 15 },
    gold: { name: "Turno extra", icon: "✦", label: "ORO", description: "×2 oro da rocce e tocchi", duration: 30, multiplier: 2, priceSeconds: 20, minimum: 40 },
    wheel: { name: "Scatto della ruota", icon: "⚙", label: "VELOCITÀ", description: "×1,4 velocità di rottura", duration: 20, multiplier: 1.4, priceSeconds: 18, minimum: 35 },
    geologist: { name: "Geologo in visita", icon: "◇", label: "GEODI", description: "Raddoppia la probabilità di trovare una geode", duration: 25, multiplier: 2, priceSeconds: 18, minimum: 35 },
};
const SHOP_IDS = Object.keys(SHOP_BOOSTS);
const PERMANENT_STYLE = {
  hand: { icon: '✦', label: 'ORO' },
  wheel: { icon: '⚙', label: 'RUOTA' },
  night: { icon: '☾', label: 'OFFLINE' },
  combo: { icon: '↻', label: 'COMBO' },
  ore: { icon: '⛏', label: 'ROCCE' },
  geode: { icon: '◇', label: 'GEODI' },
};
function shardsAvailable(save) {
    return save.shards - save.permanent.reduce((spent, id) => spent + PERMANENT_ABILITIES[id].cost, 0);
}
function permanentMultiplier(sim, id) {
    return sim.permanent.includes(id) ? PERMANENT_ABILITIES[id].multiplier : 1;
}
const TAP_CRIT = 0.04;
const COMBO_STEP = 0.1;
const COMBO_MAX = 2;
const COMBO_WINDOW = 0.8;
const SHARD_BONUS = 0.1;
const SPECIALIZATIONS = ["none", "steady", "rare"];
function specialtyGold(kind, type, geodeMul = 1) {
    if (kind === "steady") return 1.15 * geodeMul;
    if (kind === "rare") return (type >= ABYSS_PRISM ? 2 : 1) * (1 + (geodeMul - 1) * 1.3);
    return geodeMul;
}
const SHARD_EXP = 0.7;
const REBIRTH_DIV = 20000;
const REBIRTH_EXP = 0.5;
const UPGRADES = {
    power: { base: 14, growth: 1.9, name: "Potenza", blurb: "Colpi più forti" },
    speed: { base: 19, growth: 1.9, name: "Velocità", blurb: "Ruota più rapida" },
    size: { base: 26, growth: 1.9, name: "Calibro", blurb: "Ruota più grande" },
    value: { base: 22, growth: 1.9, name: "Valore", blurb: "Più oro a pietra" },
    luck: { base: 120, growth: 1.9, name: "Fortuna", blurb: "Geodi più frequenti e ricchi" },
};
const ROCKS = [
    { hp: 12, gold: 4 },
    { hp: 50, gold: 24 },
    { hp: 200, gold: 130 },
    { hp: 760, gold: 680 },
    { hp: 2800, gold: 3400 },
    { hp: 10000, gold: 15500 },
    { hp: 36000, gold: 66000 },
    { hp: 125000, gold: 240000 },
    { hp: 430000, gold: 1050000 },
    { hp: 1500000, gold: 4500000 },
    { hp: 200000, gold: 650000 }, // Prisma abissale
    { hp: 650000, gold: 4200000 }, // Geode solare
];
const VEINS = [
    { name: "Pietra", vein: "Vena di pietra", machine: "Mulino arrugginito" },
    { name: "Rame", vein: "Vena di rame", machine: "Frantoio di rame" },
    { name: "Ferro", vein: "Vena di ferro", machine: "Impianto d’acciaio" },
    { name: "Oro", vein: "Vena d’oro", machine: "Macina dorata" },
    { name: "Cristallo", vein: "Vena di cristallo", machine: "Nucleo di cristallo" },
    { name: "Ossidiana", vein: "Vena di ossidiana", machine: "Forgia d’ossidiana" },
    { name: "Stellare", vein: "Vena stellare", machine: "Nucleo stellare" },
    { name: "Abisso", mineral: "azzurrite", vein: "Vena abissale", machine: "Frantoio abissale" },
    { name: "Sole", mineral: "eliolite", vein: "Vena solare", machine: "Forgia solare" },
    { name: "Etere", mineral: "eterite", vein: "Vena eterea", machine: "Nucleo etereo" },
];
const VEIN_AT = [0, 12, 32, 62, 100, 124, 150, 168, 180, 188];
const IRON_VEIN = 2;
const ROCK_VARIANTS = {
    friable: { name: "Friabile", hardness: 0.75, tapGold: 1.5, breakGold: 1, color: "#ffcb75" },
    armored: { name: "Corazzata", hardness: 1.65, tapGold: 1, breakGold: 1.65, color: "#b1d3ed" },
};
const FORK_FIRST = 3;
const FORK_INTERVAL = 12;
const FORK_WINDOW = 6;
const FORK_GEODE_REWARD = 1.9;
const ABYSS_VEIN = 7;
const LAYERED_CHANCE = 0.22;
const CORE_MIN_WINDOW = 0.8;
const ABYSS_PRISM = VEINS.length;
const ABYSS_PRISM_CHANCE = 0.05;
const SOLAR_VEIN = 8;
const ETHER_VEIN = 9;
const ETHER_GOAL_ROCKS = 100;
const ETHER_GOAL_ID = "etherRocks1";
const SOLAR_GEODE = ABYSS_PRISM + 1;
const SOLAR_GEODE_CHANCE = 0.04;
const SOLAR_GLOW_LEVEL = 184;
const MINERAL_TYPES = ["stone", "copper", "iron", "gold", "crystal", "obsidian",
    "stellar", "azurite", "heliolite", "etherite", "abyssPrism", "solarGeode"];
const MINERALS = [
    ...MINERAL_TYPES.map((id, type) => ({
        id, type, name: VEINS[type]?.mineral ?? VEINS[type]?.name ??
            (type === ABYSS_PRISM ? "Prisma abissale" : "Geode solare"),
        source: VEINS[type]?.vein ?? (type === ABYSS_PRISM ? "Vena abissale · Raro" : "Vena solare · Raro"),
    })),
    { id: "friable", type: IRON_VEIN, name: "Ferro friabile", source: "Bivio nella vena di ferro" },
    { id: "armored", type: IRON_VEIN, name: "Ferro corazzato", source: "Bivio nella vena di ferro" },
    { id: "layered", type: ABYSS_VEIN, name: "Azzurrite a due strati", source: "Vena abissale · Raro" },
];
const MINERAL_BY_ID = new Map(MINERALS.map(mineral => [mineral.id, mineral]));
function readCollection(raw, stats) {
    const historical = { etherite: stats?.etherRocks, abyssPrism: stats?.abyssPrisms,
        solarGeode: stats?.solarGeodes };
    const collection = {};
    for (const { id } of MINERALS) {
        const saved = raw && Object.hasOwn(raw, id) ? raw[id] : 0;
        const toCount = value => Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
        const total = Math.min(Number.MAX_SAFE_INTEGER, Math.max(toCount(saved), toCount(historical[id])));
        if (total) collection[id] = total;
    }
    return collection;
}
function recordMineral(sim, rock) {
    const variant = rock.layered ? "layered" : rock.variant;
    const mineral = MINERAL_BY_ID.get(variant) ?? MINERAL_BY_ID.get(MINERAL_TYPES[rock.type]);
    if (!mineral) return;
    const previous = sim.collection[mineral.id] ?? 0;
    sim.collection[mineral.id] = Math.min(Number.MAX_SAFE_INTEGER, previous + 1);
    if (!previous) notify(sim, "Nuovo minerale: " + mineral.name, 3.2);
}
const SOLAR_REWARD_LEVEL = 186;

// 2. Economia · costi, rendimento, rinascita e scelta delle rocce
function sumLevels(levels) {
    return levels.power + levels.speed + levels.size + levels.value + levels.luck;
}
function veinIndex(sum) {
    let i = 0;
    for (let k = 0; k < VEIN_AT.length; k++)
        if (sum >= VEIN_AT[k])
            i = k;
    return i;
}
function veinProgress(sum) {
    const i = veinIndex(sum);
    if (i >= VEIN_AT.length - 1)
        return 1;
    const a = VEIN_AT[i];
    const b = VEIN_AT[i + 1];
    return Math.min(1, Math.max(0, (sum - a) / (b - a)));
}
function costOf(id, level) {
    const u = UPGRADES[id];
    return Math.floor(u.base * Math.pow(u.growth, level));
}
function cheapestUpgrade(levels) {
    let cheapest = null;
    for (const id of UPGRADE_IDS) {
        if (levels[id] >= 999)
            continue;
        const price = costOf(id, levels[id]);
        if (!cheapest || price < cheapest.price)
            cheapest = { id, price };
    }
    return cheapest;
}
function bulkCost(id, level, n) {
    let c = 0;
    for (let i = 0; i < n; i++)
        c += costOf(id, level + i);
    return c;
}
/** Quanti livelli comprare: mode 1 o 10 = quantità fissa, 0 = massimo acquistabile (minimo 1 per mostrare un prezzo). */
function buyQty(id, level, gold, mode) {
    const cap = Math.max(0, 999 - level);
    if (cap <= 0)
        return 0;
    if (mode > 0)
        return Math.min(mode, cap);
    let n = 0;
    let c = 0;
    while (n < cap) {
        const next = costOf(id, level + n);
        if (c + next > gold)
            break;
        c += next;
        n++;
    }
    return Math.max(1, n);
}
function rebirthGain(runGold) {
    return Math.floor(Math.pow(Math.max(0, runGold) / REBIRTH_DIV, REBIRTH_EXP));
}
/** Conviene rinascere quando le gemme nuove pareggiano quelle già possedute (minimo 2). */
function rebirthWorth(runGold, shards) {
    return rebirthGain(runGold) >= Math.max(2, shards);
}
function shardBonus(shards) {
    return SHARD_BONUS * Math.pow(Math.max(0, shards), SHARD_EXP);
}
function machineStats(levels, shards, achBonus) {
    const dmg = 2.2 * Math.pow(1.12, levels.power) * Math.pow(1.045, levels.size);
    const rpsRaw = 0.46 * Math.pow(1.095, levels.speed);
    const rps = Math.min(3.6, rpsRaw);
    const virtualTeeth = 5 + levels.size * 0.5;
    const teeth = Math.min(14, 5 + Math.floor(levels.size * 0.5));
    const value = Math.pow(1.11, levels.value);
    const luckChance = LUCK_MAX * (1 - Math.pow(0.94, levels.luck));
    const geodeMul = GEODE_BASE + GEODE_PER_LEVEL * levels.luck;
    const luckMul = 1 + (geodeMul - 1) * luckChance;
    const dps = dmg * virtualTeeth * rpsRaw;
    const radius = Math.min(1.22, 0.94 + levels.size * 0.016);
    const shardMul = (1 + shardBonus(shards)) * (1 + achBonus);
    return { dmg, rps, rpsRaw, teeth, value, dps, radius, luckChance, geodeMul, luckMul, shardMul };
}
function statsOf(sim) {
    const stats = machineStats(sim.levels, sim.shards, sim.achBonus);
    const wheel = permanentMultiplier(sim, "wheel");
    const shopWheel = shopMultiplier(sim, "wheel");
    stats.dmg *= wheel * shopWheel;
    stats.dps *= wheel * shopWheel;
    return stats;
}
function rockCycle(rock, dps) {
    const hardness = ROCK_VARIANTS[rock.variant]?.hardness ?? 1;
    return Math.max(ROCKS[rock.type].hp * hardness / dps, MIN_CYCLE);
}
function overcrushFor(type, dps, hardness = 1) {
    const raw = ROCKS[type].hp * hardness / dps;
    return raw < MIN_CYCLE ? Math.pow(MIN_CYCLE / raw, 0.42) : 1;
}
// Le soglie cumulative descrivono sia l’estrazione reale sia la stima offline.
const ROCK_DISTRIBUTIONS = VEINS.map((_, vein) => {
    const choices = [];
    let used = 0;
    function add(type, cutoff) {
        if (cutoff <= used) return;
        choices.push({ type, cutoff, weight: cutoff - used });
        used = cutoff;
    }
    if (vein >= ABYSS_VEIN) add(ABYSS_PRISM, ABYSS_PRISM_CHANCE);
    if (vein === SOLAR_VEIN) add(SOLAR_GEODE, ABYSS_PRISM_CHANCE + SOLAR_GEODE_CHANCE);
    if (vein + 1 < ABYSS_VEIN) add(vein + 1, 0.08);
    if (vein > 0) add(vein - 1, 0.28);
    add(vein, 1);
    return choices;
});
const VARIANT_CHANCE = 0.20;
function theoreticalGps(sim, stats = statsOf(sim)) {
    const vein = veinIndex(sumLevels(sim.levels));
    const oreBonus = permanentMultiplier(sim, "ore");
    const geodeBonus = permanentMultiplier(sim, "geode");
    let expectedGold = 0;
    let expectedTime = 0;
    function accumulate(type, weight, variant, extraTime = 0) {
        const rock = ROCKS[type];
        const hardness = variant?.hardness ?? 1;
        const cycle = Math.max(rock.hp * hardness / stats.dps, MIN_CYCLE);
        const baseReward = specialtyGold(sim.specialization, type);
        const geodeReward = specialtyGold(sim.specialization, type, stats.geodeMul) * geodeBonus;
        const averageReward = baseReward + stats.luckChance * (geodeReward - baseReward);
        expectedGold += weight * rock.gold * stats.value * stats.shardMul * oreBonus *
            (variant?.breakGold ?? 1) * overcrushFor(type, stats.dps, hardness) * averageReward;
        expectedTime += weight * (cycle + extraTime);
    }
    for (const { type, weight } of ROCK_DISTRIBUTIONS[vein]) {
        if (vein === IRON_VEIN && type === IRON_VEIN) {
            accumulate(type, weight * VARIANT_CHANCE, ROCK_VARIANTS.friable);
            accumulate(type, weight * VARIANT_CHANCE, ROCK_VARIANTS.armored);
            accumulate(type, weight * (1 - 2 * VARIANT_CHANCE));
        } else {
            const coreTime = vein === ABYSS_VEIN && type === ABYSS_VEIN
                ? LAYERED_CHANCE * Math.max(CORE_MIN_WINDOW, 1 / stats.rps) : 0;
            accumulate(type, weight, null, coreTime);
        }
    }
    return expectedGold / expectedTime;
}
function rollVariant(sum, type) {
    if (type !== IRON_VEIN || veinIndex(sum) !== IRON_VEIN) return null;
    const roll = Math.random();
    if (roll < VARIANT_CHANCE) return "friable";
    if (roll < 2 * VARIANT_CHANCE) return "armored";
    return null;
}
function rollType(sum) {
    const roll = Math.random();
    return ROCK_DISTRIBUTIONS[veinIndex(sum)].find(choice => roll < choice.cutoff).type;
}

// 3. Formattazione · oro, rendimento e tempo trascorso
const SUFFIX = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
function short(v) {
    let x = v;
    let i = 0;
    while (x >= 999.5 && i < SUFFIX.length - 1) {
        x /= 1000;
        i++;
    }
    const digits = x < 10 ? 2 : x < 100 ? 1 : 0;
    return x.toLocaleString("it-IT", { minimumFractionDigits: 0, maximumFractionDigits: digits }) + SUFFIX[i];
}
const plain = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0 });
function formatGold(n) {
    if (!Number.isFinite(n))
        return "0";
    const v = Math.floor(Math.max(0, n));
    if (v < 10000)
        return plain.format(v);
    return short(v);
}
function formatRate(n) {
    if (!Number.isFinite(n) || n < 10) {
        return (Number.isFinite(n) ? n : 0).toLocaleString("it-IT", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
        });
    }
    return formatGold(n);
}
function formatGain(n) {
    if (n < 10) {
        const r = Math.round(n * 10) / 10;
        const text = Number.isInteger(r)
            ? String(r)
            : r.toLocaleString("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        return `+${text}`;
    }
    if (n < 100)
        return `+${Math.round(n)}`;
    return `+${formatGold(n)}`;
}
function formatAway(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    if (s < 60)
        return `${s} secondi`;
    const m = Math.floor(s / 60);
    if (m < 60)
        return m === 1 ? "1 minuto" : `${m} minuti`;
    const h = Math.floor(m / 60);
    const rm = m % 60;
    if (rm === 0)
        return h === 1 ? "1 ora" : `${h} ore`;
    return `${h} h ${rm} min`;
}

// 4. Obiettivi · statistiche, compatibilità e assegnazione dei bonus
function defaultStats() {
    return { rocks: 0, geodes: 0, taps: 0, crits: 0, maxCombo: 1, bestVein: 0, abyssPrisms: 0, solarGeodes: 0, solarReward: 0, etherRocks: 0 };
}
const count = (n) => n.toLocaleString("it-IT");
const FAMILIES = [
    { key: "rocks", names: ["Primi colpi", "Cava operosa", "Frantumatore", "Demolitore", "Terremoto"], needs: [25, 500, 5000, 50000, 500000], bonus: [0.02, 0.02, 0.03, 0.03, 0.05], desc: (n) => `Spacca ${count(n)} pietre` },
    { key: "geodes", names: ["Colpo fortunato", "Pioggia di geodi", "Cacciatore di geodi", "Re dei geodi"], needs: [10, 200, 3000, 30000], bonus: [0.02, 0.03, 0.03, 0.05], desc: (n) => `Ottieni ${count(n)} geodi` },
    { key: "taps", names: ["Mano veloce", "Dita d’acciaio", "Polpastrelli di fuoco", "Instancabile"], needs: [200, 3000, 30000, 200000], bonus: [0.02, 0.03, 0.03, 0.05], desc: (n) => `Tocca la ruota ${count(n)} volte` },
    { key: "crits", names: ["Occhio di falco", "Mira infallibile", "Colpo di grazia"], needs: [25, 500, 5000], bonus: [0.02, 0.03, 0.05], desc: (n) => `Metti a segno ${count(n)} colpi critici` },
    { key: "maxCombo", names: ["Ritmo perfetto"], needs: [COMBO_MAX], bonus: [0.02], desc: () => "Raggiungi la combo massima" },
    { key: "lifetime", names: ["Prima fortuna", "Miliardario", "Magnate", "Tycoon", "Leggenda"], needs: [1e6, 1e9, 1e12, 1e15, 1e18], bonus: [0.02, 0.03, 0.03, 0.05, 0.05], desc: (n) => `Guadagna ${formatGold(n)} d’oro in totale` },
    { key: "bestVein", names: ["Cercatore d’oro", "Occhi di cristallo", "Re dell’ossidiana", "Cuore della miniera"], needs: [3, 4, 5, 6], bonus: [0.02, 0.03, 0.03, 0.05], desc: (n) => `Raggiungi la vena ${["", "", "", "d’oro", "di cristallo", "di ossidiana", "stellare"][n]}` },
    { key: "abyssPrisms", names: ["Luce nell’abisso"], needs: [1], bonus: [0.05], desc: () => "Frantuma un prisma abissale" },
    { key: "solarGeodes", names: ["Sole in frantumi"], needs: [1], bonus: [0.03], desc: () => "Frantuma una Geode solare" },
    { key: "etherRocks", names: ["Maestro dell’Eterea"], needs: [ETHER_GOAL_ROCKS], bonus: [0], desc: (n) => `Frantuma ${n} rocce di eterite e sblocca l’alone della ruota` },
    { key: "rebirths", names: ["Rinascita", "Veterano", "Maestro del ciclo", "Eterno"], needs: [1, 5, 25, 100], bonus: [0.03, 0.03, 0.05, 0.05], desc: (n) => (n === 1 ? "Rinasci per la prima volta" : `Rinasci ${n} volte`) },
];
const GOALS = FAMILIES.flatMap((f) => f.needs.map((need, i) => ({ id: `${f.key}${i + 1}`, name: f.names[i], desc: f.desc(need), key: f.key, need, bonus: f.bonus[i] })));
/** Vecchi id (prima della versione a livelli) → nuovi id, per non perdere gli obiettivi già ottenuti. */
const LEGACY = {
    rocks25: "rocks1", rocks500: "rocks2", rocks5000: "rocks3", geodes10: "geodes1", geodes200: "geodes2",
    taps200: "taps1", taps3000: "taps2", crits25: "crits1", combo: "maxCombo1", gold1m: "lifetime1", gold1b: "lifetime2",
    vein3: "bestVein1", vein6: "bestVein4", rebirth1: "rebirths1", rebirth5: "rebirths2",
};
function knownGoals(ids) {
    return Array.from(new Set(ids.map((id) => LEGACY[id] ?? id))).filter((id) => GOALS.some((g) => g.id === id));
}
function goalBonus(ids) {
    return GOALS.filter((g) => ids.includes(g.id)).reduce((a, g) => a + g.bonus, 0);
}
function progressText(g, v) {
    if (g.key === "maxCombo")
        return `×${Math.min(v, g.need).toFixed(1).replace(".", ",")} / ×${g.need.toFixed(1).replace(".", ",")}`;
    if (g.key === "bestVein")
        return `vena ${Math.min(v, g.need)} / ${g.need}`;
    return `${formatGold(Math.min(v, g.need))} / ${formatGold(g.need)}`;
}
function goalViews(ctx, ach) {
    return GOALS.map((g) => ({
        id: g.id,
        name: g.name,
        desc: g.desc,
        bonus: Math.round(g.bonus * 100),
        done: ach.includes(g.id),
        text: progressText(g, ctx[g.key]),
    }));
}
function goalCtx(sim) {
    return { ...sim.stats, lifetime: sim.lifetime, rebirths: sim.rebirths };
}
function unlockGoal(sim, goal) {
    sim.ach.push(goal.id);
    sim.achBonus = goalBonus(sim.ach);
    const reward = goal.bonus ? `+${Math.round(goal.bonus * 100)}% oro permanente` : "alone della ruota sbloccato";
    notify(sim, `Obiettivo: ${goal.name} (${reward})`, 3.2);
}
function checkGoals(sim) {
    sim.stats.bestVein = Math.max(sim.stats.bestVein, veinIndex(sumLevels(sim.levels)));
    if (sim.bannerT > 0)
        return;
    if (sumLevels(sim.levels) >= SOLAR_REWARD_LEVEL && !sim.stats.solarReward) {
        const upgrade = cheapestUpgrade(sim.levels);
        if (upgrade) {
            earn(sim, upgrade.price);
            sim.stats.solarReward = 1;
            notify(sim, "Traguardo solare: " + formatGain(upgrade.price) + " oro", 3.2);
            return;
        }
    }
    const ctx = goalCtx(sim);
    for (const g of GOALS) {
        if (sim.ach.includes(g.id) || ctx[g.key] < g.need)
            continue;
        unlockGoal(sim, g);
        return;
    }
}

// 5. Salvataggi · validazione, copie, importazione ed esportazione
const SAVE_KEY = "graver-audio-test-save-v1";
function num(v, fallback, max = 1e300) {
    const n = typeof v === "number" ? v : Number(v);
    if (!Number.isFinite(n))
        return fallback;
    return Math.min(max, Math.max(0, n));
}
function readAbilities(data) {
    return Object.fromEntries(ABILITY_IDS.map(id => {
        const { duration, cooldown } = ABILITIES[id];
        const unlocked = data?.[id]?.unlocked === true;
        return [id, {
            unlocked,
            readyAt: unlocked ? num(data[id].readyAt, 0, Date.now() + (duration + cooldown) * 1000) : 0,
        }];
    }));
}
function readShopBoost(data, now = Date.now()) {
    if (!SHOP_IDS.includes(data?.id)) return null;
    const until = num(data.until, 0, now + SHOP_BOOSTS[data.id].duration * 1000);
    return until > now ? { id: data.id, until } : null;
}
function defaultSave() {
    return {
        version: 1,
        gold: 0,
        lifetime: 0,
        levels: { power: 0, speed: 0, size: 0, value: 0, luck: 0 },
        lastSeen: Date.now(),
        muted: false,
        shards: 0,
        rebirths: 0,
        runGold: 0,
        specialization: "none",
        abilities: readAbilities(),
        permanent: [],
        shopBoost: null,
        stats: defaultStats(),
        collection: {},
        ach: [],
    };
}
function sanitize(p) {
    return {
        version: 1,
        gold: num(p.gold, 0),
        lifetime: num(p.lifetime, 0),
        levels: {
            power: Math.floor(num(p.levels?.power, 0, 999)),
            speed: Math.floor(num(p.levels?.speed, 0, 999)),
            size: Math.floor(num(p.levels?.size, 0, 999)),
            value: Math.floor(num(p.levels?.value, 0, 999)),
            luck: Math.floor(num(p.levels?.luck, 0, 999)),
        },
        lastSeen: num(p.lastSeen, Date.now(), Date.now() + 1000),
        muted: Boolean(p.muted),
        shards: Math.floor(num(p.shards, 0, 1e15)),
        rebirths: Math.floor(num(p.rebirths, 0, 1e9)),
        runGold: num(p.runGold, 0),
        specialization: SPECIALIZATIONS.includes(p.specialization) ? p.specialization : "none",
        abilities: readAbilities(p.abilities),
        permanent: p.permanent ?? [],
        shopBoost: readShopBoost(p.shopBoost),
        stats: {
            rocks: Math.floor(num(p.stats?.rocks, 0)),
            geodes: Math.floor(num(p.stats?.geodes, 0)),
            taps: Math.floor(num(p.stats?.taps, 0)),
            crits: Math.floor(num(p.stats?.crits, 0)),
            maxCombo: Math.max(1, num(p.stats?.maxCombo, 1, 10)),
            bestVein: Math.floor(num(p.stats?.bestVein, 0, 20)),
            abyssPrisms: Math.floor(num(p.stats?.abyssPrisms, 0)),
            solarGeodes: Math.floor(num(p.stats?.solarGeodes, 0)),
            solarReward: Math.floor(num(p.stats?.solarReward, 0, 1)),
            etherRocks: Math.floor(num(p.stats?.etherRocks, 0)),
        },
        collection: readCollection(p.collection, p.stats),
        ach: Array.isArray(p.ach) ? p.ach.filter((x) => typeof x === "string" && x.length < 40).slice(0, 60) : [],
    };
}
function validSave(p) {
    const n = x => typeof x === "number" && Number.isFinite(x) && x >= 0;
    return !!p && p.version === 1 &&
        ["gold","lifetime","lastSeen","shards","rebirths","runGold"].every(k => n(p[k])) &&
        (p.permanent === undefined || (Array.isArray(p.permanent) &&
            p.permanent.length <= PERMANENT_IDS.length &&
            p.permanent.every((id, index) => PERMANENT_IDS.includes(id) && p.permanent.indexOf(id) === index) &&
            shardsAvailable(p) >= 0)) &&
        p.lastSeen > 0 && typeof p.muted === "boolean" &&
        (p.specialization === undefined || SPECIALIZATIONS.includes(p.specialization)) &&
        UPGRADE_IDS.every(k => Number.isInteger(p.levels?.[k]) && p.levels[k] >= 0 && p.levels[k] <= 999) &&
        Object.keys(defaultStats()).every(k => n(p.stats?.[k]) || (["abyssPrisms","solarGeodes","solarReward","etherRocks"].includes(k) && p.stats?.[k] === undefined)) &&
        Array.isArray(p.ach) && p.ach.every(x => typeof x === "string");
}
function parseSave(raw) {
    try { const p = JSON.parse(raw); return validSave(p) ? sanitize(p) : null; }
    catch { return null; }
}
const saveStatus = { ok: true, backupOk: true, recoveredFrom: null, blocked: false, conflict: false };
const BACKUP_KEY = SAVE_KEY + "-bak";
const EMERGENCY_KEY = SAVE_KEY + "-emergency";
const CHECKPOINT_KEY = SAVE_KEY + "-checkpoint"; // Written by some older builds.
const saveKeys = [SAVE_KEY, BACKUP_KEY, EMERGENCY_KEY, CHECKPOINT_KEY];
const copyLabels = {
    [BACKUP_KEY]: 'backup rotante',
    [EMERGENCY_KEY]: 'copia prima dell’ultima operazione',
    [CHECKPOINT_KEY]: 'checkpoint di una versione precedente',
};
let expectedRaw = null;
let temporarySession = false;
function needsPortableSave() {
    return temporarySession || !["http:", "https:"].includes(location.protocol) ||
        location.origin === "null" || window.top !== window;
}
let saveStorage;

function embeddedCopy(raw) {
    try { return parseSave(JSON.stringify(JSON.parse(raw)?.recovery)); }
    catch { return null; }
}

function manualCopy() {
    return embeddedCopy(expectedRaw)
        || parseSave(saveStorage.getItem(EMERGENCY_KEY))
        || embeddedCopy(saveStorage.getItem(BACKUP_KEY))
        || parseSave(saveStorage.getItem(CHECKPOINT_KEY));
}

function copyDetails(data) {
    return `${formatGold(data.gold)} oro · ${new Date(data.lastSeen).toLocaleString('it-IT')}`;
}
function checkWriter() {
    if (saveStatus.conflict || saveStorage.getItem(SAVE_KEY) !== expectedRaw) {
        saveStatus.conflict = true;
        throw Error("Another tab changed the save");
    }
}
function loadSave() {
    try {
        expectedRaw = saveStorage.getItem(SAVE_KEY);
        const primary = parseSave(expectedRaw);
        if (primary) return primary;
        let hasData = expectedRaw !== null;
        for (const key of saveKeys.slice(1)) {
            const raw = saveStorage.getItem(key);
            hasData ||= raw !== null;
            const recovered = parseSave(raw);
            if (recovered) {
                saveStatus.recoveredFrom = key;
                return recovered;
            }
        }
        saveStatus.blocked = hasData;
    } catch { saveStatus.ok = false; }
    return defaultSave();
}
function encodeSave(data) { return btoa(JSON.stringify(data)); }
function decodeSave(text) {
    const code = text.trim();
    if (code.length > 64 * 1024) return null;
    try { return parseSave(atob(code)); } catch { return null; }
}
function writeSave(data, { before = null, repair = false } = {}) {
    try {
        checkWriter();
        if ((saveStatus.blocked && !repair) || !validSave(data))
            throw Error("Invalid save");
        const previous = expectedRaw;
        const previousData = parseSave(previous);
        const recovery = before ?? embeddedCopy(previous)
            ?? (!previousData ? manualCopy() : null);
        // Keep the new state and its pre-operation copy in one atomic storage write.
        // Old builds still read the same version-1 fields and ignore recovery.
        const raw = JSON.stringify(recovery ? { ...data, recovery } : data);
        checkWriter();
        saveStorage.setItem(SAVE_KEY, raw);
        expectedRaw = raw;
        saveStatus.ok = true;
        saveStatus.blocked = false;
        saveStatus.backupOk = true;
        try {
            if (previousData) saveStorage.setItem(BACKUP_KEY, previous);
            else if (!saveKeys.slice(1).some(key => parseSave(saveStorage.getItem(key))))
                saveStorage.setItem(BACKUP_KEY, raw);
        } catch { saveStatus.backupOk = false; }
        if (recovery) {
            try {
                const mirror = JSON.stringify(recovery);
                if (saveStorage.getItem(EMERGENCY_KEY) !== mirror)
                    saveStorage.setItem(EMERGENCY_KEY, mirror);
            } catch { saveStatus.backupOk = false; }
        }
    } catch { saveStatus.ok = false; }
    return saveStatus.ok;
}
function currentSave(sim) {
    return {
        version: 1,
        gold: sim.gold,
        lifetime: sim.lifetime,
        levels: { ...sim.levels },
        lastSeen: Date.now(),
        muted: sim.muted,
        shards: sim.shards,
        rebirths: sim.rebirths,
        runGold: sim.runGold,
        specialization: sim.specialization,
        abilities: readAbilities(sim.abilities),
        permanent: [...sim.permanent],
        shopBoost: readShopBoost(sim.shopBoost),
        stats: { ...sim.stats },
        collection: { ...sim.collection },
        ach: [...sim.ach],
    };
}
function shopPrice(id, baseGps) {
    const item = SHOP_BOOSTS[id];
    return Math.max(item.minimum, Math.ceil(baseGps * item.priceSeconds));
}
function shopMultiplier(sim, id, now = Date.now()) {
    return sim.shopBoost?.id === id && sim.shopBoost.until > now ? SHOP_BOOSTS[id].multiplier : 1;
}
function buyShopBoost(sim, id, now = Date.now()) {
    if (!SHOP_IDS.includes(id) || saveStatus.conflict || readShopBoost(sim.shopBoost, now)) return false;
    const price = shopPrice(id, theoreticalGps(sim));
    if (sim.gold < price) return false;
    const before = currentSave(sim);
    const gold = before.gold - price;
    const shopBoost = { id, until: now + SHOP_BOOSTS[id].duration * 1000 };
    if (!writeSave({ ...before, gold, shopBoost }, { before })) return false;
    sim.gold = gold;
    sim.shopBoost = shopBoost;
    sim.lastSeen = before.lastSeen;
    sim.saveAcc = 0;
    return true;
}
function buyPermanent(sim, id) {
    if (!PERMANENT_IDS.includes(id) || sim.permanent.includes(id) ||
        shardsAvailable(sim) < PERMANENT_ABILITIES[id].cost) return false;
    const before = currentSave(sim);
    const permanent = [...sim.permanent, id];
    if (!writeSave({ ...before, permanent }, { before })) return false;
    sim.permanent = permanent;
    sim.lastSeen = before.lastSeen;
    sim.saveAcc = 0;
    return true;
}
function persist(sim) {
    const data = currentSave(sim);
    writeSave(data);
    if (saveStatus.ok) { sim.lastSeen = data.lastSeen; sim.saveAcc = 0; }
    return saveStatus.ok;
}
function exportSave(sim) {
    return encodeSave(currentSave(sim));
}
function commitSave(sim, data, { repair = false, recovering = false } = {}) {
    const d = { ...data, lastSeen: Date.now() };
    const before = recovering || saveStatus.blocked ? null : currentSave(sim);
    if (!writeSave(d, { before, repair })) return false;
    saveStatus.recoveredFrom = null;
    sim.gold = d.gold;
    sim.lifetime = d.lifetime;
    sim.runGold = d.runGold;
    sim.specialization = d.specialization ?? "none";
    sim.abilities = readAbilities(d.abilities);
    sim.permanent = [...(d.permanent ?? [])];
    sim.shopBoost = readShopBoost(d.shopBoost);
    sim.levels = { ...d.levels };
    sim.rebirths = d.rebirths;
    sim.muted = d.muted;
    setMuted(d.muted);
    sim.lastSeen = d.lastSeen;
    sim.saveAcc = 0;
    sim.shards = d.shards;
    sim.stats = { ...d.stats };
    sim.collection = readCollection(d.collection, d.stats);
    sim.ach = knownGoals(d.ach);
    sim.achBonus = goalBonus(sim.ach);
    respawn(sim, 0.4);
    return true;
}

// 6. Audio · effetti sintetizzati su richiesta
let audioContext = null;
let audioOutput = null;
let audioNoise = null;
let muted = false;
let lastBreakSound = -Infinity;
let lastGeodeSound = -Infinity;
function setMuted(next) {
    muted = next;
    if (audioOutput) audioOutput.gain.value = muted ? 0 : 0.8;
}
function audioPlaying() {
    return !muted && !document.hidden && audioContext?.state === "running";
}
async function resumeAudio(allowCreate = false) {
    if (muted || document.hidden) return false;
    try {
        if (!audioContext && allowCreate) {
            const Audio = window.AudioContext || window.webkitAudioContext;
            if (!Audio) return false;
            const context = new Audio();
            const output = context.createGain();
            output.gain.value = 0.8;
            output.connect(context.destination);
            const noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.24), context.sampleRate);
            const samples = noise.getChannelData(0);
            for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
            audioContext = context;
            audioOutput = output;
            audioNoise = noise;
        }
        if (audioContext && audioContext.state !== "running" && audioContext.state !== "closed")
            await audioContext.resume();
        return audioPlaying();
    } catch { return false; }
}
function audioEnvelope(start, duration, volume, attack) {
    const node = audioContext.createGain();
    node.gain.setValueAtTime(0.0001, start);
    node.gain.exponentialRampToValueAtTime(volume, start + attack);
    node.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    node.connect(audioOutput);
    return node;
}
function noiseImpact(start, duration, volume, from, to, attack = 0.003) {
    const source = audioContext.createBufferSource();
    source.buffer = audioNoise;
    const filter = audioContext.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + duration);
    filter.Q.value = 0.85;
    source.connect(filter);
    filter.connect(audioEnvelope(start, duration, volume, attack));
    source.start(start);
    source.stop(start + duration);
}
function metalTone(start, duration, volume, from, to, type = "sine") {
    const source = audioContext.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + duration);
    source.connect(audioEnvelope(start, duration, volume, 0.004));
    source.start(start);
    source.stop(start + duration);
}
function playTap() {
    if (!audioPlaying()) return;
    noiseImpact(audioContext.currentTime, 0.035, 0.105, 2000, 900);
}
function playFracture({ variant, rare }) {
    if (!audioPlaying()) return;
    const now = audioContext.currentTime;
    if (now - lastBreakSound >= 0.24) {
        lastBreakSound = now;
        if (variant === "armored") {
            noiseImpact(now, 0.13, 0.20, 650, 200);
            metalTone(now, 0.15, 0.19, 130, 48);
        } else if (variant === "friable") {
            noiseImpact(now, 0.065, 0.20, 2500, 900);
            noiseImpact(now + 0.026, 0.085, 0.12, 1500, 580);
        } else {
            noiseImpact(now, 0.095, 0.21, 1350, 400);
            metalTone(now, 0.08, 0.09, 190, 75);
        }
    }
    if (rare && now - lastGeodeSound >= 0.5) {
        lastGeodeSound = now;
        metalTone(now + 0.05, 0.12, 0.064, 1440, 1400, "triangle");
        metalTone(now + 0.135, 0.14, 0.052, 1830, 1800, "triangle");
    }
}
function playFlame() {
    if (!audioPlaying()) return;
    noiseImpact(audioContext.currentTime, 0.22, 0.25, 550, 1700, 0.02);
}

// 7. Rendering · palette, geometria e disegno del canvas
const ROCK_LOOK = [
    { base: "#8a8176", dark: "#3f3a34", lite: "#e4dcd0", spec: "#fffaf3", rgb: { r: 150, g: 142, b: 128 } },
    {
        base: "#c56a38",
        dark: "#6a3018",
        lite: "#f0b088",
        spec: "#ffe4d2",
        rgb: { r: 197, g: 106, b: 56 },
        patina: true,
    },
    { base: "#667484", dark: "#2a313a", lite: "#d5dee8", spec: "#f4f8fb", rgb: { r: 120, g: 136, b: 156 } },
    { base: "#e0ae2e", dark: "#8a6410", lite: "#ffe9a3", spec: "#fff8dc", rgb: { r: 224, g: 174, b: 46 } },
    {
        base: "#7eddd4",
        dark: "#1e6e72",
        lite: "#e7fffb",
        spec: "#ffffff",
        rgb: { r: 126, g: 221, b: 212 },
        crystal: true,
    },
    {
        base: "#6a58a8",
        dark: "#1f1738",
        lite: "#d3c6ff",
        spec: "#f6f1ff",
        rgb: { r: 106, g: 88, b: 168 },
        crystal: true,
        glow: "rgba(170, 140, 255, 0.85)",
    },
    {
        base: "#ff8cc6",
        dark: "#7a1f5c",
        lite: "#ffe0f2",
        spec: "#ffffff",
        rgb: { r: 255, g: 140, b: 198 },
        crystal: true,
        glow: "rgba(255, 150, 210, 0.9)",
    },
    { base: "#146c9b", dark: "#10274e", lite: "#a9eaff", spec: "#e5faff", rgb: { r: 43, g: 145, b: 205 }, crystal: true },
    { base: "#de6640", dark: "#662716", lite: "#ffb883", spec: "#fff1bd", rgb: { r: 241, g: 111, b: 55 }, crystal: true, glow: "rgba(255, 108, 48, 0.9)" },
    { base: "#55b999", dark: "#17483f", lite: "#ceffe2", spec: "#ffffff", rgb: { r: 100, g: 228, b: 174 }, crystal: true, glow: "rgba(93, 242, 171, 0.92)" },
    { base: "#ff913e", dark: "#96354d", lite: "#ffe8a3", spec: "#ffffff", rgb: { r: 255, g: 173, b: 76 }, crystal: true, prism: true, glow: "rgba(255, 175, 65, 0.94)" },
    { base: "#5b2b4d", dark: "#2c1729", lite: "#ffc94d", spec: "#fff3c9", rgb: { r: 255, g: 189, b: 75 }, crystal: true, glow: "rgba(255, 212, 90, 0.95)" },
];
const METAL = [
    {
        hi: "#b5a89a",
        mid: "#6e6256",
        low: "#3a322c",
        rim: "#8d4b30",
        tooth: "#d9cfc2",
        toothHi: "#f7f1e8",
        spoke: "#4a4038",
        hub: "#241e19",
        bolt: "#c4b8a8",
    },
    {
        hi: "#e0b08a",
        mid: "#8f6246",
        low: "#4a2c20",
        rim: "#e08a4e",
        tooth: "#f2c7a6",
        toothHi: "#fff2e8",
        spoke: "#5c382c",
        hub: "#2a1812",
        bolt: "#f0c2a0",
    },
    {
        hi: "#d5dee8",
        mid: "#7e8d9e",
        low: "#2a3442",
        rim: "#a9bdd0",
        tooth: "#e8eef4",
        toothHi: "#ffffff",
        spoke: "#3c4a5c",
        hub: "#161d28",
        bolt: "#d5dee8",
    },
    {
        hi: "#ffe7a8",
        mid: "#c89632",
        low: "#5a3e10",
        rim: "#ffd56a",
        tooth: "#f8e4b0",
        toothHi: "#fff8e4",
        spoke: "#6e5018",
        hub: "#2a1e0c",
        bolt: "#ffe08a",
    },
    {
        hi: "#e7fffb",
        mid: "#4ea8a4",
        low: "#103438",
        rim: "#8ef0e6",
        tooth: "#dffaf6",
        toothHi: "#ffffff",
        spoke: "#1a5556",
        hub: "#0c2224",
        bolt: "#b6fff4",
    },
    {
        hi: "#d9ceff",
        mid: "#7a64c4",
        low: "#1f1840",
        rim: "#b49cff",
        tooth: "#e6ddff",
        toothHi: "#ffffff",
        spoke: "#352a66",
        hub: "#150f2c",
        bolt: "#cbbcff",
    },
    {
        hi: "#ffe6f4",
        mid: "#d46aa6",
        low: "#4e1440",
        rim: "#ff9fd4",
        tooth: "#ffe9f5",
        toothHi: "#ffffff",
        spoke: "#7a2660",
        hub: "#2c0c24",
        bolt: "#ffc2e4",
    },
    {
        hi: "#bbebff",
        mid: "#3d8cba",
        low: "#11294b",
        rim: "#72c5ed",
        tooth: "#d9f4ff",
        toothHi: "#ffffff",
        spoke: "#234f77",
        hub: "#102544",
        bolt: "#91dcff",
    },
    {
        hi: "#ffe0aa", mid: "#b65b3b", low: "#481d1c", rim: "#ff9b56",
        tooth: "#ffe8c7", toothHi: "#fff8ec", spoke: "#713828", hub: "#391a1c", bolt: "#ffbc82",
    },
    {
        hi: "#cdffe5", mid: "#559b83", low: "#163d35", rim: "#86dfb5",
        tooth: "#defbed", toothHi: "#ffffff", spoke: "#245e50", hub: "#14372e", bolt: "#b7ffda",
    },
];
function sceneLayout(w, h, radiusMul) {
    return {
        cx: w * 0.5,
        cy: h * 0.5,
        R: Math.min(w * 0.29, h * 0.25) * radiusMul,
    };
}
function rockAnchor(layout, h, pos) {
    const { cx, cy, R } = layout;
    const jawX = cx;
    const jawY = cy + R * 0.56;
    const lipX = cx + R * 0.46;
    const lipY = cy - R * 0.08;
    const topX = cx + R * 0.02;
    const topY = Math.max(28, h * 0.1);
    const p = Math.max(0, pos);
    if (p <= 1) {
        const t = p * p * (3 - 2 * p);
        return { x: jawX + (lipX - jawX) * t, y: jawY + (lipY - jawY) * t };
    }
    const t = Math.min(1, (p - 1) / 2.1);
    const e = t * t;
    return { x: lipX + (topX - lipX) * e, y: lipY + (topY - lipY) * e };
}
function rockRadius(R, type) {
    return R * (0.2 + type * 0.014);
}
function hash(seed, i) {
    const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    return x - Math.floor(x);
}
const TAU = Math.PI * 2;
function mod(a) {
    const v = a % TAU;
    return v < 0 ? v + TAU : v;
}
function drawScene(ctx, sim, w, h) {
    const stats = statsOf(sim);
    const vein = veinIndex(sumLevels(sim.levels));
    const metal = METAL[vein];
    const layout = sceneLayout(w, h, stats.radius);
    const { R } = layout;
    const shake = sim.trauma * sim.trauma;
    const ox = Math.sin(sim.time * 43) * 7 * shake;
    const oy = Math.cos(sim.time * 37) * 5 * shake;
    drawCavernBackdrop(ctx, w, h, vein, sim.time);
    ctx.save();
    ctx.translate(ox, oy);
    drawWalls(ctx, w, h);
    drawSideMinerals(ctx, w, h, vein, sim.time);
    drawLamp(ctx, layout.cx, w, h, R, vein);
    drawBeams(ctx, w, h);
    drawChute(ctx, layout, h, metal.low, metal.rim);
    if (forkTime(sim)) drawForkTrack(ctx, layout, h, metal);
    drawGearbox(ctx, sim, layout, metal);
    drawAnvil(ctx, layout, metal);
    const press = pressed(sim, R);
    drawWheel(ctx, sim, layout, metal, press, false);
    drawRocks(ctx, sim, layout, h);
    drawWheel(ctx, sim, layout, metal, press, true);
    if (vein >= SOLAR_VEIN && sumLevels(sim.levels) >= SOLAR_GLOW_LEVEL) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(layout.cx, layout.cy + press, R * 0.58, 0, TAU);
        ctx.strokeStyle = "rgba(255, 208, 110, 0.72)";
        ctx.lineWidth = Math.max(2, R * 0.023);
        ctx.stroke();
        ctx.restore();
    }
    if (sim.ach.includes(ETHER_GOAL_ID)) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(layout.cx, layout.cy + press, R * 0.43, 0, TAU);
        ctx.strokeStyle = "#b7ffda";
        ctx.lineWidth = Math.max(2, R * 0.022);
        ctx.shadowColor = "#81ffe1";
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();
    }
    drawHubCap(ctx, layout, metal, press, sim.angle);
    drawCheeks(ctx, layout, metal);
    drawBin(ctx, sim, layout, metal);
    drawParticles(ctx, sim);
    drawFloaters(ctx, sim);
    if (sim.tapT > 0)
        drawTap(ctx, sim);
    ctx.restore();
    const vig = ctx.createRadialGradient(layout.cx, layout.cy, R * 0.4, layout.cx, layout.cy, Math.max(w, h) * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    if (sim.flash > 0.02) {
        ctx.fillStyle = `rgba(${FLASH_RGB[vein] ?? "255, 214, 140"}, ${sim.flash * 0.08})`;
        ctx.fillRect(0, 0, w, h);
    }
}
function pressed(sim, R) {
    let squash = 0;
    for (const rock of sim.rocks) {
        if (rock.on && rock.seat === 0)
            squash = rock.squash;
    }
    return squash * R * 0.035;
}
const CAVERN_THEMES = [
    { top: "#251b14", mid: "#17110d", floor: "#0b0907", glow: "211, 139, 73", seam: "#8e5b35" },
    { top: "#2c1a12", mid: "#1a100c", floor: "#0b0807", glow: "239, 119, 52", seam: "#bb6034" },
    { top: "#20242a", mid: "#111519", floor: "#080a0d", glow: "141, 183, 207", seam: "#557887" },
    { top: "#302312", mid: "#191209", floor: "#0b0805", glow: "255, 195, 70", seam: "#c38d32" },
    { top: "#102824", mid: "#0c1919", floor: "#070b0d", glow: "88, 229, 210", seam: "#308b82" },
    { top: "#21172e", mid: "#120e1c", floor: "#08070d", glow: "170, 126, 255", seam: "#7054a0" },
    { top: "#27132b", mid: "#160d20", floor: "#080812", glow: "255, 130, 212", seam: "#964d97" },
    { top: "#10283b", mid: "#0b1729", floor: "#060b15", glow: "92, 192, 255", seam: "#286f9b" },
    { top: "#321b12", mid: "#1b100d", floor: "#0b0808", glow: "255, 147, 69", seam: "#a84e29" },
    { top: "#0c2b26", mid: "#0b191b", floor: "#060b11", glow: "111, 255, 196", seam: "#347f75" },
];
function drawCavernBackdrop(ctx, w, h, vein, time) {
    const theme = CAVERN_THEMES[Math.min(vein, CAVERN_THEMES.length - 1)];
    ctx.save();
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.top);
    bg.addColorStop(0.56, theme.mid);
    bg.addColorStop(1, theme.floor);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.32, 1, w * 0.5, h * 0.42, Math.max(w, h) * 0.72);
    glow.addColorStop(0, `rgba(${theme.glow}, 0.08)`);
    glow.addColorStop(0.55, `rgba(${theme.glow}, 0.045)`);
    glow.addColorStop(1, `rgba(${theme.glow}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Strati e filoni di minerale cambiano tono con la vena senza disturbare il gameplay.
    ctx.lineWidth = Math.max(1, w * 0.003);
    for (let side = 0; side < 2; side++) {
        const edge = side ? w : 0;
        const dir = side ? -1 : 1;
        for (let i = 0; i < 4; i++) {
            const y = h * (0.18 + i * 0.19);
            ctx.beginPath();
            ctx.moveTo(edge, y - h * 0.08);
            ctx.bezierCurveTo(edge + dir * w * 0.05, y - h * 0.02, edge + dir * w * 0.12, y + h * 0.02, edge + dir * w * (0.17 + (i % 2) * 0.025), y + h * 0.11);
            ctx.strokeStyle = `rgba(${theme.glow}, ${i === vein % 4 ? 0.13 : 0.055})`;
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(edge, h * 0.08);
        ctx.lineTo(edge + dir * w * 0.17, h * 0.24);
        ctx.lineTo(edge + dir * w * 0.1, h * 0.39);
        ctx.lineTo(edge + dir * w * 0.19, h * 0.53);
        ctx.strokeStyle = theme.seam;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = Math.max(2, w * 0.009);
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    if (vein === 4 || vein === 5 || vein === 7) {
        // Schegge e cristalli visibili sui bordi della caverna.
        for (let side = 0; side < 2; side++) {
            const edge = side ? w : 0, dir = side ? -1 : 1;
            for (let i = 0; i < 3; i++) {
                const x = edge + dir * w * (0.11 + (i % 2) * 0.035);
                const y = h * (0.27 + i * 0.22);
                const size = Math.max(10, w * (0.045 + (i % 2) * 0.02));
                ctx.beginPath();
                ctx.moveTo(x, y - size);
                ctx.lineTo(x + dir * size * 0.34, y - size * 0.08);
                ctx.lineTo(x + dir * size * 0.18, y + size);
                ctx.lineTo(x - dir * size * 0.24, y + size * 0.18);
                ctx.closePath();
                ctx.fillStyle = `rgba(${theme.glow}, ${vein === 7 || vein === 9 ? 0.1 : 0.065})`;
                ctx.fill();
                ctx.strokeStyle = `rgba(${theme.glow}, 0.18)`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
    }

    if (vein === 6) {
        // Piccole costellazioni nella vena stellare.
        ctx.strokeStyle = "rgba(255, 160, 225, 0.16)";
        ctx.lineWidth = 1;
        for (let i = 0; i < 7; i++) {
            const x = hash(606, i) * w, y = hash(607, i) * h * 0.78;
            const r = 1.2 + hash(608, i) * 2.2;
            ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
            ctx.fillStyle = "rgba(255, 204, 239, 0.6)"; ctx.fill();
            if (i) { ctx.beginPath(); ctx.moveTo(hash(606, i - 1) * w, hash(607, i - 1) * h * 0.78); ctx.lineTo(x, y); ctx.stroke(); }
        }
    } else if (vein === 8) {
        // Raggi caldi della vena solare, concentrati vicino alla tramoggia.
        ctx.save();
        ctx.translate(w * 0.5, h * 0.05);
        ctx.strokeStyle = "rgba(255, 174, 76, 0.08)";
        ctx.lineWidth = Math.max(1, w * 0.004);
        for (let i = -5; i <= 5; i++) {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(i * w * 0.075, h * 0.82); ctx.stroke();
        }
        ctx.restore();
    }
    if (vein === 9) {
        // Aloni eterei che distinguono l'ultima vena.
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.ellipse(w * (0.18 + i * 0.32), h * (0.26 + (i % 2) * 0.2), w * 0.16, h * 0.09, -0.3, 0, TAU);
            ctx.strokeStyle = `rgba(${theme.glow}, ${0.14 + 0.04 * Math.sin(time * 0.7 + i)})`;
            ctx.lineWidth = Math.max(1.5, w * 0.004);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, h * 0.48);
        ctx.bezierCurveTo(w * 0.3, h * 0.22, w * 0.64, h * 0.76, w, h * 0.38);
        ctx.moveTo(0, h * 0.7);
        ctx.bezierCurveTo(w * 0.28, h * 0.91, w * 0.72, h * 0.42, w, h * 0.64);
        ctx.strokeStyle = `rgba(${theme.glow}, ${0.1 + 0.025 * Math.sin(time)})`;
        ctx.lineWidth = Math.max(2, w * 0.006);
        ctx.stroke();
    }

    // Polvere luminosa stabile e leggera in tutte le vene.
    for (let i = 0; i < 18; i++) {
        const x = hash(vein * 31 + 1, i) * w;
        const y = hash(vein * 31 + 2, i) * h;
        const pulse = 0.035 + (0.025 * (0.5 + 0.5 * Math.sin(time * 1.4 + i)));
        ctx.beginPath(); ctx.arc(x, y, 0.7 + hash(vein * 31 + 3, i) * 1.5, 0, TAU);
        ctx.fillStyle = `rgba(${theme.glow}, ${pulse})`;
        ctx.fill();
    }
    ctx.restore();
}
function drawWalls(ctx, w, h) {
    ctx.fillStyle = "#100e0c";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.14, 0);
    ctx.lineTo(w * 0.08, h);
    ctx.lineTo(0, h);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.86, 0);
    ctx.lineTo(w * 0.92, h);
    ctx.lineTo(w, h);
    ctx.fill();
    ctx.fillStyle = "#2a241e";
    for (let i = 0; i < 18; i++) {
        const side = i < 9;
        const x = side ? hash(i, 1) * w * 0.1 : w - hash(i, 1) * w * 0.1;
        const y = hash(i, 2) * h;
        const rw = 8 + hash(i, 3) * 16;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.ellipse(x, y, rw, rw * 0.72, hash(i, 4), 0, TAU);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}
const ORE_COLORS = [
    { base: "#87909a", light: "#c6cbd0", dark: "#343b42", glow: "187, 198, 208" },
    { base: "#c56b43", light: "#ffc08b", dark: "#713b2c", glow: "236, 129, 79" },
    { base: "#8296a6", light: "#d8e0e5", dark: "#394956", glow: "162, 194, 214" },
    { base: "#d69b24", light: "#fff09a", dark: "#75450f", glow: "255, 201, 60" },
    { base: "#44bdb1", light: "#b3fff0", dark: "#17635f", glow: "91, 239, 218" },
    { base: "#7454a5", light: "#c6a9ff", dark: "#302144", glow: "168, 126, 255" },
    { base: "#ce69b7", light: "#ffd2f2", dark: "#672f70", glow: "255, 130, 212" },
    { base: "#287fb5", light: "#a7edff", dark: "#123b68", glow: "92, 192, 255" },
    { base: "#d66e31", light: "#ffe28a", dark: "#71351d", glow: "255, 147, 69" },
    { base: "#35a987", light: "#b6ffe0", dark: "#164e46", glow: "111, 255, 196" },
];
function drawSideMinerals(ctx, w, h, vein, time) {
    const ore = ORE_COLORS[Math.min(vein, ORE_COLORS.length - 1)];
    const size = Math.max(8, Math.min(w, h) * 0.027);
    ctx.save();
    for (let side = 0; side < 2; side++) {
        const dir = side === 0 ? 1 : -1;
        const cx = side === 0 ? w * 0.12 : w * 0.88;
        for (let group = 0; group < 2; group++) {
            const gx = cx + dir * (group * w * 0.018);
            const gy = h * (0.32 + group * 0.35) + (hash(vein + 71, side * 2 + group) - 0.5) * h * 0.04;
            const pulse = 0.88 + 0.12 * Math.sin(time * 1.2 + side * 2 + group);

            // Piccola cavità scura: fa sembrare il minerale incastonato nella parete.
            ctx.beginPath();
            ctx.ellipse(gx, gy, size * 1.55, size * 0.9, dir * 0.12, 0, TAU);
            ctx.fillStyle = "rgba(4, 5, 7, 0.58)";
            ctx.fill();
            ctx.strokeStyle = `rgba(${ORE_COLORS[vein]?.glow ?? "190, 190, 190"}, 0.22)`;
            ctx.lineWidth = Math.max(1, w * 0.0025);
            ctx.stroke();

            const shards = vein >= 4 ? 3 : 4;
            for (let i = 0; i < shards; i++) {
                const ox = (hash(vein * 11 + side, group * 7 + i) - 0.5) * size * 1.8;
                const oy = (hash(vein * 17 + group, side * 5 + i) - 0.5) * size * 0.9;
                const x = gx + ox, y = gy + oy;
                const r = size * (0.42 + hash(vein + i, group + side) * 0.25);
                const turn = hash(vein * 3 + side, group + i) * TAU;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(turn);
                ctx.globalAlpha = pulse;
                ctx.beginPath();
                if (vein >= 4) {
                    ctx.moveTo(0, -r * 1.25);
                    ctx.lineTo(r * 0.62, -r * 0.18);
                    ctx.lineTo(r * 0.43, r * 0.72);
                    ctx.lineTo(-r * 0.36, r * 0.62);
                    ctx.lineTo(-r * 0.66, -r * 0.12);
                } else {
                    for (let p = 0; p < 7; p++) {
                        const a = -Math.PI / 2 + p * TAU / 7;
                        const bump = 0.78 + hash(vein * 13 + group, side * 19 + i * 7 + p) * 0.34;
                        const px = Math.cos(a) * r * bump, py = Math.sin(a) * r * bump;
                        if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    }
                }
                ctx.closePath();
                ctx.fillStyle = ore.base;
                ctx.fill();
                ctx.strokeStyle = ore.dark;
                ctx.lineWidth = Math.max(1, w * 0.003);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-r * 0.36, -r * 0.2);
                ctx.lineTo(r * 0.04, -r * 0.7);
                ctx.lineTo(r * 0.34, -r * 0.22);
                ctx.strokeStyle = ore.light;
                ctx.globalAlpha = pulse * 0.78;
                ctx.lineWidth = Math.max(1, w * 0.0035);
                ctx.lineCap = "round";
                ctx.stroke();
                ctx.restore();
            }
            ctx.globalAlpha = 1;
        }
    }
    ctx.restore();
}
const FLASH_RGB = { 4: "140, 240, 230", 5: "190, 160, 255", 6: "255, 170, 215", 7: "125, 213, 255", 8: "255, 158, 95", 9: "129, 240, 181" };
function drawLamp(ctx, cx, w, h, R, vein) {
    const glow = ctx.createRadialGradient(cx, h * 0.02, 8, cx, h * 0.42, R * 3.1);
    if (vein > ABYSS_VEIN) {
        glow.addColorStop(0, `rgba(${FLASH_RGB[vein]}, 0.26)`);
        glow.addColorStop(0.45, `rgba(${FLASH_RGB[vein]}, 0.07)`);
    }
    else if (vein === ABYSS_VEIN) {
        glow.addColorStop(0, "rgba(125, 213, 255, 0.26)");
        glow.addColorStop(0.45, "rgba(55, 121, 190, 0.07)");
    }
    else if (vein >= 6) {
        glow.addColorStop(0, "rgba(255, 170, 220, 0.24)");
        glow.addColorStop(0.45, "rgba(200, 90, 170, 0.06)");
    }
    else if (vein >= 5) {
        glow.addColorStop(0, "rgba(190, 160, 255, 0.24)");
        glow.addColorStop(0.45, "rgba(110, 80, 200, 0.06)");
    }
    else if (vein >= 4) {
        glow.addColorStop(0, "rgba(150, 245, 235, 0.22)");
        glow.addColorStop(0.45, "rgba(80, 180, 170, 0.05)");
    }
    else if (vein >= 3) {
        glow.addColorStop(0, "rgba(255, 206, 110, 0.32)");
        glow.addColorStop(0.4, "rgba(255, 170, 60, 0.07)");
    }
    else {
        glow.addColorStop(0, "rgba(255, 196, 120, 0.3)");
        glow.addColorStop(0.45, "rgba(255, 160, 70, 0.06)");
    }
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#3a3128";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, Math.max(16, h * 0.045));
    ctx.stroke();
    ctx.fillStyle = "#ffe1ad";
    ctx.beginPath();
    ctx.arc(cx, Math.max(18, h * 0.05), 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 220, 160, 0.45)";
    ctx.beginPath();
    ctx.arc(cx, Math.max(18, h * 0.05), 14, 0, TAU);
    ctx.fill();
}
function drawBeams(ctx, w, h) {
    ctx.fillStyle = "#3a2c1e";
    ctx.fillRect(w * 0.07, 0, 10, h);
    ctx.fillRect(w * 0.93 - 10, 0, 10, h);
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(0, 0, w, 8);
}
function drawChute(ctx, layout, h, low, rim) {
    const { cx, cy, R } = layout;
    const topY = Math.max(26, h * 0.09);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = low;
    ctx.lineWidth = Math.max(16, R * 0.2);
    ctx.beginPath();
    ctx.moveTo(cx, topY + 8);
    ctx.quadraticCurveTo(cx + R * 0.85, cy * 0.55, cx + R * 0.15, cy + R * 0.35);
    ctx.stroke();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#2c241c";
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.42, topY - 6);
    ctx.lineTo(cx + R * 0.42, topY - 6);
    ctx.lineTo(cx + R * 0.26, topY + R * 0.28);
    ctx.lineTo(cx - R * 0.26, topY + R * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
}
function drawForkTrack(ctx, layout, h, metal) {
    const { cx, cy, R } = layout;
    const top = Math.max(26, h * 0.09);
    ctx.save();
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.92, top + R * 0.12);
    ctx.quadraticCurveTo(cx + R * 0.94, cy * 0.52, cx + R * 0.46, cy - R * 0.08);
    ctx.strokeStyle = metal.low;
    ctx.lineWidth = Math.max(12, R * 0.18);
    ctx.stroke();
    ctx.strokeStyle = "#b1d3ed";
    ctx.lineWidth = 2;
    ctx.stroke();
    for (const [x, color, gem] of [[cx, "#ffcb75", false], [cx + R * 0.92, "#b1d3ed", true]]) {
        const y = top + R * 0.12;
        ctx.save();
        ctx.translate(x, y);
        traceRock(ctx, gem ? 31 : 12, Math.max(6, R * 0.14), false);
        ctx.fillStyle = color;
        ctx.fill();
        if (gem) {
            traceRock(ctx, 31, Math.max(3, R * 0.07), true);
            ctx.fillStyle = "#357aba";
            ctx.fill();
        }
        ctx.restore();
    }
    ctx.restore();
}
function drawGearbox(ctx, sim, layout, metal) {
    const { cx, cy, R } = layout;
    const gx = cx - R * 0.86;
    const gy = cy - R * 0.72;
    const gr = R * 0.3;
    ctx.fillStyle = metal.low;
    round(ctx, gx - gr * 1.35, gy - gr * 1.05, gr * 2.7, gr * 2.15, 10);
    ctx.fill();
    ctx.strokeStyle = metal.rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    const teeth = 8;
    const spin = -sim.angle * (statsOf(sim).teeth / teeth);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(spin);
    ctx.fillStyle = metal.mid;
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.62, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = metal.rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = metal.hi;
    for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * gr * 0.7, Math.sin(a) * gr * 0.7, gr * 0.2, 0, TAU);
        ctx.fill();
    }
    ctx.fillStyle = metal.hub;
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = metal.bolt;
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.07, 0, TAU);
    ctx.fill();
    ctx.restore();
}
function drawAnvil(ctx, layout, metal) {
    const { cx, cy, R } = layout;
    const y = cy + R * 0.72;
    const grd = ctx.createLinearGradient(cx, y, cx, y + R * 0.32);
    grd.addColorStop(0, metal.hi);
    grd.addColorStop(0.4, metal.mid);
    grd.addColorStop(1, metal.low);
    ctx.fillStyle = grd;
    round(ctx, cx - R * 0.62, y, R * 1.24, R * 0.26, 8);
    ctx.fill();
    ctx.strokeStyle = metal.rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * R * 0.16, y + 6);
        ctx.lineTo(cx + i * R * 0.16, y + R * 0.2);
        ctx.stroke();
    }
}
function drawCheeks(ctx, layout, metal) {
    const { cx, cy, R } = layout;
    const y = cy + R * 0.48;
    ctx.fillStyle = metal.low;
    round(ctx, cx - R * 0.62, y, R * 0.16, R * 0.32, 5);
    ctx.fill();
    round(ctx, cx + R * 0.46, y, R * 0.16, R * 0.32, 5);
    ctx.fill();
    ctx.fillStyle = metal.bolt;
    for (const x of [cx - R * 0.54, cx + R * 0.54]) {
        ctx.beginPath();
        ctx.arc(x, y + R * 0.08, 3.5, 0, TAU);
        ctx.fill();
    }
}
function drawWheel(ctx, sim, layout, metal, press, onlyBottom) {
    const { cx, cy, R } = layout;
    const teeth = statsOf(sim).teeth;
    ctx.save();
    ctx.translate(cx, cy + press);
    ctx.rotate(sim.angle);
    if (!onlyBottom) {
        ctx.fillStyle = metal.mid;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.7, 0, TAU);
        ctx.fill();
        ctx.lineWidth = Math.max(5, R * 0.075);
        ctx.strokeStyle = metal.low;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.62, 0, TAU);
        ctx.lineWidth = Math.max(1.5, R * 0.018);
        ctx.strokeStyle = metal.rim;
        ctx.stroke();
        // Five recessed steel panels, fixed to the rotating wheel.
        for (let i = 0; i < 5; i++) {
            const a = i * TAU / 5;
            ctx.save();
            ctx.rotate(a);
            ctx.fillStyle = metal.low;
            ctx.beginPath();
            ctx.moveTo(R * 0.22, -R * 0.06);
            ctx.lineTo(R * 0.49, -R * 0.19);
            ctx.lineTo(R * 0.55, -R * 0.08);
            ctx.lineTo(R * 0.29, R * 0.05);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        ctx.strokeStyle = metal.spoke;
        ctx.lineWidth = Math.max(3, R * 0.035);
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU;
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * R * 0.58, Math.sin(a) * R * 0.58);
        }
        ctx.stroke();
        ctx.fillStyle = metal.bolt;
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU + 0.3;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * R * 0.48, Math.sin(a) * R * 0.48, Math.max(2.5, R * 0.03), 0, TAU);
            ctx.fill();
        }
    }
    const burning = abilityTime(sim, "fire") > 0;
    for (let i = 0; i < teeth; i++) {
        const local = (i / teeth) * TAU;
        const world = mod(sim.angle + local);
        const nearBottom = world < 0.42 || world > TAU - 0.42;
        if (onlyBottom !== nearBottom)
            continue;
        ctx.save();
        ctx.rotate(local);
        const tw = Math.max(7, (R * 1.15) / teeth);
        const grd = ctx.createLinearGradient(-tw, 0, tw, 0);
        grd.addColorStop(0, metal.low);
        grd.addColorStop(0.35, burning ? "#f1591c" : metal.tooth);
        grd.addColorStop(1, burning ? "#ffe297" : metal.toothHi);
        if (burning) {
            const tip = R * (1.07 + (sim.reduced ? 0 : 0.07 * Math.sin(sim.time * 18 + i)));
            ctx.fillStyle = "#ff731f";
            ctx.beginPath();
            ctx.moveTo(-tw * 0.45, R * 0.9);
            ctx.quadraticCurveTo(-tw * 0.55, tip, tw * 0.18, tip);
            ctx.quadraticCurveTo(tw * 0.55, tip, tw * 0.45, R * 0.9);
            ctx.fill();
        }
        ctx.fillStyle = burning ? grd : metal.tooth;
        ctx.beginPath();
        ctx.moveTo(-tw * 0.55, R * 0.58);
        ctx.lineTo(tw * 0.55, R * 0.58);
        ctx.lineTo(tw * 0.39, R * 0.93);
        ctx.lineTo(tw * 0.12, R * 0.99);
        ctx.lineTo(-tw * 0.39, R * 0.95);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = metal.low;
        ctx.lineWidth = Math.max(1, R * 0.012);
        ctx.stroke();
        ctx.fillStyle = burning ? "#ffb46d" : metal.toothHi;
        ctx.beginPath();
        ctx.moveTo(-tw * 0.43, R * 0.61);
        ctx.lineTo(-tw * 0.21, R * 0.61);
        ctx.lineTo(-tw * 0.12, R * 0.94);
        ctx.lineTo(-tw * 0.31, R * 0.92);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();
}
function drawHubCap(ctx, layout, metal, press, angle) {
    const { cx, cy, R } = layout;
    ctx.save();
    ctx.translate(cx, cy + press);
    ctx.rotate(angle);
    ctx.fillStyle = metal.hub;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.16, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = metal.rim;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = metal.bolt;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.045, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(cx, cy + press);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.7, 0, TAU);
    ctx.clip();
    const sheen = ctx.createRadialGradient(-R * 0.25, -R * 0.38, 0, 0, 0, R * 0.9);
    sheen.addColorStop(0, "rgba(255,248,230,0.07)");
    sheen.addColorStop(0.45, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.restore();
}
function drawRocks(ctx, sim, layout, h) {
    const rocks = sim.rocks.filter((r) => r.on).sort((a, b) => b.pos - a.pos);
    const { dps } = statsOf(sim);
    for (const rock of rocks) {
        const at = rockAnchor(layout, h, rock.pos);
        const look = ROCK_LOOK[rock.type];
        const rad = rockRadius(layout.R, rock.type) * (1 + (hash(rock.seed, 9) - 0.5) * 0.12);
        const cycle = rockCycle(rock, dps);
        const crack = rock.seat === 0 ? Math.min(1, rock.age / cycle) : 0;
        const sx = 1 + rock.squash * 0.16;
        const sy = 1 - rock.squash * 0.2;
        ctx.save();
        ctx.translate(at.x, at.y);
        ctx.rotate(rock.spin + rock.pos * 0.4);
        ctx.scale(sx, sy);
        if (look.crystal) {
            ctx.shadowColor = look.glow ?? "rgba(120, 230, 220, 0.85)";
            ctx.shadowBlur = 18;
        }
        else if (rock.type === 3) {
            ctx.shadowColor = "rgba(255, 200, 80, 0.45)";
            ctx.shadowBlur = 12;
        }
        traceRock(ctx, rock.seed, rad, look.prism);
        ctx.fillStyle = look.base;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowColor = "transparent";
        ctx.save();
        traceRock(ctx, rock.seed, rad, look.prism);
        ctx.clip();
        // Angular faces instead of a glossy spherical highlight.
        ctx.fillStyle = look.lite;
        ctx.beginPath();
        ctx.moveTo(-rad, -rad * 0.5);
        ctx.lineTo(-rad * 0.18, -rad);
        ctx.lineTo(rad * 0.27, -rad * 0.36);
        ctx.lineTo(-rad * 0.12, rad * 0.1);
        ctx.lineTo(-rad * 0.78, rad * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = look.dark;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.78, rad * 0.25);
        ctx.lineTo(-rad * 0.12, rad * 0.1);
        ctx.lineTo(rad * 0.27, -rad * 0.36);
        ctx.lineTo(rad, -rad * 0.1);
        ctx.lineTo(rad * 0.8, rad);
        ctx.lineTo(-rad * 0.55, rad);
        ctx.closePath();
        ctx.fill();
        if (look.patina) {
            ctx.fillStyle = "#2f8f78";
            ctx.globalAlpha = 0.65;
            ctx.beginPath();
            ctx.ellipse(rad * 0.2, rad * 0.05, rad * 0.16, rad * 0.1, 0.4, 0, TAU);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        ctx.restore();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        traceRock(ctx, rock.seed, rad, look.prism);
        ctx.stroke();
        if (rock.variant) {
            const variant = ROCK_VARIANTS[rock.variant];
            ctx.save();
            traceRock(ctx, rock.seed, rad, look.prism);
            ctx.clip();
            ctx.strokeStyle = variant.color;
            ctx.fillStyle = variant.color;
            ctx.lineWidth = Math.max(2, rad * 0.12);
            if (rock.variant === "armored") {
                ctx.beginPath();
                ctx.moveTo(-rad, -rad * 0.15);
                ctx.lineTo(0, rad * 0.12);
                ctx.lineTo(rad, -rad * 0.15);
                ctx.moveTo(-rad, rad * 0.2);
                ctx.lineTo(0, rad * 0.47);
                ctx.lineTo(rad, rad * 0.2);
                ctx.stroke();
            } else {
                for (let i = 0; i < 6; i++) {
                    const x = (hash(rock.seed, i + 50) - 0.5) * rad * 1.5;
                    const y = (hash(rock.seed, i + 56) - 0.5) * rad * 1.5;
                    ctx.beginPath();
                    ctx.arc(x, y, Math.max(1.5, rad * 0.09), 0, TAU);
                    ctx.fill();
                }
            }
            ctx.restore();
        }
        if (rock.layered || rock.forkGeode) {
            const exposed = rock.coreRemaining !== null;
            traceRock(ctx, rock.seed, rad * (exposed ? 0.76 : 0.46), true);
            ctx.fillStyle = exposed ? "#83f1ff" : rock.forkGeode ? "#6ec8ff" : "#244960";
            ctx.fill();
            ctx.strokeStyle = "#b1d3ed";
            ctx.stroke();
        }
        if (crack > 0.28 && rock.coreRemaining === null) {
            ctx.strokeStyle = look.dark;
            ctx.globalAlpha = Math.min(0.9, (crack - 0.28) * 1.4);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            const lines = 2 + Math.floor(crack * 3);
            for (let i = 0; i < lines; i++) {
                const a = hash(rock.seed, 20 + i) * TAU;
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * rad * (0.45 + crack * 0.4), Math.sin(a) * rad * 0.7);
            }
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
        ctx.restore();
    }
}
function traceRock(ctx, seed, rad, prism) {
    if (prism) {
        ctx.beginPath();
        ctx.moveTo(0, -rad * 1.15);
        ctx.lineTo(rad * 0.78, -rad * 0.36);
        ctx.lineTo(rad * 0.56, rad * 0.54);
        ctx.lineTo(0, rad * 1.04);
        ctx.lineTo(-rad * 0.56, rad * 0.54);
        ctx.lineTo(-rad * 0.78, -rad * 0.36);
        ctx.closePath();
        return;
    }
    const n = 8;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU - Math.PI / 2;
        const j = 0.74 + hash(seed, i) * 0.4;
        const x = Math.cos(a) * rad * j;
        const y = Math.sin(a) * rad * j * 0.92;
        if (i === 0)
            ctx.moveTo(x, y);
        else
            ctx.lineTo(x, y);
    }
    ctx.closePath();
}
function drawBin(ctx, sim, layout, metal) {
    const { cx, cy, R } = layout;
    const y = cy + R * 1.02;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.72, y);
    ctx.lineTo(cx + R * 0.72, y);
    ctx.lineTo(cx + R * 0.5, y + R * 0.36);
    ctx.lineTo(cx - R * 0.5, y + R * 0.36);
    ctx.closePath();
    ctx.fillStyle = "#120e0b";
    ctx.fill();
    if (sim.binGlow > 0) {
        ctx.fillStyle = `rgba(240, 180, 41, ${0.28 * sim.binGlow})`;
        ctx.fill();
    }
    ctx.strokeStyle = metal.rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    const coins = Math.min(8, 2 + Math.floor(Math.log10(sim.gold + 12)));
    for (let i = 0; i < coins; i++) {
        const x = cx - R * 0.28 + hash(i + 2, 3) * R * 0.56;
        const bob = Math.sin(sim.time * 2.2 + i) * 1.4;
        const yy = y + R * 0.12 + hash(i, 6) * R * 0.14 + bob;
        ctx.fillStyle = i % 2 === 0 ? "#f0b429" : "#ffe08a";
        ctx.beginPath();
        ctx.ellipse(x, yy, R * 0.055, R * 0.038, hash(i, 7) - 0.5, 0, TAU);
        ctx.fill();
    }
}
function drawParticles(ctx, sim) {
    for (const p of sim.particles) {
        if (!p.on)
            continue;
        const a = Math.max(0, p.life / p.max);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = a;
        if (p.kind === "spark") {
            ctx.strokeStyle = `rgb(${p.r},${p.g},${p.b})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-p.size, 0);
            ctx.lineTo(p.size, 0);
            ctx.stroke();
        }
        else if (p.kind === "gold") {
            ctx.fillStyle = "#ffe08a";
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.62, 0, 0, TAU);
            ctx.fill();
        }
        else if (p.kind === "dust") {
            ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${0.18 * a})`;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, TAU);
            ctx.fill();
        }
        else {
            ctx.fillStyle = `rgb(${p.r},${p.g},${p.b})`;
            ctx.beginPath();
            ctx.moveTo(-p.size, p.size * 0.35);
            ctx.lineTo(p.size * 0.85, 0);
            ctx.lineTo(-p.size * 0.15, -p.size * 0.9);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }
    ctx.globalAlpha = 1;
}
function drawFloaters(ctx, sim) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of sim.floaters) {
        if (!f.on)
            continue;
        const t = 1 - f.life / f.max;
        const alpha = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
        const scale = 0.85 + Math.sin(Math.min(1, t * 3) * Math.PI) * 0.25;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `800 18px system-ui, "Segoe UI", sans-serif`;
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(20,14,8,0.75)";
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = "#ffe08a";
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
    }
    ctx.globalAlpha = 1;
}
function drawTap(ctx, sim) {
    const a = sim.tapT / 0.28;
    ctx.strokeStyle = `rgba(255, 224, 138, ${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sim.tapX, sim.tapY, (1 - a) * 28 + 6, 0, TAU);
    ctx.stroke();
}
function round(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}
function layoutOf(sim, w, h) {
    return sceneLayout(w, h, statsOf(sim).radius);
}

// 8. Simulazione · rocce, effetti, progressione e ciclo di gioco
function blankRock() {
    return { on: false, type: 0, variant: null, forkGeode: false, layered: false, coreRemaining: null, age: 0, seat: 0, pos: 0, squash: 0, seed: 1, spin: 0 };
}
function blankParticle() {
    return {
        on: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        max: 1,
        size: 2,
        rot: 0,
        vr: 0,
        kind: "chip",
        r: 180,
        g: 170,
        b: 150,
    };
}
function blankFloater() {
    return { on: false, x: 0, y: 0, life: 0, max: 1, text: "" };
}
function takeParticle(sim) {
    let slot = sim.particles.find((p) => !p.on);
    if (!slot) {
        slot = sim.particles[0];
        for (const p of sim.particles)
            if (p.life < slot.life)
                slot = p;
    }
    slot.on = true;
    return slot;
}
function takeFloater(sim) {
    let slot = sim.floaters.find((f) => !f.on);
    if (!slot)
        slot = sim.floaters[0];
    slot.on = true;
    return slot;
}
function spawnRock(sim, seat, pos) {
    const rock = sim.rocks.find((r) => !r.on);
    if (!rock)
        return;
    rock.on = true;
    const sum = sumLevels(sim.levels);
    rock.type = rollType(sum);
    rock.variant = rollVariant(sum, rock.type);
    rock.forkGeode = false;
    rock.layered = rock.type === ABYSS_VEIN && veinIndex(sum) === ABYSS_VEIN && Math.random() < LAYERED_CHANCE;
    rock.coreRemaining = null;
    rock.age = 0;
    rock.seat = seat;
    rock.pos = pos;
    rock.squash = 0;
    rock.seed = Math.random() * 999 + 1;
    rock.spin = (Math.random() - 0.5) * 0.6;
}
function forkTime(sim) {
    return veinIndex(sumLevels(sim.levels)) === IRON_VEIN ? Math.max(0, sim.forkUntil - sim.time) : 0;
}
function chooseFork(sim, route) {
    if (saveStatus.conflict || !forkTime(sim) || (route !== "quick" && route !== "geode")) return false;
    const seat = activeRock(sim)?.seat;
    const next = sim.rocks.find(rock => rock.on && rock.seat === seat + 1);
    if (!next) return false;
    next.type = IRON_VEIN;
    next.variant = route === "quick" ? "friable" : "armored";
    next.forkGeode = route === "geode";
    next.layered = false;
    next.coreRemaining = null;
    sim.forkUntil = 0;
    sim.sessionUsage[route]++;
    return true;
}
function activeRock(sim) {
    let best = null;
    for (const rock of sim.rocks) {
        if (!rock.on)
            continue;
        if (!best || rock.seat < best.seat)
            best = rock;
    }
    return best;
}
function burst(sim, x, y, kind, count, rgb, speed) {
    const n = sim.reduced ? Math.max(1, Math.floor(count * 0.45)) : count;
    for (let i = 0; i < n; i++) {
        const p = takeParticle(sim);
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.4 + Math.random() * 0.8);
        p.kind = kind;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(a) * s;
        p.vy = Math.sin(a) * s - (kind === "gold" ? 40 : 20);
        p.life = kind === "spark" ? 0.18 + Math.random() * 0.12 : 0.35 + Math.random() * 0.4;
        p.max = p.life;
        p.size = kind === "spark" ? 4 + Math.random() * 6 : 2.5 + Math.random() * 4;
        p.rot = Math.random() * 6;
        p.vr = (Math.random() - 0.5) * 10;
        p.r = rgb.r;
        p.g = rgb.g;
        p.b = rgb.b;
    }
}
function earn(sim, gain) {
    sim.gold += gain;
    sim.lifetime += gain;
    sim.runGold += gain;
}
function shatter(sim, rock, w, h) {
    const stats = statsOf(sim);
    const def = ROCKS[rock.type];
    const geodeMultiplier = shopMultiplier(sim, "geologist");
    const geodeChance = Math.min(LUCK_MAX, Math.max(stats.luckChance, geodeMultiplier > 1 ? 0.04 : 0) * geodeMultiplier);
    const geode = rock.forkGeode || Math.random() < geodeChance;
    const variant = ROCK_VARIANTS[rock.variant];
    const breakGold = rock.forkGeode ? 1 : variant?.breakGold ?? 1;
    const geodeGold = rock.forkGeode ? FORK_GEODE_REWARD : geode ? stats.geodeMul : 1;
    const gain = def.gold * stats.value * stats.shardMul *
        overcrushFor(rock.type, stats.dps, variant?.hardness) * breakGold *
        specialtyGold(sim.specialization, rock.type, geodeGold) * permanentMultiplier(sim, "ore") *
        (geode ? permanentMultiplier(sim, "geode") : 1) * shopMultiplier(sim, "rocks") * shopMultiplier(sim, "gold");
    earn(sim, gain);
    sim.stats.rocks++;
    recordMineral(sim, rock);
    if (veinIndex(sumLevels(sim.levels)) === IRON_VEIN) {
        sim.ironBreaks++;
        if (sim.ironBreaks >= FORK_FIRST && (sim.ironBreaks - FORK_FIRST) % FORK_INTERVAL === 0 && !forkTime(sim)) {
            sim.forkUntil = sim.time + FORK_WINDOW;
            sim.sessionUsage.forks++;
        }
    }
    if (rock.type === ETHER_VEIN) {
        sim.stats.etherRocks++;
        if (sim.stats.etherRocks === ETHER_GOAL_ROCKS && !sim.ach.includes(ETHER_GOAL_ID))
            unlockGoal(sim, GOALS.find(g => g.id === ETHER_GOAL_ID));
    }
    if (rock.type === ABYSS_PRISM)
        sim.stats.abyssPrisms++;
    const solarGeode = rock.type === SOLAR_GEODE;
    const solarGoal = solarGeode && !sim.ach.includes("solarGeodes1")
        ? GOALS.find(g => g.id === "solarGeodes1") : null;
    if (solarGeode)
        sim.stats.solarGeodes++;
    if (solarGoal)
        unlockGoal(sim, solarGoal);
    if (geode || solarGeode)
        sim.stats.geodes++;
    sim.binGlow = 1;
    sim.flash = Math.min(1, 0.4 + rock.type * 0.12);
    if (!sim.reduced)
        sim.trauma = Math.min(1, sim.trauma + 0.28 + rock.type * 0.08);
    sim.sfxFracture = { variant: rock.variant, rare: geode || solarGeode || rock.type === ABYSS_PRISM };
    if (w > 20 && h > 20) {
        const layout = layoutOf(sim, w, h);
        const at = rockAnchor(layout, h, rock.pos);
        const look = ROCK_LOOK[rock.type];
        burst(sim, at.x, at.y, "chip", 10 + rock.type * 2, look.rgb, 160 + rock.type * 20);
        burst(sim, at.x, at.y, "spark", 6, { r: 255, g: 220, b: 150 }, 220);
        burst(sim, at.x, at.y, "gold", 8, { r: 255, g: 214, b: 120 }, 90);
        const floater = takeFloater(sim);
        floater.x = at.x;
        floater.y = at.y - layout.R * 0.15;
        floater.life = 0.9;
        floater.max = 0.9;
        floater.text = solarGeode ? `Geode solare · ${formatGain(gain)}` : geode ? `${formatGain(gain)}!` : formatGain(gain);
        if (solarGoal && !sim.reduced) {
            burst(sim, at.x, at.y, "gold", 24, { r: 255, g: 192, b: 72 }, 230);
            burst(sim, at.x, at.y, "spark", 14, { r: 255, g: 243, b: 184 }, 300);
        }
        if (geode) {
            burst(sim, at.x, at.y, "gold", 16, { r: 255, g: 236, b: 160 }, 150);
            burst(sim, at.x, at.y, "spark", 8, { r: 255, g: 245, b: 200 }, 260);
        }
    }
    if (geode) {
        sim.flash = 1;
        if (!sim.reduced)
            sim.trauma = Math.min(1, sim.trauma + 0.2);
    }
    const seat = rock.seat;
    rock.on = false;
    for (const other of sim.rocks) {
        if (other.on && other.seat > seat)
            other.seat -= 1;
    }
}
let singleton = null;
function createSim(reduced) {
    if (singleton)
        return singleton;
    const saved = loadSave();
    const ach = knownGoals(saved.ach);
    const sim = {
        gold: saved.gold,
        lifetime: saved.lifetime,
        runGold: saved.runGold,
        specialization: saved.specialization,
        abilities: saved.abilities,
        permanent: saved.permanent,
        shopBoost: saved.shopBoost,
        stats: { ...saved.stats },
        collection: saved.collection,
        ach,
        achBonus: goalBonus(ach),
        shards: saved.shards,
        goalT: 0.5,
        rebirths: saved.rebirths,
        combo: 1,
        comboT: 0,
        buyMode: 1,
        levels: { ...saved.levels },
        lastSeen: saved.lastSeen,
        muted: saved.muted,
        reduced,
        time: 0,
        ironBreaks: 0,
        forkUntil: 0,
        sessionUsage: {
            forks: 0, quick: 0, geode: 0,
            multitap: 0, boostedTaps: 0, multitapBonusGold: 0,
            multitapWindowUses: 0, multitapWindowSeconds: 0,
            fire: 0, fireBonusSeconds: 0,
            fireWindowUses: 0, fireWindowSeconds: 0,
        },
        angle: Math.random() * Math.PI,
        toothPhase: 0,
        trauma: 0,
        flash: 0,
        binGlow: 0,
        banner: null,
        bannerT: 0,
        offline: null,
        rocks: Array.from({ length: 5 }, blankRock),
        particles: Array.from({ length: 180 }, blankParticle),
        floaters: Array.from({ length: 14 }, blankFloater),
        tapCd: 0,
        tapT: 0,
        tapX: 0,
        tapY: 0,
        saveAcc: 0,
        sfxFracture: null,
    };
    const away = applyOffline(sim);
    if (away.gold >= 8 && away.seconds >= 30)
        sim.offline = away;
    for (let i = 0; i < 3; i++)
        spawnRock(sim, i, i);
    const active = activeRock(sim);
    if (active)
        active.age = rockCycle(active, statsOf(sim).dps) * 0.62;
    singleton = sim;
    persist(sim);
    if (saveStatus.recoveredFrom) notify(sim, "Partita recuperata: " + copyLabels[saveStatus.recoveredFrom], 8);
    return sim;
}
function applyOffline(sim, now = Date.now()) {
    let elapsed = (now - sim.lastSeen) / 1000;
    if (!Number.isFinite(elapsed) || elapsed < 0)
        elapsed = 0;
    elapsed = Math.min(OFFLINE_CAP, elapsed);
    sim.lastSeen = now;
    if (elapsed < 8)
        return { gold: 0, seconds: elapsed };
    const gold = theoreticalGps(sim) * elapsed * OFFLINE_EFF * permanentMultiplier(sim, "night");
    earn(sim, gold);
    return { gold, seconds: elapsed };
}
function dismissOffline(sim) {
    sim.offline = null;
}
function tryBuy(sim, id) {
    const n = buyQty(id, sim.levels[id], sim.gold, sim.buyMode);
    const price = bulkCost(id, sim.levels[id], n);
    if (n < 1 || sim.gold < price)
        return false;
    const before = veinIndex(sumLevels(sim.levels));
    const data = currentSave(sim);
    const gold = data.gold - price;
    const levels = { ...data.levels, [id]: data.levels[id] + n };
    if (!writeSave({ ...data, gold, levels })) return false;

    sim.gold = gold;
    sim.levels = levels;
    sim.lastSeen = data.lastSeen;
    sim.saveAcc = 0;
    const after = veinIndex(sumLevels(levels));
    sim.flash = 1;
    if (!sim.reduced)
        sim.trauma = Math.min(1, sim.trauma + 0.34);
    if (after !== before) {
        sim.banner = `Nuova vena: ${VEINS[after].name}`;
        sim.bannerT = 3.6;
        if (!sim.reduced)
            sim.trauma = Math.min(1, sim.trauma + 0.5);
    }
    return true;
}
function notify(sim, text, seconds = 4) {
    sim.banner = text;
    sim.bannerT = seconds;
}
function cycleBuyMode(sim) {
    sim.buyMode = sim.buyMode === 1 ? 10 : sim.buyMode === 10 ? 0 : 1;
}
function abilityAvailable(sim, id) {
    return sumLevels(sim.levels) >= VEIN_AT[ABILITIES[id].vein];
}
function abilityTime(sim, id, now = Date.now()) {
    if (!abilityAvailable(sim, id)) return 0;
    return Math.max(0, (sim.abilities[id].readyAt - now) / 1000 - ABILITIES[id].cooldown);
}
function abilityOpportunity(sim, id) {
    const rock = activeRock(sim);
    if (!rock || rock.coreRemaining !== null) return "";
    if (id === "multitap") {
        if (rock.pos > 0.75) return "";
        if (rock.variant === "friable") return "Ora: ×10 oro al tocco";
        if (sim.comboT > 0 && sim.combo >= 1.4) return "Combo pronta: ×10 oro al tocco";
        return "";
    }
    if (rock.pos >= 0.82) return "";
    const remaining = rockCycle(rock, statsOf(sim).dps) - rock.age;
    if (remaining < 1) return "";
    if (rock.variant === "armored") return "Corazzata: accelera la rottura";
    return remaining >= 3 ? "Roccia lenta: accelera la rottura" : "";
}
function useAbility(sim, id, now = Date.now()) {
    const data = currentSave(sim);
    const ability = data.abilities[id];
    const { cost, duration, cooldown } = ABILITIES[id];
    if (!abilityAvailable(sim, id) || ability.readyAt > now) return false;
    const activatedInWindow = ability.unlocked && !!abilityOpportunity(sim, id);
    if (ability.unlocked) {
        ability.readyAt = now + (duration + cooldown) * 1000;
    } else {
        if (sim.gold < cost) return false;
        data.gold -= cost;
        ability.unlocked = true;
    }
    if (!writeSave(data)) return false;
    if (ability.readyAt > now) sim.sessionUsage[id]++;
    if (activatedInWindow) sim.sessionUsage[id + "WindowUses"]++;
    sim.abilities = data.abilities;
    sim.gold = data.gold;
    sim.lastSeen = data.lastSeen;
    sim.saveAcc = 0;
    return true;
}
function tapSim(sim, x, y, w, h) {
    sim.tapX = x;
    sim.tapY = y;
    sim.tapT = 0.28;
    if (sim.tapCd > 0)
        return false;
    const active = activeRock(sim);
    if (!active || active.pos > 0.75)
        return false;
    sim.tapCd = TAP_COOLDOWN;
    sim.combo = Math.min(COMBO_MAX, (sim.comboT > 0 ? sim.combo : 1) + COMBO_STEP);
    sim.comboT = COMBO_WINDOW * permanentMultiplier(sim, "combo");
    const stats = statsOf(sim);
    const cycle = rockCycle(active, stats.dps);
    const gain = ROCKS[active.type].gold * stats.value * stats.shardMul * TAP_GOLD * sim.combo *
        (ROCK_VARIANTS[active.variant]?.tapGold ?? 1) * permanentMultiplier(sim, "hand") * shopMultiplier(sim, "taps") * shopMultiplier(sim, "gold");
    const boosted = abilityTime(sim, "multitap") > 0;
    if (boosted) sim.sessionUsage.boostedTaps++;
    const tapGold = boosted ? gain * ABILITIES.multitap.multiplier : gain;
    if (boosted) sim.sessionUsage.multitapBonusGold += tapGold - gain;
    earn(sim, tapGold);
    const crit = Math.random() < TAP_CRIT;
    sim.stats.taps++;
    if (crit)
        sim.stats.crits++;
    sim.stats.maxCombo = Math.max(sim.stats.maxCombo, sim.combo);
    if (active.coreRemaining !== null) active.coreRemaining = 0;
    else active.age = crit ? cycle : Math.min(cycle, active.age + Math.max(0.12, cycle * TAP_ADVANCE * sim.combo));
    active.squash = 1;
    if (!sim.reduced)
        sim.trauma = Math.min(1, sim.trauma + (crit ? 0.3 : 0.16));
    if (w > 20) {
        const layout = layoutOf(sim, w, h);
        const at = rockAnchor(layout, h, active.pos);
        burst(sim, at.x, at.y, "spark", crit ? 10 : 5, { r: 255, g: 230, b: 170 }, 200);
        burst(sim, at.x, at.y, "chip", 4, ROCK_LOOK[active.type].rgb, 140);
        const floater = takeFloater(sim);
        floater.x = at.x + (Math.random() - 0.5) * 30;
        floater.y = at.y - layout.R * 0.3;
        floater.life = 0.6;
        floater.max = 0.6;
        floater.text = crit ? `Critico! ${formatGain(tapGold)}` : formatGain(tapGold);
    }
    return true;
}
function respawn(sim, ageFrac) {
    sim.forkUntil = 0;
    sim.ironBreaks = 0;
    sim.banner = null;
    sim.bannerT = 0;
    sim.offline = null;
    sim.combo = 1;
    sim.comboT = 0;
    sim.angle = 0;
    sim.toothPhase = 0;
    sim.flash = 0;
    sim.binGlow = 0;
    for (const rock of sim.rocks)
        rock.on = false;
    for (const p of sim.particles)
        p.on = false;
    for (const f of sim.floaters)
        f.on = false;
    for (let i = 0; i < 3; i++)
        spawnRock(sim, i, i);
    const active = activeRock(sim);
    if (active)
        active.age = rockCycle(active, statsOf(sim).dps) * ageFrac;
}
function resetSim(sim) {
    return commitSave(sim, { ...defaultSave(), muted: sim.muted });
}
function rebirth(sim, choice) {
    if (choice !== "steady" && choice !== "rare") return false;
    const gain = rebirthGain(sim.runGold);
    if (gain < 1)
        return false;
    const data = {
        ...currentSave(sim),
        gold: 0,
        runGold: 0,
        levels: defaultSave().levels,
        shards: sim.shards + gain,
        shopBoost: null,
        rebirths: sim.rebirths + 1,
        specialization: choice,
    };
    if (!commitSave(sim, data)) return false;
    sim.banner = `Rinascita: +${gain} ${gain === 1 ? "gemma" : "gemme"}`;
    sim.bannerT = 3.6;
    return true;
}
function step(sim, dt, w, h) {
    sim.time += dt;
    if (sim.forkUntil && !forkTime(sim)) sim.forkUntil = 0;
    sim.tapCd = Math.max(0, sim.tapCd - dt);
    sim.tapT = Math.max(0, sim.tapT - dt);
    sim.goalT -= dt;
    if (sim.goalT <= 0) {
        sim.goalT = 0.5;
        checkGoals(sim);
    }
    if (sim.comboT > 0) {
        sim.comboT -= dt;
        if (sim.comboT <= 0)
            sim.combo = 1;
    }
    sim.flash = Math.max(0, sim.flash - dt * 1.5);
    sim.binGlow = Math.max(0, sim.binGlow - dt * 0.55);
    sim.trauma = sim.reduced ? 0 : Math.max(0, sim.trauma - dt * 1.45);
    if (sim.bannerT > 0) {
        sim.bannerT -= dt;
        if (sim.bannerT <= 0)
            sim.banner = null;
    }
    sim.saveAcc += dt;
    const stats = statsOf(sim);
    const teeth = Math.max(1, stats.teeth);
    sim.angle = (sim.angle + stats.rps * Math.PI * 2 * dt) % (Math.PI * 2);
    sim.toothPhase += stats.rps * teeth * dt;
    let hits = Math.floor(sim.toothPhase);
    sim.toothPhase -= hits;
    if (hits > 6)
        hits = 6;
    for (const rock of sim.rocks) {
        if (!rock.on)
            continue;
        const k = 1 - Math.exp(-11 * dt);
        rock.pos += (rock.seat - rock.pos) * k;
        rock.squash = Math.max(0, rock.squash - dt * 3.2);
    }
    const active = activeRock(sim);
    const now = Date.now();
    for (const id of ABILITY_IDS) {
        const ability = sim.abilities[id];
        if (ability.unlocked && ability.readyAt <= now && abilityOpportunity(sim, id))
            sim.sessionUsage[id + "WindowSeconds"] += dt;
    }
    if (active?.coreRemaining != null) {
        active.coreRemaining -= dt;
        if (active.coreRemaining <= 0) shatter(sim, active, w, h);
    } else if (active && active.pos < 0.82) {
        if (hits > 0 && active.pos < 0.45) {
            active.squash = Math.min(1, 0.45 + hits * 0.2);
            if (!sim.reduced && hits > 0)
                sim.trauma = Math.min(1, sim.trauma + 0.045 * Math.min(hits, 2));
            if (w > 20 && h > 20) {
                const at = rockAnchor(layoutOf(sim, w, h), h, active.pos);
                burst(sim, at.x, at.y - 6, "chip", 3, ROCK_LOOK[active.type].rgb, 110);
                burst(sim, at.x, at.y - 8, "spark", 2, { r: 255, g: 210, b: 140 }, 160);
            }
        }
        const fireSeconds = Math.min(dt, abilityTime(sim, "fire"));
        if (fireSeconds > 0)
            sim.sessionUsage.fireBonusSeconds += fireSeconds * (ABILITIES.fire.multiplier - 1);
        active.age += dt + fireSeconds * (ABILITIES.fire.multiplier - 1);
        const cycle = rockCycle(active, stats.dps);
        if (active.age >= cycle) {
            if (active.layered) {
                active.coreRemaining = Math.max(CORE_MIN_WINDOW, 1 / stats.rps);
                sim.sfxFracture = { variant: "armored", rare: false };
                notify(sim, "Nucleo esposto · tocca per romperlo", 0.9);
            } else shatter(sim, active, w, h);
        }
    }
    const alive = sim.rocks.filter((r) => r.on);
    const cap = Math.min(4, 3 + Math.floor(sim.levels.size / 12));
    if (alive.length < cap) {
        const maxSeat = alive.reduce((m, r) => Math.max(m, r.seat), -1);
        spawnRock(sim, maxSeat + 1, maxSeat + 1.65);
    }
    for (const p of sim.particles) {
        if (!p.on)
            continue;
        p.life -= dt;
        if (p.life <= 0) {
            p.on = false;
            continue;
        }
        if (p.kind === "gold")
            p.vy -= 70 * dt;
        else if (p.kind === "dust")
            p.vy -= 12 * dt;
        else
            p.vy += (p.kind === "spark" ? 180 : 680) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.vx *= 1 - Math.min(1, 1.4 * dt);
    }
    for (const f of sim.floaters) {
        if (!f.on)
            continue;
        f.life -= dt;
        if (f.life <= 0)
            f.on = false;
        else
            f.y -= 42 * dt;
    }
    if (!sim.reduced && Math.random() < dt * 5 && w > 20) {
        const p = takeParticle(sim);
        p.kind = "dust";
        p.x = Math.random() * w;
        p.y = h * (0.15 + Math.random() * 0.7);
        p.vx = (Math.random() - 0.5) * 12;
        p.vy = -8 - Math.random() * 14;
        p.life = 1.6 + Math.random();
        p.max = p.life;
        p.size = 1.2 + Math.random() * 1.8;
        p.rot = 0;
        p.vr = 0;
        p.r = 210;
        p.g = 190;
        p.b = 160;
    }
}

// 9. Interfaccia · dati visualizzati, controlli, avvio e aggiornamenti
function rockQueue(sim, vein, dps) {
    const current = activeRock(sim);
    const next = sim.rocks.find(rock => rock.on && rock.seat === current?.seat + 1);
    if (!current || (vein !== IRON_VEIN && !current.variant && !next?.variant && !current.layered && !next?.layered)) return null;
    return {
        current,
        next,
        resistance: Math.round(100 * Math.max(0, 1 - current.age / rockCycle(current, dps))),
        exposed: current.coreRemaining !== null,
    };
}
function nextMilestone(sim, sum, nextVein, costs, qty) {
    if (sum === 0) {
        const first = UPGRADE_IDS.reduce((best, id) =>
            qty[id] > 0 && (!best || costs[id] < costs[best]) ? id : best, null);
        const price = costs[first];
        const quantity = qty[first] > 1 ? " ×" + qty[first] : "";
        const missing = Math.ceil(price - sim.gold);
        return {
            label: "Primo acquisto · " + UPGRADES[first].name + quantity,
            detail: missing > 0 ? "Mancano " + formatGold(missing) + " oro" : "Disponibile · " + formatGold(price) + " oro",
            suggestedUpgrade: missing <= 0 ? first : null,
        };
    }
    const missing = VEIN_AT[nextVein] - sum;
    const label = nextVein === ABILITIES.multitap.vein ? "Rame · Multitocco"
        : nextVein === IRON_VEIN ? "Ferro · Bivio e Denti infuocati" : VEINS[nextVein].vein;
    return {
        label: missing > 0 ? "Prossima · " + label : "Tutte le vene sbloccate",
        detail: missing === 1 ? "Manca 1 livello" : missing > 1 ? "Mancano " + missing + " livelli" : "",
        suggestedUpgrade: null,
    };
}
function snapshot(sim) {
    const sum = sumLevels(sim.levels);
    const vein = veinIndex(sum);
    const stats = statsOf(sim);
    const costs = {};
    const qty = {};
    let offlineUpgrade = null;
    for (const id of UPGRADE_IDS) {
        qty[id] = buyQty(id, sim.levels[id], sim.gold, sim.buyMode);
        costs[id] = bulkCost(id, sim.levels[id], qty[id]);
        if (sim.offline && qty[id] > 0 && (!offlineUpgrade || costs[id] < offlineUpgrade.price))
            offlineUpgrade = { id, price: costs[id], qty: qty[id] };
    }
    const displayVein = Math.min(vein + 1, VEINS.length - 1);
    const milestone = nextMilestone(sim, sum, displayVein, costs, qty);
    const mineral = VEINS[displayVein];
    const goldBase = ROCKS[displayVein].gold;
    const solarMilestone = vein === SOLAR_VEIN
        ? sum < SOLAR_GLOW_LEVEL ? "184 livelli · Anello solare sulla ruota"
            : !sim.stats.solarReward ? "186 livelli · Oro per un potenziamento"
            : "Premio solare riscattato"
        : "";
    const gain = rebirthGain(sim.runGold);
    const rebirthGoldToNext = Math.max(0, Math.ceil(REBIRTH_DIV * Math.pow(gain + 1, 1 / REBIRTH_EXP) - sim.runGold));
    return {
        forkTime: Math.ceil(forkTime(sim)),
        rockQueue: rockQueue(sim, vein, stats.dps),
        solarMilestone,
        specialization: sim.specialization === "steady" ? "Specializzazione · Produzione costante (+15% oro)" :
            sim.specialization === "rare" ? "Specializzazione · Cercatore di rarità (+30% premio geodi; ×2 oro rocce rare)" : "",
        etherMilestone: vein === ETHER_VEIN
            ? sim.ach.includes(ETHER_GOAL_ID) ? "Maestro dell’Eterea · Alone sbloccato"
            : `Maestro dell’Eterea · ${Math.min(sim.stats.etherRocks, ETHER_GOAL_ROCKS)}/${ETHER_GOAL_ROCKS} eteriti`
            : "",
        offlineUpgrade,
        rebirthGoldToNext,
        gold: sim.gold,
        baseGps: theoreticalGps(sim, stats),
        levels: { ...sim.levels },
        costs,
        lines: {
            power: `Danno ${stats.dmg.toLocaleString("it-IT", {
                maximumFractionDigits: stats.dmg < 10 ? 1 : 0,
                minimumFractionDigits: stats.dmg < 10 ? 1 : 0,
            })}`,
            speed: `${stats.rps.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} giri/s`,
            size: `${stats.teeth} denti`,
            value: `×${stats.value.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            luck: `${Math.round(stats.luckChance * 100)}% geodi ×${(stats.geodeMul * permanentMultiplier(sim, "geode")).toLocaleString("it-IT", { maximumFractionDigits: 1 })}`,
        },
        vein,
        veinName: VEINS[vein].vein,
        machine: VEINS[vein].machine,
        progress: veinProgress(sum),
        nextLabel: milestone.label,
        nextLevels: milestone.detail,
        suggestedUpgrade: milestone.suggestedUpgrade,
        nextReward: vein >= IRON_VEIN
            ? `Roccia prevalente: ${mineral.mineral ?? mineral.name.toLowerCase()} · ${goldBase.toLocaleString("it-IT")} oro base` : "",
        nextRare: displayVein >= ABYSS_VEIN
            ? `Raro: prisma abissale (${Math.round(ABYSS_PRISM_CHANCE * 100)}%)` : "",
        muted: sim.muted,
        offline: sim.offline,
        banner: sim.banner,
        qty,
        buyMode: sim.buyMode,
        combo: sim.comboT > 0 ? sim.combo : 1,
        shards: sim.shards,
        shardBonus: Math.round(shardBonus(sim.shards) * 100),
        rebirthGain: gain,
        rebirthNeed: REBIRTH_DIV,
        rebirthWorth: rebirthWorth(sim.runGold, sim.shards),
        rebirthBonusAfter: Math.round(shardBonus(sim.shards + gain) * 100),
        saveOk: saveStatus.ok,
        stats: { ...sim.stats },
        rebirths: sim.rebirths,
        goals: goalViews(goalCtx(sim), sim.ach),
        achCount: sim.ach.length,
        achBonus: Math.round(sim.achBonus * 100),
    };
}
function upgradeList() {
    return UPGRADE_IDS;
}
async function acquireSaveSession() {
    try {
        if (!navigator.locks?.request) return undefined;
        return await new Promise((resolve, reject) => {
            navigator.locks.request(SAVE_KEY + '-exclusive', { ifAvailable: true }, lock => {
                if (!lock) { resolve(false); return; }
                return new Promise(release => resolve(release));
            }).catch(reject);
        });
    } catch {
        return undefined;
    }
}
;(async () => {
  // Hold an exclusive browser lock for the entire active session.
  const lockError = message => {
    const panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#171717;color:white;display:grid;place-content:center;padding:24px;text-align:center;gap:16px';
    const text = document.createElement('p'); text.textContent = message;
    const retry = document.createElement('button'); retry.textContent = 'Ricarica'; retry.onclick = () => location.reload();
    panel.append(text,retry); document.body.append(panel);
    document.querySelector('main').inert = true;
    retry.focus();
  };
  const session = await acquireSaveSession();
  if (session === false) {
    lockError('GRAVER è già aperto in un’altra scheda. Chiudi l’altra scheda e ricarica.');
    return;
  }
  let releaseLock = session;
  try {
    const storage = window.localStorage;
    const probeKey = SAVE_KEY + '-probe-' + Math.random().toString(36).slice(2);
    storage.setItem(probeKey, '1');
    const writable = storage.getItem(probeKey) === '1';
    storage.removeItem(probeKey);
    if (!writable) throw Error('Storage unavailable');
    saveStorage = storage;
  } catch {
    releaseLock?.();
    releaseLock = undefined;
    temporarySession = true;
    const memory = new Map();
    saveStorage = {
      getItem: key => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, value),
    };
  }
  const $ = (s) => document.querySelector(s)
  const ic = (d) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
  const ICONS = {
    power: ic('<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>'),
    speed: ic('<path d="m12 14 4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>'),
    size: ic('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>'),
    value: ic('<circle cx="8" cy="8" r="6"/><path d="M18.1 10.4A6 6 0 1 1 10.4 18.1"/>'),
    luck: ic('<path d="M6 3h12l4 6-10 13L2 9z"/>'),
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const sim = createSim(reduced)
  setMuted(sim.muted)
  const canvas = $('#c'), box = $('#box'), ctx = canvas.getContext('2d')
  let view = null, armReset = false
  const rebDialog = $('#reb-dialog'), rebError = $('#reb-error'), rebConfirm = $('#reb-confirm')

  // Creazione dei pulsanti dei potenziamenti
  const btns = {}
  for (const id of UPGRADE_IDS) {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.upgrade = id
    b.innerHTML = `<span class="r">${ICONS[id]}<span class="nm">${UPGRADES[id].name}</span><span class="lv"></span></span><span class="r2"><span class="ln"></span><span class="cs"></span></span>`
    b.onclick = () => {
      if (!tryBuy(sim, id) && !saveStatus.ok)
        notify(sim, 'Acquisto annullato: salvataggio non riuscito.')
      render(snapshot(sim))
    }
    $('#ups').appendChild(b)
    btns[id] = { b, lv: b.querySelector('.lv'), ln: b.querySelector('.ln'), cs: b.querySelector('.cs') }
  }

  for (const id of ABILITY_IDS) {
    $('#' + id).onclick = () => {
      const purchased = sim.abilities[id].unlocked
      if (useAbility(sim, id)) {
        if (purchased && id === "fire")
          void resumeAudio().then(ready => { if (ready && abilityTime(sim, id) > 0) playFlame() })
        if (!purchased) notify(sim, 'Abilità acquistata. Tocca di nuovo per attivarla.')
      } else if (!saveStatus.ok) notify(sim, 'Salvataggio non riuscito.')
      render(snapshot(sim))
    }
  }

  for (const route of ['quick', 'geode']) {
    $('#fork-' + route).onclick = () => {
      if (!chooseFork(sim, route)) return
      notify(sim, route === 'geode' ? 'Geode in arrivo' : 'Roccia friabile in arrivo', 2.4)
      render(snapshot(sim))
    }
  }

  function addCatalogItem(list, id, item, style, purchase) {
    const row = document.createElement('li')
    row.dataset.ability = id
    row.innerHTML = '<span class="ability-icon" aria-hidden="true">' + style.icon + '</span><div class="ability-copy"><div class="ability-heading"><strong>' + item.name + '</strong><span class="ability-tag">' + style.label + '</span></div><small>' + item.description + '</small></div>'
    const button = document.createElement('button')
    button.type = 'button'
    button.onclick = purchase
    row.appendChild(button)
    $(list).appendChild(row)
    return button
  }

  const shopButtons = {}
  for (const id of SHOP_IDS) {
    const item = SHOP_BOOSTS[id]
    const card = { ...item, description: item.description + ' · ' + item.duration + ' s' }
    shopButtons[id] = addCatalogItem('#shop-items', id, card, item, () => {
      const bought = buyShopBoost(sim, id)
      set('#shop-status', bought ? item.name + ' · bonus attivato.' : 'Acquisto non riuscito.')
      render(snapshot(sim))
    })
  }
  const permanentButtons = {}
  for (const id of PERMANENT_IDS) {
    const item = PERMANENT_ABILITIES[id]
    permanentButtons[id] = addCatalogItem('#permanent-items', id, item, PERMANENT_STYLE[id], () => {
      const bought = buyPermanent(sim, id)
      set('#permanent-status', bought ? item.name + ' sbloccata.' : 'Acquisto non riuscito.')
      render(snapshot(sim))
    })
  }

  function updateCatalogButton(button, label, name, disabled) {
    if (button.textContent !== label) {
      button.textContent = label
      button.setAttribute('aria-label', name + ' · ' + label)
    }
    button.disabled = disabled
  }

  // Aggiornamento del DOM dallo stato della partita
  const set = (sel, t) => { const e = $(sel); if (e.textContent !== t) e.textContent = t }
  function render(s) {
    set('#gold', formatGold(s.gold))
    const now = Date.now()
    const boost = readShopBoost(sim.shopBoost, now)
    const boostLeft = boost ? Math.ceil((boost.until - now) / 1000) : 0
    const boostLabel = boost ? SHOP_BOOSTS[boost.id].name + ' · ' + boostLeft + ' s' : ''
    set('#shop-active', boostLabel)
    set('#bonus-active', boost ? SHOP_BOOSTS[boost.id].name : 'Nessun bonus attivo')
    set('#bonus-description', boost ? SHOP_BOOSTS[boost.id].description : 'Acquista un bonus nel Negozio per attivarlo.')
    set('#bonus-timer', boost ? 'Tempo rimanente · ' + boostLeft + ' s' : '')
    set('#rv', '+' + formatRate(s.baseGps * shopMultiplier(sim, 'rocks', now) * shopMultiplier(sim, 'gold', now)))
    set('#machine', s.machine)
    set('#unit', 'oro' + (s.shards > 0 ? ' · ' + formatGold(shardsAvailable(sim)) + ' ◆ (+' + s.shardBonus + '%)' : ''))
    set('#vein', s.veinName)
    set('#next-vein', s.nextLabel)
    set('#next-levels', s.nextLevels)
    set('#next-reward', [s.nextReward, s.nextRare].filter(Boolean).join(' · '))
    set('#ether-milestone', s.etherMilestone)
    set('#solar-milestone', s.solarMilestone ? s.solarMilestone + ' · Geode solare (4%)' : '')
    set('#specialization', s.specialization)
    const fork = $('#fork')
    fork.hidden = !s.forkTime || saveStatus.conflict || !!s.offline
    if (!fork.hidden) set('#fork-label', 'Scegli la prossima roccia · ' + s.forkTime + ' s')
    const queue = s.rockQueue
    $('#rock-queue').hidden = !queue
    if (queue) {
      for (const [selector, rock] of [['#rock-now', queue.current], ['#rock-next', queue.next]]) {
        const name = !rock ? 'In arrivo'
          : rock.coreRemaining !== null ? 'Nucleo esposto'
          : rock.layered ? 'Roccia a due strati'
          : rock.forkGeode ? 'Corazzata con geode'
          : ROCK_VARIANTS[rock.variant]?.name ?? VEINS[rock.type]?.name ?? 'Rara'
        set(selector, name)
        $(selector).className = rock?.variant ?? ''
      }
      $('#rock-hp').hidden = queue.exposed
      $('#rock-hp').value = queue.resistance
    }
    const percent = Math.round(s.progress * 100)
    $('#bar').style.width = percent + '%'
    $('.track').setAttribute('aria-valuenow', percent)
    $('.track').setAttribute('aria-valuetext', sumLevels(s.levels) === 0 ? s.veinName : [s.nextLabel, s.nextLevels].filter(Boolean).join('. '))
    const audioLabel = audioPlaying() ? 'Disattiva audio'
      : !s.muted && audioContext ? 'Riprendi audio' : 'Attiva audio'
    set('#mute', audioLabel)
    const sum = Object.values(s.levels).reduce((a, b) => a + b, 0)
    let msg = ''
    if (saveStatus.conflict) msg = "Altra scheda ha salvato: esporta se necessario, poi ricarica questa pagina.";
    else if (needsPortableSave()) msg = 'Per riprendere dopo la chiusura, salva un file di partita o copia il codice.'
    else if (saveStatus.blocked) msg = 'Salvataggi illeggibili: importa una copia valida. Salvataggio automatico sospeso.'
    else if (!s.saveOk) msg = 'Salvataggio non disponibile: usa Importa/Esporta per esportare i progressi.'
    else if (!saveStatus.backupOk) msg = 'Partita salvata, copia di riserva non aggiornata. Puoi esportare i progressi.'
    else if (sum === 0) {
      const first = cheapestUpgrade(s.levels)
      const missing = Math.ceil(first.price - s.gold)
      msg = missing > 0
        ? 'Tocca la ruota per accelerare. Mancano ' + formatGold(missing) + ' oro per Potenza.'
        : 'Potenza disponibile. Acquistala per frantumare le rocce più in fretta.'
    }
    if (saveStatus.conflict) {
      for (const control of document.querySelectorAll('#foot button, #mute, #data, #dimport, #drecover'))
        if (control.id !== 'transfer') control.disabled = true
    }
    for (const id of ABILITY_IDS) {
      const button = $('#' + id)
      const def = ABILITIES[id]
      const { unlocked, readyAt } = sim.abilities[id]
      const available = abilityAvailable(sim, id)
      const active = Math.ceil(abilityTime(sim, id, now))
      const remaining = Math.ceil(Math.max(0, readyAt - now) / 1000)
      const effect = id === 'multitap' ? '×10 oro al tocco' : 'Rottura ×2,5 più rapida'
      const opportunity = available && unlocked && !remaining && !saveStatus.conflict && !s.offline
        ? abilityOpportunity(sim, id) : ''
      const status = !available ? VEINS[def.vein].vein
        : active ? 'Attiva · ' + active + ' s'
        : remaining ? 'Ricarica · ' + remaining + ' s'
        : unlocked ? opportunity || ('Pronta · ' + effect) : 'Acquista · ' + formatGold(def.cost) + ' oro'
      button.disabled = saveStatus.conflict || !available || remaining > 0 || (!unlocked && sim.gold < def.cost)
      button.classList.toggle('active', active > 0)
      button.classList.toggle('recommended', !!opportunity)
      set('#' + id + ' small', status)
    }
    const ht = $('#hint'); ht.hidden = !msg; if (msg) ht.textContent = msg
    const bn = $('#banner'); bn.hidden = !s.banner; if (s.banner) bn.textContent = s.banner
    const cb = $('#combo'), cv = s.combo > 1.04
    cb.hidden = !cv
    cb.className = s.combo >= COMBO_MAX - 0.001 ? 'max' : ''
    if (cv) cb.textContent = 'Combo ×' + s.combo.toFixed(1).replace('.', ',')
    set('#buy', 'Acquisto ' + (s.buyMode === 0 ? 'Max' : '×' + s.buyMode))
    const rb = $('#reb'), ready = s.rebirthGain >= 1 && !saveStatus.conflict
    rb.disabled = !ready
    rb.className = s.rebirthWorth ? 'ready' : ''
    set('#reb', ready ? 'Rinasci +' + s.rebirthGain + '◆' : 'Rinasci da ' + formatGold(s.rebirthNeed))
    if (rebDialog.open) {
      const gemLabel = s.rebirthGain === 1 ? 'gemma' : 'gemme'
      set('#reb-gain', '+' + formatGold(s.rebirthGain) + ' ◆ ' + gemLabel)
      set('#reb-bonus', 'Bonus oro dalle gemme: +' + s.shardBonus + '% → +' + s.rebirthBonusAfter + '%')
      set('#reb-next', 'Mancano ' + formatGold(s.rebirthGoldToNext) + ' oro del ciclo per 1 gemma in più.')
      rebConfirm.disabled = !ready
    }
    if (activePage === 0) {
      set('#shop-balance', 'Oro disponibile · ' + formatGold(s.gold))
      for (const id of SHOP_IDS) {
        const item = SHOP_BOOSTS[id]
        const price = shopPrice(id, s.baseGps)
        const label = boost?.id === id ? boostLeft + ' s' : 'Compra · ' + formatGold(price) + ' oro'
        updateCatalogButton(shopButtons[id], label, item.name, Boolean(boost) || s.gold < price || saveStatus.conflict)
      }
    }
    if (activePage === 3) {
      const available = shardsAvailable(sim)
      set('#permanent-balance', 'Gemme disponibili · ' + formatGold(available) + ' ◆')
      for (const id of PERMANENT_IDS) {
        const item = PERMANENT_ABILITIES[id]
        const button = permanentButtons[id]
        const owned = sim.permanent.includes(id)
        button.parentElement.dataset.owned = String(owned)
        const label = owned ? 'Attiva' : item.cost + (item.cost === 1 ? ' gemma' : ' gemme')
        updateCatalogButton(button, label, item.name, owned || available < item.cost || saveStatus.conflict)
      }
    }
    if (!gdlg.hidden) renderGoals(s)
    if (museum.open) renderMuseum()
    const off = $('#offline'); off.hidden = !s.offline
    if (s.offline) {
      set('#offT', 'In ' + formatAway(s.offline.seconds) + ' ha macinato')
      set('#offG', '+' + formatGold(s.offline.gold) + ' oro')
      const upgrade = s.offlineUpgrade
      if (upgrade) {
        const name = UPGRADES[upgrade.id].name
        const levels = upgrade.qty === 1 ? '1 livello' : upgrade.qty + ' livelli'
        const shortfall = Math.ceil(upgrade.price - s.gold)
        set('#offUpgrade', shortfall > 0
          ? name + ' · mancano ' + formatGold(shortfall) + ' oro per ' + levels + '.'
          : 'Puoi comprare ' + levels + ' di ' + name + ' per ' + formatGold(upgrade.price) + ' oro.')
      } else set('#offUpgrade', 'Tutti i potenziamenti sono al massimo.')
      set('#offNext', s.nextLevels ? s.nextLabel + ' · ' + s.nextLevels : s.nextLabel)
    }
    const pulse = s.suggestedUpgrade
    for (const id of UPGRADE_IDS) {
      const x = btns[id], afford = !saveStatus.conflict && s.qty[id] > 0 && s.gold >= s.costs[id]
      x.b.disabled = !afford
      x.b.className = afford ? 'ok' + (id === pulse ? ' can-buy' : '') : ''
      const level = 'Lv ' + s.levels[id]
      const cost = s.qty[id] === 0 ? 'Max'
        : (s.qty[id] > 1 ? '×' + s.qty[id] + ' ' : '') + formatGold(s.costs[id])
      if (x.lv.textContent !== level) x.lv.textContent = level
      if (x.ln.textContent !== s.lines[id]) x.ln.textContent = s.lines[id]
      if (x.cs.textContent !== cost) x.cs.textContent = cost
    }
  }

  const resize = () => {
    const dpr = Math.min(2, devicePixelRatio || 1)
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight)
    if (view?.w === w && view.h === h && view.dpr === dpr) return
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
    view = { w, h, dpr }
  }
  resize()
  new ResizeObserver(resize).observe(box)

  $('#mute').onclick = () => {
    sim.muted = audioPlaying()
    setMuted(sim.muted)
    if (!sim.muted) {
      void resumeAudio(true).then(ready => {
        if (ready) playTap()
        else if (!document.hidden && !sim.muted) notify(sim, 'Audio non disponibile.')
        render(snapshot(sim))
      })
    }
    persist(sim)
    render(snapshot(sim))
  }
  $('#reset').onclick = () => {
    if (!armReset) { armReset = true; $('#reset').textContent = 'Sicuro? Tocca'; setTimeout(() => { armReset = false; $('#reset').textContent = 'Azzera' }, 2400); return }
    armReset = false; $('#reset').textContent = 'Azzera'
    if (!resetSim(sim)) notify(sim, 'Azzeramento non salvato. I progressi sono ancora disponibili.', 5)
    render(snapshot(sim))
  }
  $('#reb').onclick = () => {
    rebError.hidden = true
    rebDialog.querySelector('input[value="steady"]').checked = true
    rebDialog.showModal()
    render(snapshot(sim))
  }
  $('#reb-cancel').onclick = () => rebDialog.close()
  rebConfirm.onclick = () => {
    if (!rebDialog.open || saveStatus.conflict) return
    const choice = rebDialog.querySelector('input[name="reb-choice"]:checked')?.value
    if (rebirth(sim, choice)) rebDialog.close()
    else {
      rebError.textContent = 'Rinascita non salvata. I tuoi progressi sono ancora disponibili.'
      rebError.hidden = false
    }
    render(snapshot(sim))
  }
  $('#buy').onclick = () => { cycleBuyMode(sim); render(snapshot(sim)) }
  const gdlg = $('#gdlg')
  const museum = $('#museum')
  const museumCards = MINERALS.map(mineral => {
    const row = document.createElement('li')
    const gem = document.createElement('span')
    const copy = document.createElement('div')
    const name = document.createElement('strong')
    const source = document.createElement('small')
    const status = document.createElement('span')
    gem.className = 'specimen'
    gem.setAttribute('aria-hidden', 'true')
    gem.style.setProperty('--mineral', ROCK_LOOK[mineral.type].base)
    gem.style.setProperty('--highlight', ROCK_LOOK[mineral.type].lite)
    name.textContent = mineral.name
    source.textContent = mineral.source
    status.className = 'museum-count'
    copy.append(name, source)
    row.append(gem, copy, status)
    $('#museum-list').append(row)
    return { mineral, row, status }
  })
  function renderMuseum() {
    let collected = 0
    for (const { mineral, row, status } of museumCards) {
      const total = sim.collection[mineral.id] ?? 0
      if (total) collected++
      row.classList.toggle('discovered', total > 0)
      const label = total ? formatGold(total) : 'Da trovare'
      if (status.textContent !== label) status.textContent = label
    }
    set('#museum-progress', collected + ' / ' + MINERALS.length + ' minerali trovati')
  }
  $('#museum-open').onclick = () => {
    renderMuseum()
    museum.showModal()
  }
  $('#museum-close').onclick = () => museum.close()
  let previousGoals = ''
  const renderGoals = (s) => {
    set('#gh', s.achCount + ' / ' + s.goals.length)
    set('#gs', 'Pietre ' + formatGold(s.stats.rocks) + ' · Geodi ' + formatGold(s.stats.geodes) + ' · Tocchi ' + formatGold(s.stats.taps) + ' · Critici ' + formatGold(s.stats.crits))
    set('#gb', 'Bonus permanente degli obiettivi: +' + s.achBonus + '%')
    const u = sim.sessionUsage
    const hasAbilityData = u.multitap || u.fire || u.multitapWindowSeconds || u.fireWindowSeconds
    $('#g-session').hidden = !(u.forks || hasAbilityData)
    const seconds = value => value.toFixed(1).replace('.', ',') + ' s'
    const sessionLines = [
      'Misure da quando hai aperto il gioco · Bivi scelti ' + (u.quick + u.geode) + '/' + u.forks +
        ' (Oro subito ' + u.quick + ', Geode sicura ' + u.geode + ')',
      'Multitocco · ' + u.multitap + ' attivazioni, ' + u.boostedTaps + ' tocchi potenziati, +' +
        formatGold(u.multitapBonusGold) + ' oro bonus · suggerimento visibile ' + seconds(u.multitapWindowSeconds) +
        ' · attivazioni col suggerimento ' + u.multitapWindowUses,
      'Denti infuocati · ' + u.fire + ' attivazioni, +' + seconds(u.fireBonusSeconds) +
        ' di avanzamento · suggerimento visibile ' + seconds(u.fireWindowSeconds) +
        ' · attivazioni col suggerimento ' + u.fireWindowUses,
    ]
    set('#g-session', sessionLines.join('\n'))
    const markup = s.goals.map((g) => `<li class="${g.done ? 'done' : ''}"><div><b>${g.name}</b><span>${g.desc}</span></div><em>${g.done ? (g.bonus ? '✓ +' + g.bonus + '%' : '✓ Alone sbloccato') : g.text}</em></li>`).join('')
    if (markup !== previousGoals) {
      $('#glist').innerHTML = markup
      previousGoals = markup
    }
  }
  $('#gbtn').onclick = () => { gdlg.hidden = false; renderGoals(snapshot(sim)) }
  $('#gclose').onclick = () => { gdlg.hidden = true }
  // Dialogo dei salvataggi e azioni di recupero
  const dlg = $('#dlg'), code = $('#code'), dmsg = $('#dmsg'), fileInput = $('#dfile')
  function openSaveDialog(message = '') {
    code.value = exportSave(sim)
    const details = []
    if (message) details.push(message)
    else if (needsPortableSave()) details.push('Per conservare la partita dopo la chiusura, salva un file o copia il codice.')
    if (saveStatus.recoveredFrom) details.push('Partita caricata da: ' + copyLabels[saveStatus.recoveredFrom] + '.')
    if (!needsPortableSave() && saveStatus.ok && !saveStatus.backupOk) details.push('Copia di riserva non aggiornata.')
    dmsg.textContent = details.join(' ')
    dlg.hidden = false
  }
  $('#data').onclick = () => {
    const ok = persist(sim)
    if (needsPortableSave() || !ok) {
      openSaveDialog('Per conservare la partita dopo la chiusura, salva un file o copia il codice.')
    } else {
      notify(sim, saveStatus.backupOk ? 'Partita salvata' : 'Partita salvata, copia di riserva non aggiornata', 4)
    }
    render(snapshot(sim))
  }
  $('#transfer').onclick = () => openSaveDialog()
  $('#dsavefile').onclick = async () => {
    const saveCode = exportSave(sim)
    code.value = saveCode
    const name = 'graver-partita-' + Date.now() + '.txt'
    const options = { type: 'text/plain' }
    try {
      const file = new File([saveCode], name, options)
      if (navigator.canShare?.({ files: [file] })) {
        dmsg.textContent = 'Nel menu di condivisione scegli Salva su File, se disponibile.'
        try {
          await navigator.share({ files: [file] })
          dmsg.textContent = 'Per riprendere, riapri GRAVER e scegli Carica file.'
        } catch (error) {
          if (error.name === 'AbortError') dmsg.textContent = 'Esportazione annullata.'
          else dmsg.textContent = 'Condivisione non riuscita. Copia il codice per conservare la partita.'
        }
        return
      }
    } catch { /* Continue with a regular browser download. */ }
    try {
      const url = URL.createObjectURL(new Blob([saveCode], options))
      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.append(link)
      try { link.click() } finally {
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      }
      dmsg.textContent = 'Controlla i download. Se il file non compare, copia il codice.'
    } catch {
      dmsg.textContent = 'Download non disponibile. Copia il codice per conservare la partita.'
    }
  }
  $('#dloadfile').onclick = () => fileInput.click()
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    try {
      if (file.size > 64 * 1024) throw Error('Save file size')
      const data = decodeSave(await file.text())
      if (!data) throw Error('Save format')
      if (dlg.hidden) return
      if (!confirm('Caricare la partita con ' + copyDetails(data) + '? I progressi attuali saranno sostituiti.')) return
      importData(data)
    } catch { dmsg.textContent = 'File di partita non valido o illeggibile.' }
  }
  $('#drecover').onclick = () => {
    try {
      checkWriter();
      const d = manualCopy();
      if (!d) { dmsg.textContent = 'Nessuna copia di sicurezza valida.'; return }
      if (!confirm('Ripristinare la copia con ' + copyDetails(d) + '? I progressi attuali saranno sostituiti.')) return;
      const ok = commitSave(sim, d, { repair: true, recovering: true });
      if (ok) code.value = exportSave(sim);
      dmsg.textContent = ok ? 'Copia recuperata.' : 'Recupero non salvato. I progressi sono ancora disponibili.';
      render(snapshot(sim));
    } catch { dmsg.textContent = 'Recupero non disponibile: ricarica la pagina.' }
  }
  $('#dclose').onclick = () => { dlg.hidden = true }
  $('#dcopy').onclick = async () => {
    code.focus(); code.select()
    let ok = false
    try { await navigator.clipboard.writeText(code.value); ok = true } catch { try { ok = document.execCommand('copy') } catch {} }
    dmsg.textContent = ok ? 'Codice copiato.' : 'Codice selezionato: copialo a mano.'
  }
  function importData(data) {
    const ok = commitSave(sim, data, { repair: true })
    if (ok) { dlg.hidden = true; notify(sim, 'Partita caricata', 4) }
    else dmsg.textContent = saveStatus.conflict ? 'Ricarica prima di importare.' : 'Importazione non riuscita. I progressi attuali sono ancora disponibili.'
    render(snapshot(sim))
  }
  $('#dimport').onclick = () => {
    const data = decodeSave(code.value)
    if (!data) { dmsg.textContent = 'Codice non valido.'; return }
    if (!confirm('Caricare la partita con ' + copyDetails(data) + '? I progressi attuali saranno sostituiti.')) return
    importData(data)
  }
  $('#collect').onclick = () => { dismissOffline(sim); render(snapshot(sim)) }
  const muteButton = $('#mute')
  document.addEventListener('click', e => {
    if (!muteButton.contains(e.target) && !audioPlaying()) void resumeAudio(true)
  }, { capture: true })

  const pageViewport = $('#page-viewport')
  const pageTrack = $('#page-track')
  const pages = [$('#shop-page'), $('#bonus-page'), $('#mine-page'), $('#permanent-page'), $('#league-page')]
  const pageButtons = [$('#show-shop'), $('#show-bonus'), $('#show-mine'), $('#show-permanent'), $('#show-league')]
  let activePage = 2
  let gesture = null
  let suppressClickUntil = 0

  function selectPage(index) {
    const next = Math.max(0, Math.min(pages.length - 1, index))
    if (next === activePage) return
    const focusedInside = pages[activePage].contains(document.activeElement)
    activePage = next
    pageTrack.style.setProperty('--offset', -(next * 100) + '%')
    pageButtons[next].setAttribute('aria-current', 'page')
    if (focusedInside) pageButtons[next].focus()
    for (let i = 0; i < pages.length; i++) {
      pages[i].inert = i !== next
      if (i !== next) pageButtons[i].removeAttribute('aria-current')
    }
    if (next === 0) set('#shop-status', '')
    if (next === 3) set('#permanent-status', '')
    render(snapshot(sim))
  }

  pageButtons.forEach((button, index) => {
    button.onclick = () => selectPage(index)
  })

  function finishGesture() {
    gesture = null
    pageTrack.classList.remove('dragging')
    pageTrack.style.setProperty('--drag', '0px')
  }

  pageViewport.addEventListener('pointerdown', e => {
    if (gesture || !e.isPrimary || e.button !== 0) return
    suppressClickUntil = 0
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, mining: e.target === canvas, axis: null }
  })
  pageViewport.addEventListener('pointermove', e => {
    if (gesture?.id !== e.pointerId) return
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y
    if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 10)
      gesture.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'horizontal' : 'vertical'
    if (gesture.axis !== 'horizontal') return
    pageTrack.classList.add('dragging')
    const atEdge = (activePage === 0 && dx > 0) || (activePage === pages.length - 1 && dx < 0)
    const offset = Math.max(-pageViewport.clientWidth, Math.min(pageViewport.clientWidth, dx))
    pageTrack.style.setProperty('--drag', (atEdge ? offset * 0.22 : offset) + 'px')
  })
  window.addEventListener('pointerup', e => {
    if (gesture?.id !== e.pointerId) return
    const { x, y, axis, mining } = gesture
    const dx = e.clientX - x, dy = e.clientY - y
    const horizontal = axis === 'horizontal' || (!axis && Math.abs(dx) > Math.abs(dy) * 1.25 && Math.abs(dx) >= 10)
    finishGesture()
    if (horizontal) {
      suppressClickUntil = performance.now() + 350
      const threshold = Math.min(84, pageViewport.clientWidth * 0.18)
      if (Math.abs(dx) >= threshold) selectPage(activePage + (dx < 0 ? 1 : -1))
      return
    }
    if (!mining || Math.max(Math.abs(dx), Math.abs(dy)) > 12) return
    const bounds = canvas.getBoundingClientRect()
    mine(x - bounds.left, y - bounds.top)
  })
  canvas.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (!event.repeat && view) mine(view.w / 2, view.h / 2)
  })
  function mine(x, y) {
    if (activePage !== 2 || document.hidden || sim.offline ||
        saveStatus.conflict || releaseLock === null || !view) return
    const crits = sim.stats.crits
    const hit = tapSim(sim, x, y, view.w, view.h)
    if (hit && audioPlaying()) playTap()
    else if (!audioPlaying()) {
      const releasedAt = performance.now()
      void resumeAudio(true).then(ready => {
        if (ready && hit && performance.now() - releasedAt < 400) playTap()
      })
    }
    if (sim.stats.crits > crits && !sim.muted && navigator.vibrate) { try { navigator.vibrate(25) } catch {} }
  }
  window.addEventListener('pointercancel', e => { if (gesture?.id === e.pointerId) finishGesture() })
  pageViewport.addEventListener('click', e => {
    if (e.detail && performance.now() < suppressClickUntil) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, { capture: true })

  // Ciclo di gioco, autosalvataggio e visibilità della pagina
  let last = performance.now(), raf = 0, running = !document.hidden, uiAcc = 0
  const frame = (now) => {
    if (!running) return
    if (saveStatus.conflict) { running = false; render(snapshot(sim)); return }
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    if (view && dt > 0) {
      step(sim, dt, view.w, view.h)
      if (sim.sfxFracture) {
        if (activePage === 2) playFracture(sim.sfxFracture)
        sim.sfxFracture = null
      }
      if (activePage === 2) {
        ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        drawScene(ctx, sim, view.w, view.h)
      }
    }
    uiAcc += dt
    if (uiAcc >= 0.15) { uiAcc = 0; render(snapshot(sim)) }
    if (sim.saveAcc >= (saveStatus.ok ? 2.5 : 10)) {
      sim.saveAcc = 0
      if (!saveStatus.blocked) persist(sim)
    }
    raf = requestAnimationFrame(frame)
  }
  const onHide = () => {
    if (gesture) finishGesture()
    if (!running) return
    running = false
    cancelAnimationFrame(raf)
    // The in-memory clock also advances when storage is temporarily unavailable.
    if (!persist(sim)) sim.lastSeen = Date.now()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return onHide()
    void resumeAudio(true)
    if (running || saveStatus.conflict || releaseLock === null) return;
    const away = applyOffline(sim)
    if (away.gold >= 8 && away.seconds >= 30) sim.offline = away
    persist(sim);
    last = performance.now()
    if (!running) { running = true; raf = requestAnimationFrame(frame) }
  })
  addEventListener('pagehide', e => {
    onHide()
    if (e.persisted && releaseLock) { releaseLock(); releaseLock = null }
  })
  addEventListener('pageshow', e => {
    if (e.persisted && releaseLock === null) location.reload()
  })
  addEventListener('storage', e => {
    if (temporarySession || e.storageArea !== saveStorage || (e.key !== SAVE_KEY && e.key !== null)) return
    try { checkWriter() } catch { saveStatus.ok = false; render(snapshot(sim)) }
  })
  void resumeAudio(true)
  render(snapshot(sim))
  if (running) raf = requestAnimationFrame(frame)
})()

