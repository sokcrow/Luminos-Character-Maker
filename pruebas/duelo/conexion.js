/* Entrega a cada ventana su conexión con el servidor de pruebas.
   El nombre del iframe dice quién mira: "dm" o "jugador". */
(function (global) {
  'use strict';
  let host = null, quien = global.name;
  try { quien = global.frameElement?.name || quien; } catch (_) {}
  try { host = global.parent !== global && global.parent.LuminosMesa || null; } catch (_) {}
  if (!host) { global.addEventListener('load', () => { document.body.textContent = 'Abre el duelo desde su página principal.'; }); return; }
  // El motor guarda la intención de READY aquí. Si el navegador lo bloquea, basta la memoria.
  try { global.localStorage.setItem('duelo', '1'); global.localStorage.removeItem('duelo'); } catch (_) {
    const filas = new Map();
    Object.defineProperty(global, 'localStorage', { configurable: true, value: { getItem: k => filas.has(k) ? filas.get(k) : null, setItem: (k, v) => { filas.set(k, String(v)); }, removeItem: k => { filas.delete(k); }, clear: () => filas.clear(), key: i => [...filas.keys()][i] ?? null, get length() { return filas.size; } } });
  }
  global.firebase = host.conectar(quien);
  global.addEventListener('error', event => host.fallo?.(quien, event.message));
})(window);
