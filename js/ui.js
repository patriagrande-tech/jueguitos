// Utilidades compartidas por todos los juegos.

// h('button', { class: 'boton', onclick: fn }, 'Jugar')
// El texto entra siempre como texto, nunca como HTML.
export function h(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...hijos.flat().filter((x) => x !== null && x !== undefined && x !== false && x !== ''));
  return el;
}

// Guardado en el navegador. Si está bloqueado, el juego anda igual sin recordar.
export function leer(clave, porDefecto) {
  try { return JSON.parse(localStorage.getItem(`jueguitos.${clave}`)) ?? porDefecto; }
  catch { return porDefecto; }
}
export function guardar(clave, valor) {
  try { localStorage.setItem(`jueguitos.${clave}`, JSON.stringify(valor)); } catch { /* sin guardado */ }
}
