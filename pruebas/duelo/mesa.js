/* La mesa: abre una ventana para el DM y una por jugador, las une con el servidor
   de pruebas y mide cada turno. No contiene reglas de combate. */
(function (global) {
  'use strict';
  const $ = id => document.getElementById(id), datos = global.LuminosDueloDatos;
  const REDES = { directa: 0, normal: 60, mala: 200 }, RUTA = { dm: .5, j1: .5, j2: 1, j3: 1.6 };
  const EQUIPO = ['pierre', 'angelo', 'calipsys'];
  let red = 'normal';
  const servidor = global.LuminosServidorPrueba.create({}, { lag: quien => Math.round(REDES[red] * (RUTA[quien] || 1)) });
  const filas = [], fallos = [];
  let pantallas = [], partida = 0, duelo = 0, modo = { tipo: 'simular', heroe: 'pierre' }, vista = 'todas', sonido = true;
  const puntos = Object.fromEntries(EQUIPO.map(id => [id, { ...datos.HEROES[id].puntos }]));
  const elegidos = () => Object.fromEntries([...document.querySelectorAll('[data-modulo]')].map(caja => [caja.dataset.modulo, caja.checked]));
  let medida = null, turno = 0, avisado = false, ultimo = 0, cuadros = 0, desde = 0, separacion = null;

  global.LuminosMesa = Object.freeze({
    conectar: quien => servidor.client(pantallas.some(p => p.id === quien) ? quien : 'nadie'),
    fallo: (quien, texto) => { if (fallos.length < 20) fallos.push(`${quien}: ${texto}`); },
  });
  const ventana = quien => { try { return document.querySelector(`#ventanas iframe[name=${quien}]`)?.contentWindow || null; } catch (_) { return null; } };
  const pieza = (quien, nombre) => { try { return ventana(quien)?.[nombre] || null; } catch (_) { return null; } };
  const motor = quien => pieza(quien, 'LuminousCombat073');

  // Acomodo: todas a la vez, reducidas, o una sola a tamaño completo. La que no se
  // mira se corre a un lado y no se oculta, porque el motor pausa a un jugador oculto.
  function acomodar() {
    const caja = $('ventanas'), W = caja.clientWidth, H = caja.clientHeight, n = pantallas.length;
    if (!W || !H || !n) return;
    const columnas = vista === 'todas' && W > H * 1.05 ? 2 : 1, renglones = Math.ceil(n / columnas);
    pantallas.forEach((p, i) => {
      const celda = p.celda, marco = celda.firstElementChild, todas = vista === 'todas';
      const w = todas ? W / columnas : W, h = todas ? H / renglones : H, escala = todas ? Math.min(1, w / 720, h / 330) : 1;
      Object.assign(celda.style, { width: `${w}px`, height: `${h}px`, left: `${todas ? (i % columnas) * w : 0}px`, top: `${todas ? Math.floor(i / columnas) * h : 0}px`, transform: todas || p.id === vista ? 'none' : 'translateX(300%)' });
      Object.assign(marco.style, { width: `${Math.round(w / escala)}px`, height: `${Math.round(h / escala)}px`, transform: `scale(${escala})` });
    });
    caja.classList.toggle('todas', vista === 'todas');
  }
  // Suena solo una vista, y respeta si apagó el sonido en Opciones.
  const audio = quien => pieza(quien, 'LuminousCombatAudiovisual073');
  const frente = () => vista === 'todas' ? 'dm' : vista;
  function sonar() { for (const p of pantallas) audio(p.id)?.preferences({ sound: sonido && p.id === frente(), quality: vista === 'todas' ? 'low' : 'full' }); }
  function mirar(quien) {
    const actual = audio(frente())?.preferences({}); if (actual) sonido = actual.sound;
    vista = quien; sonar(); acomodar();
    for (const boton of $('vistas').children) boton.setAttribute('aria-pressed', String(boton.dataset.vista === quien));
  }
  function abrir(p) {
    const celda = document.createElement('div'), marco = document.createElement('iframe'), nombre = document.createElement('button');
    celda.className = 'celda'; marco.name = p.id; marco.title = `Pantalla de ${p.nombre}`; marco.src = 'visor.html'; marco.onload = sonar;
    nombre.className = 'nombre'; nombre.textContent = p.nombre; nombre.setAttribute('aria-label', `Ampliar la pantalla de ${p.nombre}`); nombre.onclick = () => mirar(p.id);
    celda.append(marco, nombre); p.celda = celda; $('ventanas').append(celda);
  }

  function empezar(nuevo = modo) {
    modo = nuevo; duelo += 1; partida += 1; medida = null; separacion = null; turno = 0; avisado = false; red = $('red').value;
    const mia = partida, solo = modo.tipo === 'solo';
    const heroes = modo.tipo === 'simular' ? EQUIPO : solo ? [modo.heroe] : [modo.heroe, ...EQUIPO.filter(id => id !== modo.heroe)];
    $('ventanas').replaceChildren();
    pantallas = [{ id: 'dm', nombre: 'DM' }, ...heroes.map((id, i) => ({ id: `j${i + 1}`, nombre: datos.HEROES[id].name, auto: modo.tipo === 'simular' || i > 0 }))];
    servidor.reset(datos.estado(heroes, { serial: duelo, slots: solo ? 2 : 1, rivales: solo ? 2 : 4, modulos: elegidos(), puntos }));
    const activos = global.LuminosModulos.LISTA.filter(row => elegidos()[row.id]).map(row => row.nombre);
    $('partida').textContent = `Partida con Moon System${activos.length ? ` + ${activos.join(' + ')}` : ', sin módulos de D&D'}.`;
    $('vistas').replaceChildren(...[{ id: 'todas', nombre: 'Todas' }, ...pantallas].map(p => { const b = document.createElement('button'); b.dataset.vista = p.id; b.textContent = p.nombre; b.onclick = () => mirar(p.id); return b; }));
    pantallas.forEach(abrir); vista = 'todas'; mirar(modo.tipo === 'simular' ? 'todas' : 'j1');
    $('inicio').hidden = $('panel').hidden = $('aviso').hidden = true;
    for (const p of pantallas.filter(row => row.auto)) preparar(p, () => mia === partida);
  }
  async function preparar(p, vigente) {
    while (vigente() && !(motor(p.id)?.uiState && pieza(p.id, 'LuminousCombatSpellBootstrap073')?.state?.ready)) await new Promise(done => setTimeout(done, 200));
    if (vigente()) global.LuminosPiloto.crear(ventana(p.id), { vigente }).jugar();
  }

  // Cada pantalla avisa cuando empieza a dibujar un movimiento. La diferencia entre
  // la primera y la última que lo dibujan es el retraso que se vería entre ellas.
  function escuchar(p) {
    const w = ventana(p.id), hud = pieza(p.id, 'LuminousCombatHudMotion073');
    if (!hud || p.oye === hud) return;
    const nuevo = { ...hud, cue(nombre, args, opciones) { marcar(p.id, nombre, args); return hud.cue(nombre, args, opciones); } };
    p.oye = nuevo; w.LuminousCombatHudMotion073 = nuevo;
  }
  function marcar(quien, nombre, args) {
    if (!medida) iniciarMedida();
    const veces = medida.veces[quien] ||= {}, base = `${nombre}:${args?.[0]?.ownerId || ''}`, vez = veces[base] = (veces[base] || 0) + 1;
    const clave = `${base}:${vez}`, fila = medida.marcas.get(clave) || {}; fila[quien] = performance.now(); medida.marcas.set(clave, fila);
    if (Object.keys(fila).length === pantallas.length) { const v = Object.values(fila); separacion = Math.max(...v) - Math.min(...v); medida.saltos.push(separacion); }
  }
  function iniciarMedida() { medida = { duelo, turno: turno || 1, tiempo: 0, cuadros: 0, pausa: 0, quieto: 0, inicio: performance.now(), veces: {}, marcas: new Map(), saltos: [] }; }

  const retrato = combate => JSON.stringify(Object.values(combate.combatants()).map(u => [u.id, u.hp, u.sp, Object.entries(u.statusEffects || {}).map(([k, v]) => [k, v.potency, v.count]).sort()]).sort());
  function pintar() {
    if (!filas.length) return;
    $('tabla').replaceChildren(...filas.slice(-40).map(fila => {
      const tr = document.createElement('tr');
      for (const texto of [`${fila.duelo} · ${fila.turno}`, fila.fps, `${fila.tipica} ms`, `${fila.mayor} ms`, fila.igual ? 'Iguales' : 'Distintas']) { const td = document.createElement('td'); td.textContent = texto; tr.append(td); }
      return tr;
    }));
  }
  function cuadro(ahora) {
    if (ultimo && medida && !document.hidden) { const salto = ahora - ultimo; medida.tiempo += salto; medida.cuadros += 1; medida.pausa = Math.max(medida.pausa, salto); }
    if (document.hidden) desde = 0;
    cuadros += 1;
    if (!desde) { desde = ahora; cuadros = 0; } else if (ahora - desde > 1000) {
      const fps = Math.round(cuadros * 1000 / (ahora - desde));
      $('pulso').textContent = `${turno ? `Turno ${turno} · ` : ''}${fps} FPS${separacion === null ? '' : ` · ${Math.round(separacion)} ms`}`; desde = ahora; cuadros = 0;
    }
    ultimo = document.hidden ? 0 : ahora;
    requestAnimationFrame(cuadro);
  }
  function revisar() {
    if (!pantallas.length) return;
    pantallas.forEach(escuchar);
    const motores = pantallas.map(p => motor(p.id));
    if (motores.some(m => !m?.uiState)) return;
    const estados = motores.map(m => m.uiState()), unidades = Object.values(motores[0].combatants());
    if (!unidades.length) return;
    turno = estados[0].round;
    pantallas.forEach((p, i) => p.celda.classList.toggle('listo', p.id !== 'dm' && Boolean(estados[i].ready) && !estados[i].running));
    const corre = estados.some(e => e.running), parejos = estados.every(e => e.round === turno);
    if (corre && !medida) iniciarMedida();
    else if (!corre && medida && parejos && turno > medida.turno && ++medida.quieto >= 3) {
      const orden = medida.saltos.sort((a, b) => a - b), retratos = motores.map(retrato);
      filas.push({ duelo: medida.duelo, turno: medida.turno, fps: medida.tiempo ? Math.round(medida.cuadros * 1000 / medida.tiempo) : 0, pausa: Math.round(medida.pausa), segundos: Math.round((performance.now() - medida.inicio) / 1000),
        movimientos: orden.length, sueltos: medida.marcas.size - orden.length, tipica: Math.round(orden[Math.floor(orden.length / 2)] || 0), mayor: Math.round(orden.at(-1) || 0), red, vistas: pantallas.length, igual: retratos.every(r => r === retratos[0]) });
      medida = null; pintar();
    }
    const vivos = lado => unidades.some(u => u.faction === lado && Number(u.hp) > 0);
    if (!corre && !avisado && (!vivos('ally') || !vivos('enemy'))) {
      avisado = true; $('aviso').querySelector('span').textContent = vivos('ally') ? 'Ganó el equipo.' : 'Perdió el equipo.'; $('aviso').hidden = false;
    }
  }

  // Reparto de las cinco estadísticas: mismo total y tope por rango que en la propuesta.
  function fichas() {
    const moon = global.LuminosMoonSystem, NOMBRES = { vigor: 'Vigor', reflejos: 'Reflejos', temple: 'Temple', ingenio: 'Ingenio', presencia: 'Presencia' };
    $('reparto').replaceChildren(...EQUIPO.map(id => {
      const h = datos.HEROES[id], mios = puntos[id], libres = moon.puntosPorNivel(h.level) - Object.values(mios).reduce((a, b) => a + b, 0);
      const caja = document.createElement('div'), titulo = document.createElement('h3'), resto = document.createElement('small');
      titulo.textContent = h.name; resto.textContent = libres ? `Te quedan ${libres}` : `Vida ${moon.ficha({ nivel: h.level, vida: h.vida, puntos: mios }).hp}`; titulo.append(resto); caja.append(titulo);
      for (const key of moon.ESTADISTICAS) {
        const fila = document.createElement('div'), nombre = document.createElement('span'), menos = document.createElement('button'), valor = document.createElement('output'), mas = document.createElement('button');
        fila.className = 'punto'; nombre.textContent = NOMBRES[key]; menos.textContent = '−'; mas.textContent = '+'; valor.textContent = mios[key];
        menos.setAttribute('aria-label', `Quitar ${NOMBRES[key]} a ${h.name}`); mas.setAttribute('aria-label', `Dar ${NOMBRES[key]} a ${h.name}`);
        menos.disabled = mios[key] <= 0; mas.disabled = libres <= 0 || mios[key] >= moon.tope(h.level);
        menos.onclick = () => { mios[key] -= 1; fichas(); }; mas.onclick = () => { mios[key] += 1; fichas(); };
        fila.append(nombre, menos, valor, mas); caja.append(fila);
      }
      return caja;
    }));
  }
  fichas();
  $('simular').onclick = () => empezar({ tipo: 'simular' });
  document.querySelectorAll('.heroe').forEach(boton => { boton.onclick = () => empezar({ tipo: $('solo').checked ? 'solo' : 'jugar', heroe: boton.dataset.heroe }); });
  $('abrir').onclick = () => { pintar(); $('panel').hidden = false; $('cerrar').focus(); };
  $('cerrar').onclick = () => { $('panel').hidden = true; };
  $('otro').onclick = () => empezar(); $('aviso').querySelector('button').onclick = () => empezar();
  $('cambiar').onclick = () => { $('panel').hidden = true; $('inicio').hidden = false; };
  $('copiar').onclick = async () => {
    const texto = ['Combate de prueba', $('partida').textContent, `Pantalla ${innerWidth}x${innerHeight}`, ...filas.map(f => `Duelo ${f.duelo}, turno ${f.turno}, ${f.vistas} pantallas, red ${f.red}: ${f.fps} FPS, pausa mayor ${f.pausa} ms, diferencia ${f.tipica} ms (mayor ${f.mayor}) en ${f.movimientos} movimientos, ${f.sueltos} sin pareja, ${f.segundos} s, ${f.igual ? 'iguales' : 'distintas'}`), ...fallos].join('\n');
    try { await navigator.clipboard.writeText(texto); $('copiado').textContent = 'Copiado. Pégalo en el chat.'; } catch (_) { $('copiado').textContent = 'No se pudo copiar. Manda una captura de la tabla.'; }
  };
  addEventListener('resize', acomodar);
  setInterval(revisar, 300); requestAnimationFrame(cuadro);
})(window);
