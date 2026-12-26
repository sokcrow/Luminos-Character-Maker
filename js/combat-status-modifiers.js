/* Efectos de estado del catálogo que cambian una skill según su tipo, su pecado o su moneda:
   "Slash Power Up", "Wrath DMG Up", "Pierce Fragility", "Base Power Up", "Plus Coin Boost"...
   js/status-library.js ya los describía; aquí se traducen a números para el combate. */
(function (global, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LuminousStatusModifiers = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const FISICOS = ['slash', 'pierce', 'blunt'], PECADOS = ['wrath', 'lust', 'sloth', 'gluttony', 'gloom', 'pride', 'envy'];
  const count = (unit, id) => Math.max(0, Number(unit?.statusEffects?.[id]?.count) || 0);
  const neto = (unit, sube, baja) => count(unit, sube) - count(unit, baja);
  // Una skill puede contar por su tipo de daño y por su pecado a la vez.
  function tipos(data = {}) {
    const fisico = String(data.damageType || '').toLowerCase(), pecado = String(data.sinAffinity || data.sin || '').toLowerCase();
    return [...FISICOS.filter(t => fisico.includes(t)), ...PECADOS.filter(t => pecado === t || fisico === t)];
  }
  // clase: attack, guard, evade o counter.
  function power(unit, data, clase = 'attack') {
    let total = count(unit, 'base_power_up') - count(unit, 'power_down');
    if (clase === 'attack' || clase === 'counter') for (const t of tipos(data)) total += neto(unit, `${t}_power_up`, `${t}_power_down`);
    if (clase !== 'attack') total += neto(unit, `${clase}_power_up`, `${clase}_power_down`);
    return total;
  }
  // El poder de moneda conserva su signo: una moneda positiva no baja de 0 ni una inversa sube de 0.
  function coinPower(unit, value) {
    const v = Number(value) || 0;
    if (v > 0) return Math.max(0, v + neto(unit, 'plus_coin_boost', 'plus_coin_drop'));
    if (v < 0) return Math.min(0, v - neto(unit, 'minus_coin_boost', 'minus_coin_drop'));
    return v;
  }
  function damagePercent(attacker, defender, data, { weak = false } = {}) {
    let total = weak ? count(attacker, 'weak_resist_dmg_boost') : 0;
    if (data) for (const t of tipos(data)) total += 10 * (neto(attacker, `${t}_dmg_up`, `${t}_dmg_down`) + neto(defender, `${t}_fragility`, `${t}_protection`));
    return total;
  }
  const critPercent = attacker => 10 * count(attacker, 'crit_dmg_up');
  const immobilized = unit => Boolean(unit?.statusEffects?.immobilized);
  // Estos duran un turno: su regla termina en total_loss.
  const oneTurn = (id, def) => id === 'immobilized' || Boolean(def?.rules?.some(row => row?.decay === 'total_loss'));
  return Object.freeze({ tipos, power, coinPower, damagePercent, critPercent, immobilized, oneTurn });
});
