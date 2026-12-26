/* HUD del Moon System: vida y sanidad bajo cada personaje, y el tablero del choque.
   Solo dibuja lo que el motor ya resolvió; no calcula reglas ni escribe datos. */
(function (global, factory) {
  'use strict';
  const api = factory(global);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LuminosMoonHud = api;
})(typeof window !== 'undefined' ? window : globalThis, function (global) {
  'use strict';
  const doc = global.document, $ = id => doc?.getElementById(id);
  const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const esc = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const corto = (text, max) => { const t = String(text ?? ''); return t.length > max ? `${t.slice(0, max - 1)}…` : t; };
  const motor = () => global.LuminousCombat073;
  const unidad = id => motor()?.combatants?.()?.[id];
  const signo = value => value > 0 ? `+${value}` : String(value);
  const LETRA = 'font-family="Impact,Haettenschweiler,\'Arial Narrow Bold\',sans-serif"';

  /* ---- Vida y sanidad ---- */
  // La sanidad crece desde el centro: a la derecha sube la probabilidad de cara, a la izquierda baja.
  function placa({ nombre = '', hp = 0, maxHp = 1, escudo = 0, sp = 0, minSp = -45, maxSp = 45, umbrales = [], verHp = true, verSp = true } = {}) {
    const W = 252, pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp))), shield = Math.max(0, Math.min(1, escudo / Math.max(1, maxHp)));
    const mitad = W / 2 - 4, lado = sp >= 0 ? Math.min(1, sp / Math.max(1, maxSp)) : Math.min(1, sp / Math.min(-1, minSp));
    const tono = sp >= 0 ? '#5cc3e6' : '#e2574c', color = pct > .5 ? '#e8593c' : pct > .25 ? '#e07f2e' : '#d23030';
    return `<rect x="0" y="0" width="${W + 8}" height="106" rx="9" fill="#0b0a0d" fill-opacity=".84"/>
<text x="9" y="27" ${LETRA} font-size="25" fill="#efe4cf">${esc(corto(nombre, 12))}</text>
<text x="${W - 1}" y="29" text-anchor="end" ${LETRA} font-size="31" fill="${escudo > 0 ? '#8fdcff' : '#fff3df'}">${verHp ? Math.round(hp) : '?'}${verHp && escudo > 0 ? `<tspan font-size="22"> +${Math.round(escudo)}</tspan>` : ''}</text>
<rect x="6" y="36" width="${W - 4}" height="24" rx="3" fill="#341311"/>
${verHp ? `<rect class="moon-hp-lenta" x="6" y="36" width="${((W - 4) * pct).toFixed(1)}" height="24" rx="3" fill="#ffd9a8"/><rect x="6" y="36" width="${((W - 4) * pct).toFixed(1)}" height="24" rx="3" fill="${color}"/>${escudo > 0 ? `<rect x="6" y="36" width="${((W - 4) * shield).toFixed(1)}" height="9" rx="3" fill="#79d2ff"/>` : ''}` : ''}
${umbrales.filter(v => v > 0 && v < 100 && v / 100 < pct).map(v => `<rect x="${(6 + (W - 4) * v / 100 - 1.5).toFixed(1)}" y="36" width="3" height="24" fill="#0b0a0d"/>`).join('')}
<rect x="6" y="70" width="${W - 4}" height="28" rx="3" fill="#17202a"/>
${verSp ? `<rect x="${(sp >= 0 ? W / 2 + 4 : W / 2 + 4 - mitad * lado).toFixed(1)}" y="70" width="${(mitad * lado).toFixed(1)}" height="28" fill="${tono}"/>` : ''}
<rect x="${W / 2 + 2.5}" y="67" width="3" height="34" fill="#efe4cf"/>
<text x="${sp >= 0 ? 12 : W - 4}" y="93" text-anchor="${sp >= 0 ? 'start' : 'end'}" ${LETRA} font-size="25" fill="#fff">${verSp ? `SP ${signo(Math.round(sp))}` : 'SP ?'}</text>`;
  }
  function vitales(id) {
    const unit = unidad(id), token = $(`token-${id}`), casa = token?.querySelector('.combatant');
    if (!unit || !casa) return false;
    let svg = token.querySelector('.moon-vitales');
    if (!svg) {
      svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'moon-vitales'); svg.setAttribute('viewBox', '0 0 260 106'); svg.setAttribute('role', 'img');
      casa.appendChild(svg); $('game-container')?.classList.add('moon-hud');
    }
    const rival = unit.faction === 'enemy', sabe = dato => !rival || global.observationKnown?.(unit, dato) !== false;
    const pools = unit.shieldPools || {}, datos = { nombre: unit.name, hp: num(unit.hp), maxHp: num(unit.maxHp), escudo: num(pools.ephemeral) + num(pools.frozen), sp: num(unit.sp),
      minSp: num(unit.minSp) || -45, maxSp: num(unit.maxSp) || 45, umbrales: unit.staggerThresholds || [], verHp: sabe('hp'), verSp: sabe('sp') };
    const clave = JSON.stringify(datos);
    if (svg.dataset.clave === clave) return true;
    const antes = num(svg.dataset.hp || datos.hp);
    svg.dataset.clave = clave; svg.dataset.hp = String(datos.hp);
    svg.innerHTML = placa(datos);
    svg.setAttribute('aria-label', `${unit.name}: vida ${datos.verHp ? Math.round(datos.hp) : 'desconocida'}, sanidad ${datos.verSp ? Math.round(datos.sp) : 'desconocida'}`);
    // La parte clara se queda un momento y baja después, para ver cuánto quitó el golpe.
    const lenta = svg.querySelector('.moon-hp-lenta');
    if (lenta && antes > datos.hp && typeof lenta.animate === 'function') {
      const ancho = 248 * Math.min(1, antes / Math.max(1, datos.maxHp)), fin = 248 * Math.max(0, datos.hp) / Math.max(1, datos.maxHp);
      lenta.animate([{ width: `${ancho}px` }, { width: `${ancho}px`, offset: .45 }, { width: `${fin}px` }], { duration: 760, easing: 'ease-out' });
    }
    return true;
  }

  /* ---- El choque ---- */
  const estado = { tablero: null, cierre: null };
  // Cada lado: nombre, skill, total de monedas, cuántas quedan, caras y cruces del choque en curso y poder.
  function moneda(x, y, tipo, inversa, nueva) {
    if (tipo === 'rota') return `<g transform="translate(${x} ${y})" opacity=".5"><circle r="9" fill="none" stroke="#8d8072" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M-4 -7 L1 -1 L-2 1 L4 7" fill="none" stroke="#8d8072" stroke-width="1.5"/></g>`;
    const cara = tipo === 'cara', fondo = cara ? (inversa ? '#d4483c' : '#f1bd3d') : tipo === 'cruz' ? '#4a4450' : '#201c24';
    const borde = cara ? (inversa ? '#ffb1a6' : '#fff0b8') : tipo === 'cruz' ? '#8f8798' : inversa ? '#b2544a' : '#a48a4a';
    return `<g transform="translate(${x} ${y})"><g${nueva ? ' class="moon-cae"' : ''}><circle r="9.5" fill="${fondo}" stroke="${borde}" stroke-width="2"/>${cara ? `<path d="${inversa ? 'M-4 0 H4' : 'M-4 0 H4 M0 -4 V4'}" stroke="#1b1118" stroke-width="2.4"/>` : tipo === 'cruz' ? '<circle r="2" fill="#8f8798"/>' : ''}</g></g>`;
  }
  function lado(datos, derecha) {
    const ancla = derecha ? 'end' : 'start', x = derecha ? 388 : 12, dir = derecha ? -1 : 1, gana = datos.va === 'gana', pierde = datos.va === 'pierde', arriba = gana || datos.arriba === true;
    const total = Math.max(1, datos.total), paso = Math.min(23, 126 / total), monedas = [];
    for (let i = 0; i < total; i++) {
      const rota = i < total - datos.quedan, tirada = datos.tiradas[i - (total - datos.quedan)];
      monedas.push(moneda(x + dir * (10 + i * paso), 76, rota ? 'rota' : tirada === 'head' ? 'cara' : tirada === 'tail' ? 'cruz' : 'espera', datos.inversa, !rota && i - (total - datos.quedan) === datos.tiradas.length - 1));
    }
    return `<text x="${x}" y="21" text-anchor="${ancla}" ${LETRA} font-size="17" fill="#efe4cf">${esc(corto(datos.nombre, 14))}</text>
<rect x="${derecha ? 380 : 12}" y="32" width="8" height="8" rx="2" fill="${datos.color}"/>
<text x="${x + dir * 13}" y="41" text-anchor="${ancla}" font-family="system-ui,sans-serif" font-size="13" fill="#e6dccb">${esc(corto(datos.skill, 21))}</text>
<text x="${x}" y="58" text-anchor="${ancla}" font-family="system-ui,sans-serif" font-size="12" fill="#c9bdb0">${datos.base} ${datos.porCara < 0 ? '−' : '+'} ${Math.abs(datos.porCara)} por cara</text>
${monedas.join('')}
<text x="${derecha ? 229 : 171}" y="86" text-anchor="middle" ${LETRA} font-size="${gana ? 44 : 38}" fill="${arriba ? '#ffe37a' : pierde ? '#83797c' : '#fff'}">${datos.poder ?? ''}</text>`;
  }
  function tablero(t) {
    // Durante la tirada brilla el poder más alto; la barra de abajo es la probabilidad de ganar todo el choque.
    for (const [uno, otro] of [[t.izq, t.der], [t.der, t.izq]]) uno.arriba = !uno.va && uno.poder != null && otro.poder != null && uno.poder > otro.poder;
    const a = Math.round(Math.max(0, Math.min(1, t.odds)) * 100), corte = 4 + 392 * a / 100;
    return `<rect x="1" y="1" width="398" height="128" rx="10" fill="#0b0a0d" fill-opacity=".92" stroke="#6b5636"/>
${lado(t.izq, false)}${lado(t.der, true)}
<text x="200" y="20" text-anchor="middle" ${LETRA} font-size="13" fill="#c8a861">${t.vuelta ? `CHOQUE ${t.vuelta}` : 'CHOQUE'}</text>
<rect x="4" y="98" width="${(corte - 4).toFixed(1)}" height="9" fill="#5cc3e6"/><rect x="${corte.toFixed(1)}" y="98" width="${(396 - corte).toFixed(1)}" height="9" fill="#e2574c"/><rect x="${(corte - 1.5).toFixed(1)}" y="95" width="3" height="15" fill="#fff"/>
<text x="12" y="123" ${LETRA} font-size="14" fill="#9fdcf0">${t.fin ? '' : `${a}%`}</text><text x="388" y="123" text-anchor="end" ${LETRA} font-size="14" fill="#f3a098">${t.fin ? '' : `${100 - a}%`}</text>
<text x="200" y="123" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="600" fill="#efe4cf">${esc(t.fin || (a === 50 ? 'Va parejo' : `Ventaja: ${corto(a > 50 ? t.izq.nombre : t.der.nombre, 14)}`))}</text>`;
  }

  const leer = id => global.LuminousCombatHudMotion073?.canRead?.(id) !== false;
  function combatiente(entry, quedan) {
    const plan = entry.plan || {}, data = global.statusClashData?.(plan, unidad(entry.ownerId)) || plan.data || {}, visible = leer(entry.ownerId);
    return { id: entry.ownerId, nombre: visible ? unidad(entry.ownerId)?.name || entry.ownerName : 'Oculto', skill: visible ? data.name || '' : '', color: data.sinColor && data.sinColor !== '#555555' ? data.sinColor : '#d9ccb8',
      total: Math.max(1, num(data.coinAmount) || 1), quedan: num(quedan), base: num(data.basePower), porCara: num(data.coinPower), inversa: num(data.coinPower) < 0, tiradas: [], poder: null, va: '' };
  }
  function caja() {
    let node = $('moon-choque'); if (node) return node;
    const host = $('game-container'); if (!host) return null;
    node = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    node.id = 'moon-choque'; node.setAttribute('viewBox', '0 0 400 130'); node.setAttribute('role', 'img'); node.setAttribute('aria-label', 'Choque');
    host.appendChild(node); return node;
  }
  function pintar() {
    const node = caja(), t = estado.tablero; if (!node) return;
    $('game-container').classList.toggle('moon-chocando', Boolean(t));
    if (t) node.innerHTML = tablero(t);
  }
  function cerrar() { if (estado.cierre) global.clearTimeout(estado.cierre); estado.cierre = null; estado.tablero = null; pintar(); }
  function ventaja() {
    const t = estado.tablero, a = unidad(t.a.ownerId), b = unidad(t.b.ownerId);
    let p = .5; try { p = global.clashForecastWinProbability(a, t.a.plan, b, t.b.plan, { remainingA: t.de(t.a).quedan, remainingB: t.de(t.b).quedan }); } catch (_) {}
    t.odds = t.izq === t.de(t.a) ? p : 1 - p;
  }
  function cue(nombre, args = []) {
    if (!doc) return;
    const [a, b] = args, t = estado.tablero, mio = entry => t && [t.izq, t.der].find(row => row.id === entry?.ownerId);
    if (nombre === 'clashStart') {
      if (!a || !b) return;
      if (estado.cierre) { global.clearTimeout(estado.cierre); estado.cierre = null; }
      const uno = combatiente(a, args[2]), dos = combatiente(b, args[3]), aliado = unidad(a.ownerId)?.faction !== 'enemy' || unidad(b.ownerId)?.faction === 'enemy';
      estado.tablero = { a, b, izq: aliado ? uno : dos, der: aliado ? dos : uno, de: entry => entry === a ? uno : dos, vuelta: 0, odds: .5, fin: '' };
      ventaja(); return pintar();
    }
    if (!t) return;
    if (nombre === 'clashContact') { t.vuelta = num(args[2]); for (const row of [t.izq, t.der]) { row.tiradas = []; row.poder = null; row.va = ''; } }
    else if (nombre === 'powerStart') { const row = mio(a); if (!row) return; row.tiradas = []; row.poder = num(args[2]); }
    else if (nombre === 'powerCoin') { const row = mio(a); if (!row) return; row.tiradas.push(b?.side); row.poder = num(args[2]); }
    else if (nombre === 'clashOutcome') {
      const uno = mio(a), dos = mio(b); if (!uno || !dos) return;
      uno.va = args[2] === 'a' ? 'gana' : args[2] === 'b' ? 'pierde' : ''; dos.va = args[2] === 'b' ? 'gana' : args[2] === 'a' ? 'pierde' : '';
      // La moneda que se rompe es la primera de la fila; las demás conservan su cara o cruz.
      for (const [row, quedan] of [[uno, num(args[3])], [dos, num(args[4])]]) { row.tiradas = row.tiradas.slice(Math.max(0, row.quedan - quedan)); row.quedan = quedan; }
      ventaja();
    }
    else if (nombre === 'clashDefeat') { const gana = mio(a); t.fin = gana ? `${gana.nombre} gana el choque` : ''; t.odds = gana === t.izq ? 1 : 0; pintar(); estado.cierre = global.setTimeout(cerrar, 900); return; }
    else if (nombre === 'clashEnd') return cerrar();
    else return;
    pintar();
  }
  // Avisos cortos sobre el personaje.
  const AVISOS = { CoinRerolled: 'Suerte: otra tirada', UnitPanicked: 'Pánico: pierde su turno' };
  function event(row) {
    if (row?.type === 'RoundFinished') cerrar();
    const text = AVISOS[row?.type], casa = text && $(`token-${row.unitId}`)?.querySelector('.combatant');
    if (!casa) return;
    const node = doc.createElement('div'); node.className = 'moon-aviso'; node.textContent = text; casa.appendChild(node);
    global.setTimeout(() => node.remove(), 1500);
  }
  global.addEventListener?.('luminous:combat073-hydrated', () => { cerrar(); for (const id of Object.keys(motor()?.combatants?.() || {})) vitales(id); });
  return Object.freeze({ placa, tablero, vitales, cue, event, estado });
});
