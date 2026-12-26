// Moon System: reglas base, módulos opcionales, estados por tipo de skill y HUD.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const box = { console, JSON, Math, Number, Object, Array, String, Map, Set, Promise, setTimeout, clearTimeout }; box.globalThis = box; vm.createContext(box);
const load = file => vm.runInContext(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), box, { filename: file });
for (const file of ['js/moon-system.js', 'js/status-library.js', 'js/combat-status-modifiers.js', 'js/spell-pieces.js', 'js/moon-hud.js', 'js/combat-v073-steps.js']) load(file);
const M = box.LuminosMoonSystem, eq = (a, b, msg) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, msg);

// Ejemplo de la propuesta: Pierre, nivel 35.
const pierre = M.ficha({ nivel: 35, vida: 145, puntos: { vigor: 1, reflejos: 2, temple: 0, ingenio: 2, presencia: 3 } });
assert.equal(pierre.hp, 152); eq(pierre.speedRange, [3, 6]); assert.equal(M.startingSp(pierre), 0);
assert.equal(M.puntosPorNivel(35), 8); assert.equal(M.tope(35), 4); assert.equal(M.puntosPorNivel(10), 6);
eq(M.skill(1, 'pocas', 35), { basePower: 8, coinPower: 6, coinAmount: 1 });
eq(M.skill(3, 'inversas', 35), { basePower: 19, coinPower: -5, coinAmount: 3 });
eq(M.skill(2, 'muchas', 45), { basePower: 6, coinPower: 4, coinAmount: 3 });
assert.equal(M.ficha({ nivel: 35, vida: 100, puntos: { vigor: 9 } }).moon.vigor, 4, 'tope por rango');
eq(M.defensa(pierre, 'guard'), { basePower: 10, coinPower: 10 }); eq(M.defensa(pierre, 'evade'), { basePower: 10, coinPower: 8 });
assert.equal(M.defensa({}, 'guard'), null, 'sin estadísticas no cambia nada');

const unit = (id, faction, moon, extra = {}) => ({ id, faction, hp: 50, maxHp: 50, sp: 0, battleActive: true, moon: { vigor: 0, reflejos: 0, temple: 0, ingenio: 0, presencia: 0, ...moon }, ...extra });
const U = { a: unit('a', 'ally', { presencia: 3, ingenio: 2 }), b: unit('b', 'ally', {}, { sp: -4 }), c: unit('c', 'ally', {}, { sp: 8 }), x: unit('x', 'enemy'), y: unit('y', 'enemy') };
eq(M.presencia(U, 'a', 'x'), [{ id: 'b', sp: 9 }]);
eq(M.presencia({ a: U.a, x: U.x }, 'a', 'x'), [{ id: 'x', sp: -9 }], 'si pelea solo, la pierde el rival');
assert.equal(M.statusBonus(U.a, U.x, 1), 6); assert.equal(M.statusBonus(U.a, U.x, 1), 0); assert.equal(M.statusBonus(U.a, U.b, 2), 0); assert.equal(M.statusBonus(U.a, U.y, 2), 6);
assert.deepEqual([1, 2, 3].map(n => M.clashSpGain(U.a, 5, n, 99)), [10, 12, 14]); assert.equal(M.clashSpGain(U.a, -5, 2, 12), -15); assert.equal(M.clashSpGain({}, -5, 2, 12), 12);
const dead = { ...U, x: { ...U.x, hp: 0 } };
eq(M.caidas({ a: { hp: 50 }, b: { hp: 50 }, c: { hp: 50 }, x: { hp: 5 }, y: { hp: 50 } }, dead, 'a'), [{ id: 'a', sp: 10 }, { id: 'b', sp: 5 }, { id: 'c', sp: 5 }, { id: 'y', sp: -10 }]);
assert.equal(M.enPanico({ ...U.a, sp: -45 }), true); assert.equal(M.enPanico({ sp: -45, hp: 9 }), false);
assert.equal(M.danoFijo({}, {}), null); assert.ok(Math.abs(M.danoFijo(U.a, { fisica: 1.5, nivel: 1.1, critico: 1.2, choques: 2 }) - 1.86) < 1e-9); assert.ok(Math.abs(M.danoFijo(U.a, { fisica: .5 }) - .75) < 1e-9);

