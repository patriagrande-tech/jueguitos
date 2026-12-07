import { JUEGOS } from '../juegos/catalogo.js';
import { h } from './ui.js';

const app = document.getElementById('app');
let limpiar = null;
let visita = 0;

function inicio() {
  document.title = 'Jueguitos';
  app.replaceChildren(
    h('h1', {}, 'Jueguitos'),
    h('p', { class: 'suave' }, 'Para compartir un solo celular.'),
    h('nav', { class: 'mesa', 'aria-label': 'Juegos' }, JUEGOS.map((j) =>
      h('a', { class: 'juego', href: `#/${j.id}` },
        h('img', { src: j.imagen, alt: '' }),
        h('div', {}, h('h2', {}, j.nombre), h('p', {}, j.descripcion))))),
  );
}

async function navegar() {
  const esta = ++visita;
  limpiar?.();
  limpiar = null;
  const juego = JUEGOS.find((j) => location.hash === `#/${j.id}`);
  if (!juego) return inicio();

  document.title = `${juego.nombre} · Jueguitos`;
  app.replaceChildren(h('p', { class: 'suave' }, 'Cargando…'));
  try {
    const modulo = await juego.cargar();
    if (esta !== visita) return;
    const contenedor = h('div', { class: `pantalla ${juego.id}` });
    app.replaceChildren(contenedor);
    limpiar = modulo.montar(contenedor);
  } catch (error) {
    console.error(error);
    if (esta !== visita) return;
    app.replaceChildren(
      h('h1', {}, 'No se pudo abrir el juego'),
      h('p', {}, 'Revisá la conexión y probá de nuevo.'),
      h('button', { class: 'boton', onclick: () => location.reload() }, 'Reintentar'),
      h('a', { class: 'enlace', href: '#/' }, 'Volver a los juegos'));
  }
}

addEventListener('hashchange', navegar);
navegar();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
