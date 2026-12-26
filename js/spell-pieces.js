/* Hechizos por piezas. Cada hechizo es solo datos; ninguno lleva código propio.
   compile() traduce la ficha al idioma que ya entiende el motor de Combat 0.7.3:
   basePower, coinPower, effects [On Hit], save, failedSaveEffects, concentration. */
(function (global, factory) {
  'use strict';
  const api = factory(global);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LuminousSpellPieces = api;
})(typeof window !== 'undefined' ? window : globalThis, function (global) {
  'use strict';
  const VERSION = '1.0.0';

  // Variables de las fórmulas: mod (Spell Mod), slot (espacio usado),
  // level, off y def (niveles ofensivo y defensivo). La división redondea hacia abajo.
  const SHEETS = {
    scorching_ray: {
      name: 'Scorching Ray', nombre: 'Rayo Abrasador', level: 2, classIds: ['sorcerer', 'wizard'],
      sin: 'wrath', element: 'fire', damageType: 'Pierce', range: true,
      base: '2+mod', coin: 'slot*5+off/25', uses: '1+slot', moon: { forma: 'muchas' },
      onHit: [{ status: 'burn', potency: 'slot', count: 'slot' }],
      text: 'Lanza {uses} rayos contra el mismo objetivo. Si gana el Clash, dispara el resto.<br>[On Hit] Inflict {slot} Burn y {slot} Burn Count.',
    },
    hold_person: {
      name: 'Hold Person', nombre: 'Inmovilizar Persona', level: 2,
      classIds: ['bard', 'cleric', 'druid', 'sorcerer', 'warlock', 'wizard'],
      sin: 'sloth', damageType: 'Blunt', range: true, onlyCreature: 'humanoid',
      base: '2+mod', coin: 'slot*7+off/20', uses: 'slot-1', moon: { forma: 'pocas' }, noDamage: true, concentration: true,
      onClashWin: [{ status: 'paralyzed', timing: 'next_turn', whileConcentrating: true }],
      onHit: [{ status: 'paralyzed', timing: 'next_turn', whileConcentrating: true }],
      text: 'Solo humanoides. No hace daño.<br>[Clash Win] o [On Hit]: el objetivo queda Paralyzed desde el siguiente turno, mientras mantengas la Concentración.',
    },
    hypnotic_pattern: {
      name: 'Hypnotic Pattern', nombre: 'Patrón Hipnótico', level: 3,
      classIds: ['bard', 'sorcerer', 'warlock', 'wizard'],
      sin: 'lust', damageType: 'Blunt', range: true, area: 'mod+slot', noDamage: true, concentration: true,
      base: '2+mod', coin: 'slot*4+off/20', moon: { forma: 'medias', area: 'slot' },
      onHit: [{ status: 'incapacitated', whileConcentrating: true, endsOnDamage: true }],
      text: 'No hace daño. Alcanza hasta a {area} enemigos con la misma moneda.<br>[On Hit] Incapacitated mientras mantengas la Concentración. Se rompe si el objetivo recibe daño.',
    },
    shield: {
      name: 'Shield', nombre: 'Escudo', level: 1, classIds: ['sorcerer', 'wizard'],
      sin: 'pride', target: 'self', reaction: 'before_hit',
      base: '1+mod', coin: 'slot*25+def/20', moon: { base: '10', coin: 'slot*15' },
      text: 'Reacción. Ocupa este Slot y espera.<br>[Before Getting Hit] Tira la moneda y gana esa cantidad como escudo hasta el fin del turno. Si nadie te golpea, no gasta el espacio.',
    },
  };

  const clean = value => String(value ?? '').trim();
  const normalizeId = value => clean(value).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const has = id => Object.prototype.hasOwnProperty.call(SHEETS, normalizeId(id));
  const finite = (...values) => { for (const v of values) if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v); return 0; };

  // Suma, resta, multiplicación, división y paréntesis. Nunca evalúa código.
  function formula(text, vars) {
    const tokens = clean(text).toLowerCase().match(/\d+(?:\.\d+)?|[a-z]+|[-+*/()]|\S/g) || [];
    let at = 0;
    const fail = () => { throw new Error(`SPELL_FORMULA_INVALID:${text}`); };
    function atom() {
      const token = tokens[at++];
      if (token === '(') { const value = sum(); if (tokens[at++] !== ')') fail(); return value; }
      if (token === '-') return -atom();
      if (/^\d/.test(token || '')) return Number(token);
      if (/^[a-z]+$/.test(token || '') && Object.prototype.hasOwnProperty.call(vars, token)) return Number(vars[token]) || 0;
      return fail();
    }
    function product() {
      let value = atom();
      while (tokens[at] === '*' || tokens[at] === '/') {
        const op = tokens[at++], right = atom();
        if (op === '*') value *= right; else { if (!right) fail(); value = Math.floor(value / right); }
      }
      return value;
    }
    function sum() {
      let value = product();
      while (tokens[at] === '+' || tokens[at] === '-') value = tokens[at++] === '+' ? value + product() : value - product();
      return value;
    }
    const value = sum();
    if (at !== tokens.length) fail();
    return Math.trunc(value);
  }

  function variables(unit = {}, slot = 0, classId = null) {
    const level = finite(unit.level, unit.Level, 1);
    let mod = unit.spellMod;
    if (mod == null) {
      try { mod = global.LuminousSpellcastingRuntime?.resolveSpellcasting?.(unit, classId)?.spellAttack; } catch (_) {}
    }
    return { mod: finite(mod, 0), slot, level, off: finite(unit.offensiveLevel, unit.offensive_level, level),
      def: finite(unit.defensiveLevel, unit.defensive_level, level) };
  }

  function compile(id, unit = {}, { slotLevel = null, classId = null } = {}) {
    const key = normalizeId(id), sheet = SHEETS[key];
    if (!sheet) return null;
    const slot = sheet.level === 0 ? 0 : Math.max(sheet.level, Math.min(9, Math.trunc(finite(slotLevel, sheet.level))));
    const vars = variables(unit, slot, classId), n = value => typeof value === 'string' ? formula(value, vars) : finite(value, 0);
    const effect = (trigger, row) => ({ ...(trigger ? { trigger } : {}), target: row.target || 'target', type: 'status', status: row.status,
      potency: Math.max(0, n(row.potency)), count: Math.max(0, n(row.count)), timing: row.timing || 'immediate',
      ...(row.whileConcentrating ? { durationType: 'concentration' } : {}), ...(row.endsOnDamage ? { removalTrigger: 'damage' } : {}) });
    // En el Moon System un hechizo es una skill más: truco o nivel 1 es skill I, 2 o 3 es II, 4 o más es III.
    const reglas = unit.moon ? global.LuminosMoonSystem : null, moon = reglas ? sheet.moon || {} : null;
    const forma = moon?.forma ? reglas.skill(slot <= 1 ? 1 : slot <= 3 ? 2 : 3, moon.forma, vars.level) : null;
    const areaText = moon?.area || sheet.area, area = Math.max(1, areaText ? n(areaText) : 1), uses = forma ? 1 : Math.max(1, sheet.uses ? n(sheet.uses) : 1);
    const spell = {
      id: key, spellId: key, name: sheet.name, nombre: sheet.nombre, kind: 'spell', pieces: VERSION,
      level: sheet.level, spellLevel: sheet.level, slotLevel: slot, cantrip: sheet.level === 0, classIds: [...sheet.classIds], classId,
      tag: 'Spell', sinAffinity: sheet.sin, element: sheet.element || null, damageType: sheet.damageType || null, range: sheet.range === true,
      targetSide: sheet.target || 'enemy', atkWeight: area, attackWeight: area, uses, noDamage: sheet.noDamage === true,
      onlyCreature: sheet.onlyCreature || null, concentration: sheet.concentration === true, reaction: sheet.reaction || null,
      effects: [...(sheet.onClashWin || []).map(row => effect('[Clash Win]', row)), ...(sheet.onHit || []).map(row => effect('[On Hit]', row))],
      cost: slot ? `1 Action Slot + 1 espacio de nivel ${slot}` : '1 Action Slot',
    };
    if (sheet.save) {
      spell.saveOnly = true;
      spell.save = { ability: sheet.save.ability, threshold: n(sheet.save.threshold), coinCount: 5, coinPower: 4 };
      spell.failedSaveEffects = (sheet.onFailedSave || []).map(row => effect(null, row));
    } else {
      spell.basePower = forma?.basePower ?? Math.max(0, n(moon?.base ?? sheet.base)); spell.coinPower = forma?.coinPower ?? n(moon?.coin ?? sheet.coin);
      spell.coinAmount = forma?.coinAmount ?? Math.max(1, n(sheet.coins || 1)); spell.coinType = spell.coinPower < 0 ? 'negative' : 'positive';
      spell.areaCoins = area > 1;
    }
    const words = { uses: forma?.coinAmount ?? uses, slot, area, dc: spell.save?.threshold ?? '' };
    spell.description = sheet.text.replace(/\{(\w+)\}/g, (_, word) => String(words[word] ?? ''));
    return spell;
  }

  // Espacios de conjuro. El estado sigue siendo el del runtime del repo.
  const isPieceSpell = data => Boolean(data?.pieces && data.kind === 'spell');
  const costOf = data => isPieceSpell(data) ? Math.max(0, Math.trunc(Number(data.slotLevel) || 0)) : 0;
  const runtime = () => global.LuminousSpellcastingRuntime;
  function available(unit, data) {
    const level = costOf(data);
    if (!level) return Infinity;
    const check = runtime()?.canSpendSpellSlot?.(unit, data.classId, level);
    return Math.max(0, Number(check?.levelPool?.available) || 0);
  }
  function pay(unit, data) {
    const level = costOf(data);
    if (!level) return { paid: true, level: 0 };
    const result = runtime()?.spendSpellSlot?.(unit, data.classId, level);
    return { paid: Number(result?.spent) > 0, level };
  }
  // Aparta los espacios en orden. Lo que no alcance, o apunte a un objetivo no válido, no entra a la cola.
  function rejectUnpayable(queue, units) {
    const reserved = new Map(), rejected = [];
    for (const entry of [...queue].sort((a, b) => (a.localIndex || 0) - (b.localIndex || 0))) {
      const data = entry.plan?.data, level = costOf(data);
      if (isPieceSpell(data) && !targetAllowed(data, units[entry.plan.targetId])) { rejected.push(entry); continue; }
      if (!level) continue;
      const key = `${entry.ownerId}:${data.classId}:${level}`, used = reserved.get(key) || 0;
      if (used < available(units[entry.ownerId], data)) reserved.set(key, used + 1); else rejected.push(entry);
    }
    return rejected;
  }
  function targetAllowed(data, target) {
    if (!data?.onlyCreature) return true;
    if (!target) return true;
    const type = normalizeId(target.creatureType || target.mechanics?.creatureType);
    return !type || type === data.onlyCreature || type === 'humanoide' || target?.isPlayer === true;
  }

  return Object.freeze({ version: VERSION, SHEETS, has, formula, variables, compile, isPieceSpell, costOf, available, pay, rejectUnpayable, targetAllowed });
});
