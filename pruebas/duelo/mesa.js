/* La mesa: abre una ventana para el DM y otra para el jugador, las une con el
   servidor de pruebas y mide cada turno. No contiene reglas de combate. */
(function (global) {
  'use strict';
  const $ = id => document.getElementById(id), datos = global.LuminosDueloDatos;
  const servidor = global.LuminosServidorPrueba.create({});
  const filas = [], fallos = [];
  let heroe = 'pierre', duelo = 0, medida = null, turno = 0, avisado = false, vista = 'jugador', sonido = true, ultimo = 0, cuadros = 0, desde = 0;

  global.LuminosMesa = Object.freeze({
    conectar: quien => servidor.client(quien === 'dm' ? 'dm' : 'jugador'),
    fallo: (quien, texto) => { if (fallos.length < 20) fallos.push(`${quien}: ${texto}`); },
  });
  const ventana = quien => { try { return document.querySelector(`#ventanas iframe[name=${quien}]`)?.contentWindow || null; } catch (_) { return null; } };
  const motor = quien => { try { return ventana(quien)?.LuminousCombat073 || null; } catch (_) { return null; } };

  // Suena solo la vista del frente, y respeta si apagó el sonido en Opciones.
  const audio = quien => { try { return ventana(quien)?.LuminousCombatAudiovisual073 || null; } catch (_) { return null; } };
  const frente = () => vista === 'dm' ? 'dm' : 'jugador';
  function sonar() { for (const nombre of ['dm', 'jugador']) audio(nombre)?.preferences({ sound: sonido && nombre === frente() }); }
  function mirar(quien) {
    const actual = audio(frente())?.preferences({}); if (actual) sonido = actual.sound;
    const dos = quien === 'dos';
    $('ventanas').classList.toggle('dos', dos);
    for (const marco of document.querySelectorAll('#ventanas iframe')) marco.classList.toggle('al-frente', !dos && marco.name === quien);
    for (const [id, nombre] of [['ver-jugador', 'jugador'], ['ver-dm', 'dm'], ['ambos', 'dos']]) $(id).setAttribute('aria-pressed', String(nombre === quien));
    vista = quien; sonar();
    try { ventana(dos ? 'jugador' : quien)?.dispatchEvent(new Event('resize')); } catch (_) {}
  }
  function abrir(quien) {
    const marco = document.createElement('iframe');
    marco.name = quien; marco.title = quien === 'dm' ? 'Vista del DM' : 'Vista del jugador'; marco.src = 'visor.html'; marco.onload = sonar;
    $('ventanas').append(marco);
  }
  function empezar(quien = heroe) {
    heroe = quien; duelo += 1; medida = null; turno = 0; avisado = false;
    $('ventanas').replaceChildren(); servidor.reset(datos.estado(heroe, { serial: duelo }));
    abrir('jugador'); abrir('dm'); mirar('jugador');
    $('inicio').hidden = $('panel').hidden = $('aviso').hidden = true;
  }

  const retrato = combate => JSON.stringify(Object.values(combate.combatants()).map(u => [u.id, u.hp, u.sp, Object.entries(u.statusEffects || {}).map(([k, v]) => [k, v.potency, v.count]).sort()]).sort());
  function pintar() {
    if (!filas.length) return;
    $('tabla').replaceChildren(...filas.slice(-40).map(fila => {
      const tr = document.createElement('tr');
      for (const texto of [fila.duelo, fila.turno, fila.fps, `${fila.pausa} ms`, fila.igual ? 'Iguales' : 'Distintos']) { const td = document.createElement('td'); td.textContent = texto; tr.append(td); }
      return tr;
    }));
  }
  function cuadro(ahora) {
    if (ultimo && medida && !document.hidden) { const salto = ahora - ultimo; medida.tiempo += salto; medida.cuadros += 1; medida.pausa = Math.max(medida.pausa, salto); }
    if (document.hidden) desde = 0;
    cuadros += 1;
    if (!desde) { desde = ahora; cuadros = 0; } else if (ahora - desde > 1000) { const fps = Math.round(cuadros * 1000 / (ahora - desde)); $('pulso').textContent = `${turno ? `Turno ${turno} · ` : ''}${fps} FPS`; desde = ahora; cuadros = 0; }
    ultimo = document.hidden ? 0 : ahora;
    requestAnimationFrame(cuadro);
  }
  function revisar() {
    const pj = motor('jugador'), dm = motor('dm');
    if (!pj?.uiState || !dm?.uiState) return;
    const a = pj.uiState(), b = dm.uiState(), unidades = Object.values(pj.combatants());
    if (!unidades.length) return;
    turno = a.round;
    const corre = a.running || b.running;
    if (corre && !medida) medida = { duelo, turno: a.round, tiempo: 0, cuadros: 0, pausa: 0, quieto: 0 };
    else if (!corre && medida && a.round === b.round && a.round > medida.turno && ++medida.quieto >= 3) {
      filas.push({ duelo: medida.duelo, turno: medida.turno, fps: medida.tiempo ? Math.round(medida.cuadros * 1000 / medida.tiempo) : 0, pausa: Math.round(medida.pausa), igual: retrato(pj) === retrato(dm) });
      medida = null; pintar();
    }
    const vivos = lado => unidades.some(u => u.faction === lado && Number(u.hp) > 0);
    if (!corre && !avisado && (!vivos('ally') || !vivos('enemy'))) {
      avisado = true; $('aviso').querySelector('span').textContent = vivos('ally') ? 'Ganaste el duelo.' : 'Perdiste el duelo.'; $('aviso').hidden = false;
    }
  }

  document.querySelectorAll('.heroe').forEach(boton => { boton.onclick = () => empezar(boton.dataset.heroe); });
  $('ver-jugador').onclick = () => mirar('jugador'); $('ver-dm').onclick = () => mirar('dm'); $('ambos').onclick = () => mirar('dos');
  $('abrir').onclick = () => { pintar(); $('panel').hidden = false; $('cerrar').focus(); };
  $('cerrar').onclick = () => { $('panel').hidden = true; };
  $('otro').onclick = () => empezar(); $('aviso').querySelector('button').onclick = () => empezar();
  $('cambiar').onclick = () => { $('panel').hidden = true; $('inicio').hidden = false; };
  $('copiar').onclick = async () => {
    const texto = ['Duelo de prueba', `Pantalla ${innerWidth}x${innerHeight}`, ...filas.map(f => `Duelo ${f.duelo}, turno ${f.turno}: ${f.fps} FPS, pausa mayor ${f.pausa} ms, ${f.igual ? 'iguales' : 'distintos'}`), ...fallos].join('\n');
    try { await navigator.clipboard.writeText(texto); $('copiado').textContent = 'Copiado. Pégalo en el chat.'; } catch (_) { $('copiado').textContent = 'No se pudo copiar. Manda una captura de la tabla.'; }
  };
  setInterval(revisar, 300); requestAnimationFrame(cuadro);
})(window);
