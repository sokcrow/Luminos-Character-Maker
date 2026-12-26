/* Módulos opcionales del Moon System. El DM los prende o apaga al crear la partida y
   quedan guardados en el encuentro (estado.modulos). El combate base corre sin este archivo.
   Cada módulo solo agrega algo a la unidad; ninguno cambia las reglas de js/moon-system.js. */
(function (global, factory) {
  'use strict';
  const api = factory(global);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LuminosModulos = api;
})(typeof window !== 'undefined' ? window : globalThis, function (global) {
  'use strict';
  const num = value => Number(value) || 0;
  const RAZAS = {
    mediano: { nombre: 'Mediano', rasgo: 'Suerte', texto: 'La primera cruz que saque en cada turno se vuelve a lanzar.', repiteCruz: 1 },
  };
  const LISTA = [
    { id: 'hechizos', nombre: 'Hechizos de D&D', poner(unit, ficha) {
      if (!ficha.hechizos?.length) return;
      const classes = [{ classId: ficha.clase, levels: unit.level }], spellLoadout = { schemaVersion: 1, spellIds: [...ficha.hechizos] };
      Object.assign(unit, { classId: ficha.clase, classes, spellLoadout });
      Object.assign(unit.characterBuild ||= {}, { classId: ficha.clase, classes, spellLoadout });
    } },
    { id: 'razas', nombre: 'Razas de D&D', poner(unit, ficha) { if (RAZAS[ficha.raza]) unit.raza = ficha.raza; } },
    // Chill, Frozen, Shock, Corrosion, Poison, Decay y Radiance: la familia "elements" de js/status-library.js.
    { id: 'elementos', nombre: 'Estados de elementos', poner(unit) { unit.familiasEstado = { ...(unit.familiasEstado || {}), elements: true }; } },
  ];
  const normalizar = elegidos => Object.fromEntries(LISTA.map(row => [row.id, elegidos?.[row.id] === true]));
  function aplicar(unit, ficha, elegidos) { const on = normalizar(elegidos); for (const row of LISTA) if (on[row.id]) row.poner(unit, ficha || {}); return unit; }

  // Suerte: solo cuando la cara conviene, así no estorba a una moneda inversa.
  function repiteCruz(unit, coinPower, round) {
    const veces = num(RAZAS[unit?.raza]?.repiteCruz);
    if (!veces || !(coinPower > 0)) return false;
    if (unit.razaTurno?.round !== round) unit.razaTurno = { round, veces: 0 };
    if (unit.razaTurno.veces >= veces) return false;
    unit.razaTurno.veces += 1;
    return true;
  }
  return Object.freeze({ LISTA, RAZAS, normalizar, aplicar, repiteCruz });
});
