import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({ window: {}, console });
vm.runInContext(fs.readFileSync('js/spell-pieces.js', 'utf8'), context);
const pieces = context.window.LuminousSpellPieces;
const unit = { level: 35, offensiveLevel: 38, defensiveLevel: 36, spellMod: 8 };
const spell = (id, slotLevel) => pieces.compile(id, unit, { slotLevel, classId: 'sorcerer' });

// Las fórmulas son aritmética, nunca código.
assert.equal(pieces.formula('slot*5+off/25', { slot: 2, off: 38 }), 11);
assert.equal(pieces.formula('-(2+mod)*3', { mod: 1 }), -9);
for (const bad of ['alert(1)', '1+', '(2', '2 3', 'constructor', '1/0']) assert.throws(() => pieces.formula(bad, {}), /SPELL_FORMULA_INVALID/, bad);

const ray = spell('scorching_ray');
assert.deepEqual([ray.slotLevel, ray.basePower, ray.coinPower, ray.uses], [2, 10, 11, 3]);
assert.equal(spell('scorching_ray', 3).uses, 4);
assert.equal(spell('scorching_ray', 1).slotLevel, 2, 'never below the spell level');
assert.equal(ray.effects[0].status, 'burn');

const hold = spell('hold_person');
assert.equal(hold.noDamage, true);
assert.equal(pieces.targetAllowed(hold, { creatureType: 'beast' }), false);
assert.equal(pieces.targetAllowed(hold, { creatureType: 'humanoid' }), true);

const pattern = spell('hypnotic_pattern');
assert.deepEqual([pattern.saveOnly, pattern.areaCoins, pattern.noDamage, pattern.atkWeight], [undefined, true, true, 11], 'same Coins as a Skill, over an area');
assert.deepEqual([pattern.basePower, pattern.coinPower], [10, 13]);
assert.equal(pattern.effects[0].removalTrigger, 'damage');

const shield = spell('shield');
assert.deepEqual([shield.reaction, shield.targetSide, shield.coinPower], ['before_hit', 'self', 26]);

// Los espacios se apartan en orden y lo que no alcanza no entra a la cola.
let left = 1;
context.window.LuminousSpellcastingRuntime = { canSpendSpellSlot: () => ({ levelPool: { available: left } }), spendSpellSlot: () => ({ spent: left > 0 ? left-- : 0 }) };
const queue = [1, 0].map(localIndex => ({ ownerId: 'a', localIndex, plan: { targetId: 'b', data: ray } }));
assert.deepEqual([...pieces.rejectUnpayable(queue, { a: unit, b: {} })].map(e => e.localIndex), [1]);
assert.equal(pieces.pay(unit, ray).paid, true);
assert.equal(pieces.pay(unit, ray).paid, false);
assert.equal(pieces.compile('fireball', unit), null, 'spells without a sheet keep their previous path');
console.log('spell pieces smoke: ok');
