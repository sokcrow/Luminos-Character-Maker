/* Datos de prueba del duelo. Niveles y nombres de Pierre y Angelo salen de la hoja "Skills" del DM.
   Los números de las skills salen de la tabla de 3 niveles de js/moon-system.js; los rivales y
   los puntos de Calipsys son inventados. Los efectos de estado son los que ya trae el repo. */
(function (global) {
  'use strict';
  const moon = global.LuminosMoonSystem, modulos = global.LuminosModulos;
  const copy = v => JSON.parse(JSON.stringify(v));
  const st = (status, potency, count, extra = {}) => ({ trigger: '[On Hit]', target: 'target', type: 'status', status, potency, count, ...extra });
  const explota = { trigger: '[On Hit]', target: 'target', type: 'tremor_burst' };
  const carga = count => ({ trigger: '[On Use]', target: 'self', type: 'status', status: 'charge', potency: 0, count });
  // nivel 1, 2 o 3; forma: pocas, medias, muchas o inversas. La inversa se guarda como en el editor: positiva y con la marca "negative".
  const skill = (id, name, tier, forma, nivel, damageType, sinAffinity, effects = [], extra = {}) => {
    const { basePower, coinPower, coinAmount } = moon.skill(tier, forma, nivel);
    return { id, name, kind: 'skill', tier, forma, basePower, coinPower: Math.abs(coinPower), coinAmount, coinType: coinPower < 0 ? 'negative' : 'positive', damageType, sinAffinity, effects, coins: Array.from({ length: coinAmount }, () => ({ effects: [] })), ...extra };
  };
  const SKILLS = Object.fromEntries([
    skill('pierre_revolver', 'Revolver Shot', 1, 'pocas', 35, 'Pierce', 'pride', [st('rupture', 2, 1)], { range: true }),
    skill('pierre_carpaccio', 'Carpaccio', 2, 'medias', 35, 'Slash', 'gluttony', [st('bleed', 2, 2)]),
    skill('pierre_mise', 'Mise en Place', 3, 'pocas', 35, 'Slash', 'wrath', [st('poise', 2, 2, { target: 'self' })]),
    skill('angelo_pasos', 'Pasos para la Perfección', 1, 'muchas', 30, 'Pierce', 'lust', [st('bleed', 1, 1)]),
    skill('angelo_arte', 'Arte Sanguíneo', 2, 'pocas', 30, 'Slash', 'gloom', [st('bleed', 3, 1)]),
    skill('angelo_obra', 'Mi Obra Maestra', 3, 'muchas', 30, 'Slash', 'pride', [st('bleed', 1, 1)]),
    skill('calipsys_directo', 'Golpe directo', 1, 'pocas', 32, 'Blunt', 'sloth', [st('tremor', 3, 2), carga(3)], { description: 'Gana 3 Charge al usarla.' }),
    skill('calipsys_nucleo', 'Núcleo ígneo', 2, 'medias', 32, 'Blunt', 'wrath', [st('burn', 2, 1), carga(4)], { description: 'Gana 4 Charge al usarla.' }),
    skill('calipsys_sobrecarga', 'Sobrecarga', 3, 'inversas', 32, 'Blunt', 'pride', [st('tremor', 2, 1), explota], { chargeSpend: { count: 6, power: 5 }, description: 'Gasta 6 Charge para ganar 5 de poder.' }),
    skill('rufian_golpe', 'Mazazo', 1, 'pocas', 30, 'Blunt', 'sloth', [st('tremor', 2, 1)]),
    skill('rufian_avalancha', 'Avalancha', 2, 'medias', 30, 'Blunt', 'wrath', [st('bind', 0, 1, { timing: 'next_turn' })]),
    skill('acechador_tajo', 'Tajo doble', 1, 'medias', 30, 'Slash', 'envy', [st('bleed', 1, 1)]),
    skill('acechador_emboscada', 'Emboscada', 3, 'muchas', 30, 'Pierce', 'envy', [st('bleed', 1, 1)]),
    skill('ocultista_dardo', 'Dardo sombrío', 1, 'pocas', 30, 'Pierce', 'gloom', [st('sinking', 3, 1)], { range: true }),
    skill('ocultista_colapso', 'Colapso', 2, 'inversas', 30, 'Pierce', 'pride', [st('sinking', 3, 1)], { range: true }),
    skill('bruto_aplastar', 'Aplastar', 1, 'pocas', 30, 'Blunt', 'gluttony', [st('rupture', 2, 1)]),
    skill('bruto_furia', 'Furia ciega', 3, 'inversas', 30, 'Blunt', 'wrath', []),
  ].map(row => [row.id, row]));

  // Ejemplos del módulo de elementos: ácido, veneno y hielo. Solo se agregan con el módulo prendido.
  const ELEMENTOS = { calipsys_directo: st('corrosion', 0, 2), acechador_tajo: st('poison', 0, 3), ocultista_dardo: st('chill', 0, 4) };

  // vida: la de su fórmula sin el bono de Constitución. clase, hechizos y raza solo cuentan con su módulo prendido.
  const HEROES = {
    pierre: { name: 'Pierre', arma: 'Cuchillo y revólver', vida: 145, level: 35, off: 38, def: 36, puntos: { vigor: 1, reflejos: 2, temple: 0, ingenio: 2, presencia: 3 },
      skills: ['pierre_revolver', 'pierre_carpaccio', 'pierre_mise'], resistances: 'Slash RESIST · Pierce NORMAL · Blunt WEAK', clase: 'sorcerer', hechizos: ['scorching_ray', 'shield'] },
    angelo: { name: 'Angelo', arma: 'Pincel', vida: 106, level: 30, off: 29, def: 31, puntos: { vigor: 2, reflejos: 2, temple: 0, ingenio: 1, presencia: 3 },
      skills: ['angelo_pasos', 'angelo_arte', 'angelo_obra'], resistances: 'Slash NORMAL · Pierce RESIST · Blunt NORMAL', clase: 'bard', hechizos: ['hold_person', 'hypnotic_pattern'], raza: 'mediano' },
    calipsys: { name: 'Calipsys', arma: 'Guanteletes', vida: 129, level: 32, off: 33, def: 35, puntos: { vigor: 2, reflejos: 2, temple: 1, ingenio: 3, presencia: 0 },
      skills: ['calipsys_directo', 'calipsys_nucleo', 'calipsys_sobrecarga'], resistances: 'Slash NORMAL · Pierce WEAK · Blunt RESIST' },
  };
  const RIVALS = [
    { id: 'rufian', name: 'Rufián', vida: 80, puntos: { vigor: 3, reflejos: 1, temple: 2, ingenio: 0, presencia: 2 }, skills: ['rufian_golpe', 'rufian_avalancha'], resistances: 'Slash NORMAL · Pierce WEAK · Blunt RESIST' },
    { id: 'acechador', name: 'Acechador', vida: 66, puntos: { vigor: 0, reflejos: 3, temple: 1, ingenio: 2, presencia: 2 }, skills: ['acechador_tajo', 'acechador_emboscada'], resistances: 'Slash RESIST · Pierce NORMAL · Blunt WEAK' },
    { id: 'ocultista', name: 'Ocultista', vida: 62, puntos: { vigor: 1, reflejos: 2, temple: 0, ingenio: 3, presencia: 2 }, skills: ['ocultista_dardo', 'ocultista_colapso'], resistances: 'Slash WEAK · Pierce NORMAL · Blunt NORMAL' },
    { id: 'bruto', name: 'Bruto', vida: 92, puntos: { vigor: 3, reflejos: 0, temple: 0, ingenio: 2, presencia: 3 }, skills: ['bruto_aplastar', 'bruto_furia'], resistances: 'Slash NORMAL · Pierce NORMAL · Blunt RESIST' },
  ];
  const GESTOS = ['walk1', 'walk2', 'attack', 'cast', 'hit', 'guard'];
  const dibujos = id => ({ combatSprite: `arte/${id}.svg`, poseSprites: Object.fromEntries(GESTOS.map(g => [g, `arte/${id}-${g}.svg`])) });
  const flags = ids => Object.fromEntries(ids.map(id => [id, true]));
  const tiro = rango => rango[0] + Math.floor(Math.random() * (rango[1] - rango[0] + 1));
  // La vista del jugador solo muestra lo que su grupo ya conoce del rival; aquí ya conocen vida, sanidad y velocidad.
  const conocido = { hp: true, sp: true, speed: true, resistances: true };

  // heroes: ids en el orden de los jugadores. El primero es la ventana j1, el segundo j2, y así.
  function estado(heroes = ['pierre'], { slots = 1, serial = 1, rivales = RIVALS.length, modulos: elegidos = {}, puntos = {} } = {}) {
    const units = {}, jugadores = {}, on = modulos ? modulos.normalizar(elegidos) : {};
    const comun = (row, nivel, reparto, i) => {
      const ficha = moon.ficha({ nivel, vida: row.vida, puntos: reparto }), speed = tiro(ficha.speedRange);
      return { ...ficha, name: row.name, sp: moon.startingSp(ficha), level: nivel, resistances: row.resistances, creatureType: 'humanoid', skillIds: row.skills, equippedSkillIndex: flags(row.skills),
        battleActive: true, isBackup: false, deploymentState: 'field', speed, speedBaseRoll: speed, speedRollTurn: 1, speedTie: Math.random() };
    };
    [heroes].flat().forEach((hero, n) => {
      const h = HEROES[hero] || HEROES.pierre, player = `p${n + 1}`, uid = `j${n + 1}`, unitId = `player:${player}`;
      const base = { ...comun(h, h.level, puntos[hero] || h.puntos, n), characterName: h.name, actionSlots: slots, offensiveLevel: h.off, defensiveLevel: h.def, ...dibujos(hero), inventario_activo: {},
        characterBuild: { skillDeck: { tier1: h.skills[0], tier2: h.skills[1], tier3: h.skills[2] } } };
      modulos?.aplicar(base, h, on);
      jugadores[player] = { ...copy(base), uid };
      units[unitId] = { ...copy(base), id: unitId, combatId: unitId, isPlayer: true, canonicalScope: 'player', canonicalPlayerKey: player, canonicalOwnerUid: uid, ownerPlayerId: player, ownerUid: uid, playerId: player,
        category: 'player', faction: 'ally', skillSlotIds: [h.skills[0], h.skills[0], h.skills[0], h.skills[1], h.skills[1], h.skills[2]], actionSlotIndex: Object.fromEntries(Array.from({ length: slots }, (_, i) => [i, true])) };
    });
    RIVALS.slice(0, rivales).forEach((r, i) => { units[r.id] = { ...(modulos?.aplicar({}, { }, { elementos: on.elementos }) || {}), ...comun(r, 30, r.puntos, i), id: r.id, isPlayer: false, category: 'enemy', faction: 'enemy', actionSlots: 1, actionSlotIndex: { 0: true }, offensiveLevel: 30, defensiveLevel: 30, ...dibujos(r.id) }; });
    const skills = copy(SKILLS);
    if (on.elementos) for (const [id, efecto] of Object.entries(ELEMENTOS)) skills[id].effects.push(copy(efecto));
    const compendium_progress = Object.fromEntries(Object.keys(jugadores).map(id => [id, { units: Object.fromEntries(RIVALS.map(r => [r.id, { schemaVersion: 1, unitId: r.id, encountered: true, known: conocido }])) }]));
    return { 'campaña': { compendium_progress, config: { dm_uid: 'dm' }, estado_mundo: { instancia_activa: 'combate' }, jugadores, base_datos_skills: skills, base_datos_unidades: {}, actores: {},
      combate: { estado: { phase: 'PRE_COMBAT_PLANNING', round: 1, active: true, encounterId: `duelo-de-prueba-${serial}`, presentation: 'full', modulos: on }, combatants: units } } };
  }
  global.LuminosDueloDatos = Object.freeze({ estado, HEROES, RIVALS, SKILLS });
})(typeof window === 'undefined' ? globalThis : window);
