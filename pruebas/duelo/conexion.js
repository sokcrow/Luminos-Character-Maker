/* Entrega a cada ventana su conexión con el servidor de pruebas.
   El nombre del iframe dice quién mira: "dm" o "jugador". */
(function (global) {
  'use strict';
  let host = null, quien = global.name;
  try { quien = global.frameElement?.name || quien; } catch (_) {}
  try { host = global.parent !== global && global.parent.LuminosMesa || null; } catch (_) {}
  if (!host) { global.addEventListener('load', () => { document.body.textContent = 'Abre el duelo desde su página principal.'; }); return; }
  // Cada ventana hace de un celular distinto, así que lleva su propia memoria.
  const filas = new Map();
  try {
    Object.defineProperty(global, 'localStorage', { configurable: true, value: { getItem: k => filas.has(String(k)) ? filas.get(String(k)) : null, setItem: (k, v) => { filas.set(String(k), String(v)); }, removeItem: k => { filas.delete(String(k)); }, clear: () => filas.clear(), key: i => [...filas.keys()][i] ?? null, get length() { return filas.size; } } });
  } catch (_) {}
  global.firebase = host.conectar(quien);
  global.addEventListener('error', event => host.fallo?.(quien, event.message));
})(window);
