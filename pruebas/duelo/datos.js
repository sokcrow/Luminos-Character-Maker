/* Datos de prueba del duelo. HP, niveles y fórmulas salen de la hoja "Skills" del DM;
   los rivales son inventados para la prueba. */
(function (global) {
  'use strict';
  const copy = v => JSON.parse(JSON.stringify(v));
  const st = (status, potency, count, trigger = '[On Hit]', target = 'target') => ({ trigger, target, type: 'status', status, potency, count });
  const skill = (id, name, tier, basePower, coinPower, coinAmount, damageType, sinAffinity, effects = [], extra = {}) =>
    ({ id, name, kind: 'skill', tier, basePower, coinPower, coinAmount, coinType: 'positive', damageType, sinAffinity, effects, coins: Array.from({ length: coinAmount }, () => ({ effects: [] })), ...extra });
  const SKILLS = Object.fromEntries([
    skill('pierre_revolver', 'Revolver Shot', 1, 6, 10, 1, 'Pierce', 'pride', [st('rupture', 2, 1)], { range: true }),
    skill('pierre_carpaccio', 'Carpaccio', 2, 6, 3, 2, 'Slash', 'gluttony', [st('bleed', 2, 2)]),
    skill('pierre_mise', 'Mise en Place', 3, 6, 7, 2, 'Slash', 'wrath', [st('poise', 2, 2, '[On Hit]', 'self')]),
    skill('angelo_pasos', 'Pasos para la Perfección', 1, 2, 3, 3, 'Pierce', 'lust', [st('bleed', 2, 1)]),
    skill('angelo_arte', 'Arte Sanguíneo', 2, 8, 8, 1, 'Slash', 'gloom', [st('bleed', 1, 1)]),
    skill('angelo_obra', 'Mi Obra Maestra', 3, 3, 4, 4, 'Slash', 'pride', [st('bleed', 1, 1)]),
    skill('rufian_golpe', 'Mazazo', 1, 5, 7, 1, 'Blunt', 'sloth', [st('tremor', 2, 1)]),
    skill('acechador_tajo', 'Tajo doble', 1, 4, 4, 2, 'Slash', 'envy', [st('bleed', 1, 1)]),
    skill('ocultista_dardo', 'Dardo sombrío', 1, 4, 9, 1, 'Pierce', 'gloom', [st('sinking', 2, 1)], { range: true }),
  ].map(row => [row.id, row]));

  const HEROES = {
    pierre: { name: 'Pierre', hp: 159, level: 35, off: 38, def: 36, spellMod: 8, speed: 6, classId: 'sorcerer', spells: ['scorching_ray', 'shield'],
      skills: ['pierre_revolver', 'pierre_carpaccio', 'pierre_mise'], scores: { str: 10, dex: 18, con: 14, int: 18, wis: 13, cha: 20 } },
    angelo: { name: 'Angelo', hp: 118, level: 30, off: 29, def: 31, spellMod: 7, speed: 6, classId: 'bard', spells: ['hold_person', 'hypnotic_pattern'],
      skills: ['angelo_pasos', 'angelo_arte', 'angelo_obra'], scores: { str: 14, dex: 16, con: 15, int: 15, wis: 14, cha: 18 } },
  };
  const RIVALS = [
    { id: 'rufian', name: 'Rufián', hp: 230, skills: ['rufian_golpe'], speed: 4 },
    { id: 'acechador', name: 'Acechador', hp: 170, skills: ['acechador_tajo'], speed: 7 },
    { id: 'ocultista', name: 'Ocultista', hp: 150, skills: ['ocultista_dardo'], speed: 5 },
  ];
  const mods = scores => Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, { value: v, mod: Math.floor((v - 10) / 2) }]));
  const flags = ids => Object.fromEntries(ids.map(id => [id, true]));

  function estado(hero = 'pierre', { slots = 2, serial = 1 } = {}) {
    const h = HEROES[hero] || HEROES.pierre, unitId = 'player:p1';
    const build = { classId: h.classId, classes: [{ classId: h.classId, levels: h.level }], skillDeck: { tier1: h.skills[0], tier2: h.skills[1], tier3: h.skills[2] }, spellLoadout: { schemaVersion: 1, spellIds: h.spells } };
    const base = { characterName: h.name, name: h.name, hp: h.hp, maxHp: h.hp, sp: 0, actionSlots: slots, level: h.level, offensiveLevel: h.off, defensiveLevel: h.def, spellMod: h.spellMod,
      stats: mods(h.scores), scores: h.scores, classes: build.classes, classId: h.classId, spellLoadout: build.spellLoadout, characterBuild: build, creatureType: 'humanoid',
      combatSprite: `arte/${hero}.svg`, inventario_activo: {} };
    const units = {
      [unitId]: { ...copy(base), id: unitId, combatId: unitId, isPlayer: true, canonicalScope: 'player', canonicalPlayerKey: 'p1', canonicalOwnerUid: 'jugador', ownerPlayerId: 'p1', ownerUid: 'jugador', playerId: 'p1',
        category: 'player', faction: 'ally', battleActive: true, isBackup: false, deploymentState: 'field', skillIds: h.skills, skillSlotIds: [h.skills[0], h.skills[0], h.skills[0], h.skills[1], h.skills[1], h.skills[2]],
        equippedSkillIndex: flags(h.skills), actionSlotIndex: Object.fromEntries(Array.from({ length: slots }, (_, i) => [i, true])), speed: h.speed, speedBaseRoll: h.speed, speedRollTurn: 1, speedTie: .1 },
    };
    RIVALS.forEach((r, i) => { units[r.id] = { id: r.id, name: r.name, isPlayer: false, category: 'enemy', faction: 'enemy', battleActive: true, isBackup: false, deploymentState: 'field', hp: r.hp, maxHp: r.hp, sp: 0, actionSlots: 1,
      skillIds: r.skills, equippedSkillIndex: flags(r.skills), actionSlotIndex: { 0: true }, level: 33, offensiveLevel: 33, defensiveLevel: 33, creatureType: 'humanoid', stats: mods({ str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 }),
      combatSprite: `arte/${r.id}.svg`, speed: r.speed, speedBaseRoll: r.speed, speedRollTurn: 1, speedTie: .2 + i / 10 }; });
    return { 'campaña': { config: { dm_uid: 'dm' }, estado_mundo: { instancia_activa: 'combate' }, jugadores: { p1: { ...copy(base), uid: 'jugador' } }, base_datos_skills: copy(SKILLS), base_datos_unidades: {}, actores: {},
      combate: { estado: { phase: 'PRE_COMBAT_PLANNING', round: 1, active: true, encounterId: `duelo-de-prueba-${serial}`, presentation: 'full' }, combatants: units } } };
  }
  global.LuminosDueloDatos = Object.freeze({ estado, HEROES, RIVALS, SKILLS });
})(typeof window === 'undefined' ? globalThis : window);