// El núcleo corre sin el archivo de módulos; con él, cada uno se prende por separado.
assert.equal(box.LuminosModulos, undefined);
const nucleo = fs.readFileSync(new URL('../js/moon-system.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//, '');
assert.ok(!/hechizo|spell|raza|ego/i.test(nucleo), 'el núcleo no nombra módulos');
load('js/moon-modulos.js'); const D = box.LuminosModulos, ficha = { clase: 'bard', hechizos: ['hold_person'], raza: 'mediano' };
const con = on => D.aplicar({ level: 30, characterBuild: {} }, ficha, on);
eq(con({}), { level: 30, characterBuild: {} }); assert.equal(con({ razas: true }).raza, 'mediano'); assert.equal(con({ razas: true }).spellLoadout, undefined); assert.equal(con({ hechizos: true }).raza, undefined); eq(con({ hechizos: true }).spellLoadout.spellIds, ['hold_person']);
const angelo = { raza: 'mediano' }; assert.equal(D.repiteCruz(angelo, -5, 1), false); assert.equal(D.repiteCruz(angelo, 4, 1), true); assert.equal(D.repiteCruz(angelo, 4, 1), false); assert.equal(D.repiteCruz(angelo, 4, 2), true); assert.equal(D.repiteCruz({}, 4, 1), false);

// Los estados de elementos son su propio módulo: apagado, ni se aplican ni salen en la skill.
const familia = id => box.LuminousStatusLibrary.familyOf(id), sin = { moon: {} }, dado = { moon: {} }; D.aplicar(dado, {}, { elementos: true });
assert.equal(D.normalizar({}).elementos, false); assert.equal(con({ hechizos: true, razas: true }).familiasEstado, undefined);
for (const id of ['chill', 'frozen', 'shock', 'corrosion', 'poison', 'decay', 'radiance']) { assert.equal(M.familiaPermitida(sin, familia(id)), false); assert.equal(M.familiaPermitida(dado, familia(id)), true); assert.equal(M.familiaPermitida({}, familia(id)), true, 'sin Moon System no cambia nada'); }
assert.equal(M.familiaPermitida(sin, familia('burn')), true);
const mezcla = { effects: [{ status: 'chill' }, { status: 'bleed' }, { type: 'tremor_burst' }], coins: [{ effects: [{ status: 'poison' }] }] };
assert.equal(M.limpiarSkill(sin, mezcla, familia).effects.length, 2); assert.equal(M.limpiarSkill(sin, mezcla, familia).coins[0].effects.length, 0); assert.equal(M.limpiarSkill(dado, mezcla, familia).effects.length, 3);

// Un hechizo usa la misma tabla que las skills; sin Moon System conserva su fórmula.
const P = box.LuminousSpellPieces, rayo = P.compile('scorching_ray', { level: 35, moon: {} }), antes = P.compile('scorching_ray', { level: 35, offensiveLevel: 38, spellMod: 8 });
eq([rayo.basePower, rayo.coinPower, rayo.coinAmount, rayo.uses], [5, 4, 3, 1]); eq([antes.basePower, antes.coinPower, antes.coinAmount, antes.uses], [10, 11, 1, 3]);

// Estados del catálogo que dependen de la skill.
const S = box.LuminousStatusModifiers, wrathSlash = { damageType: 'Slash', sinAffinity: 'wrath' }, est = o => ({ statusEffects: Object.fromEntries(Object.entries(o).map(([k, count]) => [k, { count }])) });
assert.equal(S.power(est({ slash_power_up: 2, wrath_power_up: 1, blunt_power_up: 9, power_down: 1 }), wrathSlash), 2);
assert.equal(S.coinPower(est({ plus_coin_drop: 9 }), 4), 0); assert.equal(S.coinPower(est({ minus_coin_drop: 2 }), -5), -3); assert.equal(S.coinPower(est({ plus_coin_boost: 2 }), -5), -5);
assert.equal(S.damagePercent(est({ slash_dmg_up: 2 }), est({ wrath_fragility: 1, pierce_fragility: 5 }), wrathSlash), 30);
const L = box.LuminousStatusLibrary; assert.equal(L.get('charge').maxCount, 20); assert.equal(L.familyOf('bleed'), 'limbus'); assert.equal(L.familyOf('chill'), 'elements'); assert.equal(L.familyOf('sleep'), 'conditions');
assert.ok(S.oneTurn('slash_power_up', L.get('slash_power_up'))); assert.ok(!S.oneTurn('burn', L.get('burn')));

// El motor: la sanidad por una caída viaja en el mismo cambio, y la cruz repetida se anuncia.
const units = { a: { id: 'a', hp: 9, sp: 0 }, x: { id: 'x', hp: 3, sp: 0 } }, lados = ['tail', 'head'];
const rules = { unit: id => units[id], data: () => ({ basePower: 5, coinPower: 4, coinAmount: 1, finalPowerBonus: 0 }), rollSide: () => lados.shift() || 'head', coinSrc: () => '', isUnitTargetable: () => true, rerollTail: () => true,
  damageCombatant: (id, n) => { units[id].hp = Math.max(0, units[id].hp - n); return { finalDamage: n }; }, settleFallen: before => { if (before.x.hp > 0 && units.x.hp <= 0) units.a.sp += 10; } };
for (const name of ['coinHeadsChanceForUnit', 'statusAttackPowerModifier', 'targetFinalPowerVulnerabilityBonus']) rules[name] = () => 0;
for (const name of ['triggerBleedOnCoinFlip', 'consumeParalysisOnHead', 'resolveEvadeAgainstCoin', 'triggerGettingHitStatuses', 'applySkillStatusEffects', 'triggerCounterAfterHit']) rules[name] = () => false;
const step = box.LuminousCombatSteps.create({ rules, context: () => ({ round: 1 }), snapshot: () => units });
await step.hits({ ownerId: 'a', plan: { targetId: 'x', data: {} } }, 'x', 1);
const ev = step.events(0); assert.equal(ev.filter(e => e.type === 'CoinRerolled').length, 1); assert.equal(ev.find(e => e.type === 'CoinRolled').side, 'head');
const golpe = ev.find(e => e.type === 'HitResolved'); assert.equal(golpe.changes.find(c => c.unitId === 'a').after.sp, 10);

// HUD: escapa nombres, marca la moneda rota y dice quién va ganando.
const H = box.LuminosMoonHud, lado = o => ({ nombre: 'Pierre', skill: 'Carpaccio', color: '#fff', total: 3, quedan: 2, base: 5, porCara: 4, inversa: false, tiradas: ['head', 'tail'], poder: 9, va: '', ...o });
const svg = H.tablero({ vuelta: 2, odds: .7, fin: '', izq: lado({}), der: lado({ nombre: '<b>', total: 1, quedan: 1, tiradas: [] }) });
assert.match(svg, /Ventaja: Pierre/); assert.match(svg, /70%/); assert.ok(!svg.includes('<b>')); assert.equal(svg.split('stroke-dasharray').length - 1, 1);
assert.match(H.placa({ nombre: 'Angelo', hp: 40, maxHp: 100, sp: -12 }), /SP -12/); assert.match(H.placa({ hp: 40, maxHp: 100, sp: 5, verHp: false, verSp: false }), /SP \?/);
console.log('moon-system-smoke: ok');
