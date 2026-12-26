/* Moon System: las reglas base del combate, solo con mecánicas de Project Moon.
   No conoce hechizos ni razas; esos son módulos aparte (js/moon-modulos.js).
   Una unidad las usa cuando trae `moon` con sus cinco estadísticas. Sin ese dato, el
   combate de siempre no cambia. Todo lo que se quiera ajustar está en REGLAS y FORMAS. */
(function (global, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LuminosMoonSystem = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const ESTADISTICAS = Object.freeze(['vigor', 'reflejos', 'temple', 'ingenio', 'presencia']);

  // Cada número es lo que da UN punto, salvo donde se diga otra cosa.
  const REGLAS = {
    nivelesPorRango: 20, topeSobreRango: 2, reparto: [2, 2, 1, 1, 0],
    vigor: { vida: .05, guard: 2 },
    reflejos: { velocidad: 1, evade: 1 },
    temple: { sp: 2 },
    ingenio: { estado: 3 },
    presencia: { sp: 3 },
    velocidad: [1, 4],
    guard: { base: 8, moneda: 10 },
    evade: { base: 8, moneda: 8 },
    // Como en Limbus: ganar da 10, 20% más por cada choque después del primero; derribar da 10
    // a quien pega y 5 a sus aliados. inversaGana sustituye lo que da ganar.
    sanidad: { ganar: 10, porChoque: .2, inversaGana: -15, derribar: 10, aliadoDerriba: 5, caeAliado: -10, panico: -45 },
    // Cada choque ganado suma 3% al daño de los golpes que siguen.
    dano: { porChoque: .03 },
  };
  // Skills de 3 niveles: [base, poder por cara, monedas]. Números de rango 2.
  const FORMAS = {
    1: { pocas: [8, 6, 1], medias: [3, 5, 2], muchas: [1, 4, 3], inversas: [10, -5, 2] },
    2: { pocas: [11, 8, 1], medias: [8, 5, 2], muchas: [5, 4, 3], inversas: [15, -5, 2] },
    3: { pocas: [9, 7, 2], medias: [7, 5, 3], muchas: [5, 4, 4], inversas: [19, -5, 3] },
  };

  const num = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const activo = unit => Boolean(unit?.moon && typeof unit.moon === 'object');
  const puntos = (unit, cual) => activo(unit) ? Math.max(0, Math.trunc(num(unit.moon[cual]))) : 0;
  const rango = nivel => 1 + Math.floor(Math.max(1, num(nivel, 1)) / REGLAS.nivelesPorRango);
  const tope = nivel => rango(nivel) + REGLAS.topeSobreRango;
  // Rango 1 reparte 2,2,1,1,0; rango 2, 3,2,2,1,0; después, dos puntos más por rango.
  const puntosPorNivel = nivel => REGLAS.reparto.reduce((sum, n) => sum + n, 0) + 2 * (rango(nivel) - 1);

  function skill(nivel, forma, nivelPersonaje = 20) {
    const fila = FORMAS[nivel]?.[forma];
    if (!fila) throw new Error(`MOON_FORMA:${nivel}:${forma}`);
    return { basePower: Math.max(0, fila[0] + rango(nivelPersonaje) - 2), coinPower: fila[1], coinAmount: fila[2] };
  }
  // Lo que la ficha guarda en la unidad a partir de su vida base y sus puntos.
  function ficha({ nivel = 20, vida = 100, puntos: reparto = {} } = {}) {
    const moon = Object.fromEntries(ESTADISTICAS.map(key => [key, Math.max(0, Math.min(tope(nivel), Math.trunc(num(reparto[key]))))]));
    const hp = Math.max(1, Math.round(vida * (1 + REGLAS.vigor.vida * moon.vigor))), extra = REGLAS.reflejos.velocidad * moon.reflejos;
    return { moon, hp, maxHp: hp, speedRange: REGLAS.velocidad.map(v => v + extra), speedRangeSource: 'authored-range' };
  }

  const startingSp = unit => REGLAS.temple.sp * puntos(unit, 'temple');
  function defensa(unit, tipo) {
    if (!activo(unit)) return null;
    if (tipo === 'guard') return { basePower: REGLAS.guard.base + REGLAS.vigor.guard * puntos(unit, 'vigor'), coinPower: REGLAS.guard.moneda };
    if (tipo === 'evade') return { basePower: REGLAS.evade.base + REGLAS.reflejos.evade * puntos(unit, 'reflejos'), coinPower: REGLAS.evade.moneda };
    return null;
  }
  // Ingenio: solo el primer estado con potencia que cada quien le ponga a un rival en el turno.
  function statusBonus(unit, target, round) {
    if (!puntos(unit, 'ingenio') || !target || target.faction === unit.faction || unit.moonIngenioRound === round) return 0;
    unit.moonIngenioRound = round;
    return REGLAS.ingenio.estado * puntos(unit, 'ingenio');
  }
  const clashSpGain = (unit, coinPower, choques, normal) => !activo(unit) ? normal : coinPower < 0 ? REGLAS.sanidad.inversaGana
    : Math.floor(REGLAS.sanidad.ganar * (1 + REGLAS.sanidad.porChoque * Math.max(0, num(choques, 1) - 1)) + 1e-9);
  // Limbus suma los modificadores fijos (resistencia, nivel, crítico y choques) antes de aplicar los de estados.
  function danoFijo(unit, { fisica = 1, pecado = 1, nivel = 1, critico = 1, choques = 0 } = {}) {
    if (!activo(unit)) return null;
    const res = x => x < 0 ? -.5 : x < 1 ? (x - 1) / 2 : x - 1;
    return Math.max(.05, 1 + res(fisica) + res(pecado) + (nivel - 1) + (critico - 1) + REGLAS.dano.porChoque * Math.max(0, num(choques)));
  }
  const vivo = unit => Boolean(unit) && unit.battleActive !== false && !unit.isBackup && num(unit.hp) > 0;
  // Presencia: el aliado con menos sanidad la recupera. Si pelea solo, la pierde el rival.
  function presencia(units, winnerId, loserId) {
    const winner = units[winnerId], monto = REGLAS.presencia.sp * puntos(winner, 'presencia');
    if (!monto) return [];
    const aliados = Object.values(units).filter(u => u.id !== winnerId && u.faction === winner.faction && vivo(u));
    if (!aliados.length) return vivo(units[loserId]) ? [{ id: loserId, sp: -monto }] : [];
    aliados.sort((a, b) => num(a.sp) - num(b.sp) || String(a.id).localeCompare(String(b.id)));
    return [{ id: aliados[0].id, sp: monto }];
  }
  // Compara antes y después de un golpe: quién cayó y a quién le mueve la sanidad.
  function caidas(before, units, killerId) {
    const cambios = [];
    for (const unit of Object.values(units)) {
      if (!(num(before?.[unit.id]?.hp) > 0) || num(unit.hp) > 0) continue;
      const killer = units[killerId];
      if (activo(killer) && vivo(killer) && killer.faction !== unit.faction) {
        cambios.push({ id: killer.id, sp: REGLAS.sanidad.derribar });
        for (const otro of Object.values(units)) if (otro.id !== killer.id && otro.faction === killer.faction && activo(otro) && vivo(otro)) cambios.push({ id: otro.id, sp: REGLAS.sanidad.aliadoDerriba });
      }
      for (const aliado of Object.values(units)) if (aliado.id !== unit.id && aliado.faction === unit.faction && activo(aliado) && vivo(aliado)) cambios.push({ id: aliado.id, sp: REGLAS.sanidad.caeAliado });
    }
    return cambios;
  }
  const enPanico = unit => activo(unit) && vivo(unit) && num(unit.sp) <= REGLAS.sanidad.panico;

  // El Moon System usa los estados de Limbus. Una familia aparte solo entra si la partida la agregó a la unidad.
  const familiaPermitida = (unit, familia) => !activo(unit) || familia !== 'elements' || unit.familiasEstado?.[familia] === true;
  // Quita de una skill los estados que la partida no usa, para que tampoco salgan en su texto.
  function limpiarSkill(unit, skill, familyOf) {
    if (!activo(unit) || typeof familyOf !== 'function') return skill;
    const pasan = rows => Array.isArray(rows) ? rows.filter(row => !row?.status || familiaPermitida(unit, familyOf(row.status))) : rows;
    return { ...skill, effects: pasan(skill.effects), coins: Array.isArray(skill.coins) ? skill.coins.map(coin => coin?.effects ? { ...coin, effects: pasan(coin.effects) } : coin) : skill.coins };
  }

  return Object.freeze({ familiaPermitida, limpiarSkill, ESTADISTICAS, REGLAS, FORMAS, activo, puntos, rango, tope, puntosPorNivel, skill, ficha, startingSp, defensa, statusBonus, clashSpGain, danoFijo, presencia, caidas, enPanico });
});
