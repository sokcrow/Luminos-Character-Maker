/* Juega por un jugador con los mismos botones de la pantalla: espacio, menú, skill, objetivo y READY.
   No calcula nada del combate ni escribe en el servidor por su cuenta. */
(function (global) {
  'use strict';
  const espera = ms => new Promise(done => setTimeout(done, ms));
  const azar = lista => lista[Math.floor(Math.random() * lista.length)];
  const visible = nodo => Boolean(nodo && !nodo.disabled && !nodo.hidden);
  async function hasta(prueba, vigente, ms = 4000) {
    for (let t = 0; t < ms; t += 80) { if (!vigente()) return null; const valor = prueba(); if (valor) return valor; await espera(80); }
    return null;
  }

  function crear(ventana, { vigente, ritmo = 450, gusto = Math.random } = {}) {
    const doc = () => ventana.document, combate = () => ventana.LuminousCombat073;
    // Si su personaje ya cayó, el jugador solo mira: la pantalla sigue a otro aliado que no es suyo.
    const yo = () => { const u = combate()?.combatants?.()[combate().playerId?.()]; return u && u.playerId === ventana.LuminousCombatLiveAdapter073?.state?.playerId ? u : null; };
    const rivales = () => Object.values(combate().combatants()).filter(u => u.faction === 'enemy' && Number(u.hp) > 0);
    const cuerpo = () => doc().getElementById('category-body');

    async function elegir(menu, ranura) {
      ventana.selectSlot?.(ranura);
      const boton = await hasta(() => { const b = doc().querySelector(`[data-menu="${menu}"]`); return visible(b) && b.getAttribute('aria-hidden') !== 'true' ? b : null; }, vigente, 1500);
      if (!boton) return false;
      await espera(ritmo); boton.click();
      const filas = await hasta(() => { const f = [...cuerpo().querySelectorAll('button.skill-option')].filter(b => visible(b) && b.getAttribute('aria-disabled') !== 'true'); return f.length ? f : null; }, vigente, 1500);
      if (!filas) return false;
      await espera(ritmo); azar(filas).click();
      const confirmar = await hasta(() => [...cuerpo().querySelectorAll('button')].find(b => visible(b) && /confirm/i.test(`${b.id} ${b.className} ${b.textContent}`)), vigente, 1200);
      if (confirmar) { await espera(ritmo); confirmar.click(); }
      await espera(200);
      if (combate().uiState().targeting) {
        const lista = await hasta(() => { const b = [...doc().querySelectorAll('#combat-target-list button')]; return b.length ? b : null; }, vigente, 1200);
        await espera(ritmo);
        const vivos = new Set(rivales().map(u => u.id)), opciones = (lista || []).filter(b => vivos.has(b.dataset.targetOwner));
        if (opciones.length) azar(opciones).click(); else { const rival = azar(rivales()); if (!rival) return false; combate().chooseTarget(rival.id, 0); }
        const choque = await hasta(() => { const b = doc().getElementById('clash-forecast-confirm'); return visible(b) ? b : null; }, vigente, 500);
        if (choque) { await espera(ritmo * 1.6); choque.click(); }
      }
      return true;
    }
    async function turno() {
      const unidad = yo();
      if (Number(unidad?.hp) > 0 && !unidad.incapacitated) {
        const conHechizos = (unidad.spellLoadout?.spellIds || []).length > 0;
        for (let i = 0; i < Math.max(1, Number(unidad.actionSlots) || 1); i++) {
          const primero = conHechizos && gusto() < .45 ? 'spells' : 'skills';
          if (!await elegir(primero, i) && vigente()) await elegir('skills', i);
          if (!vigente()) return;
        }
      }
      await espera(ritmo);
      const listo = doc().getElementById('ready');
      if (vigente() && listo && !combate().uiState().ready) listo.click();
    }
    async function jugar() {
      let ultima = 0;
      while (vigente()) {
        const estado = combate()?.uiState?.();
        if (estado && !estado.running && !estado.ready && estado.round > ultima && yo() && rivales().length) {
          ultima = estado.round;
          await espera(500 + gusto() * 1600);
          try { if (vigente()) await turno(); } catch (error) { console.error('[Piloto]', error); }
        }
        await espera(150);
      }
    }
    return Object.freeze({ jugar, turno });
  }
  global.LuminosPiloto = Object.freeze({ crear });
})(window);
