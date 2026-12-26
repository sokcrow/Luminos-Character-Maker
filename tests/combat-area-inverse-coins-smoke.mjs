import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const c = vm.createContext({ console }); c.window = c;
vm.runInContext(fs.readFileSync('js/combat-v073-steps.js', 'utf8'), c);
const factory = Object.values(c).find(v => typeof v?.create === 'function');
assert.ok(factory, 'steps factory');

async function run({ data, targets, sides }) {
  const units = Object.fromEntries(['a', ...targets].map(id => [id, { id, hp: 100, statusEffects: {} }])), hits = [], effects = [];
  const zero = () => 0, off = () => false;
  const rules = new Proxy({ unit: id => units[id], canUnitAct: u => u.hp > 0, data: plan => ({ finalPowerBonus: 0, coins: [], ...plan.data }), isUnitTargetable: u => u?.hp > 0,
    rollSide: () => sides.shift() || 'tail', coinSrc: () => '', consumeParalysisOnHead: off, coinHeadsChanceForUnit: () => 50,
    resolveEvadeAgainstCoin: async () => ({ evaded: false }), triggerCounterAfterHit: async () => {}, resolveBeforeHitReaction: async () => false,
    damageCombatant: (id, power) => { hits.push([id, power]); units[id].hp -= power; return { finalDamage: power }; },
    applySkillStatusEffects: (_entry, id, tag) => { if (tag === '[On Hit]') effects.push(id); } }, { get: (row, key) => key in row ? row[key] : zero });
  const steps = factory.create({ rules, context: () => ({ round: 1 }), snapshot: () => units });
  await steps.hits({ ownerId: 'a', plan: { targetId: targets[0], additionalTargets: targets.slice(1).map(targetId => ({ targetId })), data } }, targets[0], data.coinAmount);
  return { hits, effects };
}

// Moneda inversa: cada cara resta. Con cruz se conserva el poder base.
const inverse = { basePower: 24, coinPower: -5, coinAmount: 3 };
assert.deepEqual((await run({ data: inverse, targets: ['b'], sides: ['head', 'tail', 'head'] })).hits, [['b', 19], ['b', 19], ['b', 14]]);
assert.deepEqual((await run({ data: inverse, targets: ['b'], sides: ['tail', 'tail', 'tail'] })).hits.map(row => row[1]), [24, 24, 24]);

// Área con monedas: la misma tirada alcanza a todos los objetivos elegidos.
const area = { basePower: 10, coinPower: 4, coinAmount: 1, areaCoins: true };
const wide = await run({ data: area, targets: ['b', 'c', 'd'], sides: ['head'] });
assert.deepEqual(wide.hits, [['b', 14], ['c', 14], ['d', 14]]);
assert.deepEqual(wide.effects, ['b', 'c', 'd']);
const quiet = await run({ data: { ...area, noDamage: true }, targets: ['b', 'c'], sides: ['head'] });
assert.deepEqual([quiet.hits, quiet.effects], [[], ['b', 'c']]);
// Sin areaCoins, las skills existentes siguen pegando solo a su objetivo.
assert.deepEqual((await run({ data: { ...area, areaCoins: false }, targets: ['b', 'c'], sides: ['head'] })).hits, [['b', 14]]);

// El editor guarda la moneda inversa como número positivo con la marca "negative".
const html = fs.readFileSync('combat/source/combat-v073-live.html', 'utf8'), at = html.indexOf('function clashData(plan){');
const d = vm.createContext({ universalHelpBonusForPlan: () => 0, sinInfo: () => ({}), damageTypeLabel: () => 'Blunt' });
vm.runInContext(html.slice(at, html.indexOf('\n}', at) + 2), d);
const power = data => d.clashData({ data }).coinPower;
assert.deepEqual([power({ coinPower: 5, coinType: 'negative' }), power({ coinPower: -5, coinType: 'negative' }), power({ coinPower: -5 }), power({ coinPower: 5, coinType: 'positive' })], [-5, -5, -5, 5]);
const adapter = fs.readFileSync('js/combat-v073-live-adapter.js', 'utf8');
assert.match(adapter, /coinPower: signedCoinPower\(skill\)/);
console.log('area and inverse coins smoke: ok');
