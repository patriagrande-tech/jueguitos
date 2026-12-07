import { h, leer, guardar } from '../../js/ui.js';
import { CATEGORIAS } from './categorias.js';
import {
  NIVELES, PUNTOS_ROBO, crearPartida, sacarPregunta, responder, siguiente,
  ganadores, indiceActual, indiceLadron, rondaActual,
} from './motor.js';

const MAX_JUGADORES = 6;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const puntos = (n) => plural(n, 'punto', 'puntos');

let banco = null;
async function cargarBanco() {
  const listas = await Promise.all(CATEGORIAS.map(async ({ id }) => {
    const r = await fetch(new URL(`preguntas/${id}.json`, import.meta.url));
    if (!r.ok) throw new Error(`No se pudo cargar ${id}`);
    return (await r.json()).map((q) => ({ ...q, categoria: id }));
  }));
  return listas.flat();
}

export function montar(raiz) {
  let partida = leer('trivia.partida', null);
  let reloj = null;
  const pararReloj = () => { clearInterval(reloj); reloj = null; };

  function mostrar(...elementos) {
    pararReloj();
    raiz.replaceChildren(...elementos.filter(Boolean));
    window.scrollTo(0, 0);
    // Lleva el foco al título nuevo para lectores de pantalla.
    const titulo = raiz.querySelector('[data-foco]');
    titulo?.setAttribute('tabindex', '-1');
    titulo?.focus({ preventScroll: true });
  }

  function avanzar(accion) {
    accion();
    guardar('trivia.partida', partida);
    dibujar();
  }

  // ---------- Armado de la partida ----------
  function configurar() {
    const previa = leer('trivia.config', { jugadores: ['', ''], rondas: 5, segundos: 30, categorias: CATEGORIAS.map((c) => c.id) });
    const nombres = [...previa.jugadores];
    const lista = h('div', { class: 'nombres' });
    const aviso = h('p', { class: 'aviso', role: 'alert' });
    const sumar = h('button', { type: 'button', class: 'enlace', onclick: () => {
      nombres.push('');
      dibujarNombres();
      lista.lastElementChild.querySelector('input').focus();
    } }, 'Sumar a alguien');

    function dibujarNombres() {
      lista.replaceChildren(...nombres.map((nombre, i) => h('div', { class: 'nombre' },
        h('input', {
          value: nombre, maxlength: 16, placeholder: `Jugador ${i + 1}`, 'aria-label': `Nombre del jugador ${i + 1}`,
          autocomplete: 'off', oninput: (e) => { nombres[i] = e.target.value; },
        }),
        nombres.length > 1 && h('button', {
          type: 'button', class: 'quitar', 'aria-label': `Quitar al jugador ${i + 1}`,
          onclick: () => { nombres.splice(i, 1); dibujarNombres(); },
        }, '×'))));
      sumar.hidden = nombres.length >= MAX_JUGADORES;
    }
    dibujarNombres();

    const ficha = (tipo, name, value, texto, checked) =>
      h('label', { class: 'ficha' }, h('input', { type: tipo, name, value, checked }), h('span', {}, texto));

    const formulario = h('form', { onsubmit: async (e) => {
      e.preventDefault();
      const datos = new FormData(formulario);
      const config = {
        jugadores: nombres.map((n) => n.trim()),
        rondas: Number(datos.get('rondas')),
        segundos: Number(datos.get('segundos')),
        categorias: datos.getAll('categorias'),
      };
      if (!config.categorias.length) { aviso.textContent = 'Elegí al menos un tema.'; return; }
      aviso.textContent = '';
      try { banco ??= await cargarBanco(); } catch {
        aviso.textContent = 'No se pudieron cargar las preguntas. Revisá la conexión y probá de nuevo.';
        return;
      }
      if (!raiz.isConnected) return;
      guardar('trivia.config', config);
      avanzar(() => {
        partida = crearPartida({ ...config, jugadores: config.jugadores.map((n, i) => n || `Jugador ${i + 1}`) });
      });
    } },
      h('fieldset', {}, h('legend', {}, '¿Quiénes juegan?'), lista, sumar),
      h('fieldset', {}, h('legend', {}, 'Preguntas para cada uno'), h('div', { class: 'fichas' },
        [5, 10, 15].map((n) => ficha('radio', 'rondas', n, String(n), n === previa.rondas)))),
      h('fieldset', {}, h('legend', {}, 'Tiempo para responder'), h('div', { class: 'fichas' },
        [[15, '15 segundos'], [30, '30 segundos'], [0, 'Sin límite']].map(([n, t]) => ficha('radio', 'segundos', n, t, n === previa.segundos)))),
      h('fieldset', {}, h('legend', {}, 'Temas'), h('div', { class: 'fichas' },
        CATEGORIAS.map((c) => ficha('checkbox', 'categorias', c.id, c.nombre, previa.categorias.includes(c.id))))),
      aviso,
      h('button', { class: 'boton' }, 'Empezar'));

    mostrar(
      h('a', { class: 'enlace', href: '#/' }, 'Volver a los juegos'),
      h('h1', { 'data-foco': true }, 'Preguntas y respuestas'),
      formulario);
  }

  function retomar() {
    mostrar(
      h('a', { class: 'enlace', href: '#/' }, 'Volver a los juegos'),
      h('h1', { 'data-foco': true }, 'Quedó una partida sin terminar'),
      tanteador(-1),
      h('p', {}, `Pregunta ${rondaActual(partida)} de ${partida.rondas}.`),
      h('div', { class: 'acciones' },
        h('button', { class: 'boton', onclick: async (e) => {
          const boton = e.currentTarget;
          boton.disabled = true;
          try { banco ??= await cargarBanco(); } catch {
            boton.disabled = false;
            boton.textContent = 'No cargaron las preguntas. Reintentar';
            return;
          }
          if (raiz.isConnected) dibujar();
        } }, 'Seguir jugando'),
        h('button', { class: 'boton secundario', onclick: terminar }, 'Empezar otra')));
  }

  function terminar() {
    partida = null;
    guardar('trivia.partida', null);
    configurar();
  }

  // ---------- Partida ----------
  const tanteador = (activo) => h('ul', { class: 'tanteador', 'aria-label': 'Puntaje' }, partida.jugadores.map((j, i) =>
    h('li', { class: i === activo ? 'activo' : null }, h('span', { class: 'quien' }, j.nombre), h('b', {}, String(j.puntos)))));

  const encabezado = () => h('div', { class: 'barra' },
    h('span', { class: 'suave' }, `Pregunta ${rondaActual(partida)} de ${partida.rondas}`),
    h('a', { class: 'enlace', href: '#/' }, 'Salir'));

  function sortear(nivel) {
    const vistas = leer('trivia.vistas', []);
    sacarPregunta(partida, nivel, banco, vistas);
    // Se recuerda el 70% más reciente: las más viejas vuelven a circular.
    const salio = partida.actual.pregunta;
    guardar('trivia.vistas', [...vistas.filter((v) => v !== salio), salio].slice(-Math.floor(banco.length * 0.7)));
  }

  function elegir() {
    const yo = indiceActual(partida);
    mostrar(encabezado(), tanteador(yo),
      h('h1', { 'data-foco': true, style: 'overflow-wrap:anywhere' }, `Le toca a ${partida.jugadores[yo].nombre}`),
      h('p', {}, '¿Cuánto arriesgás?'),
      h('div', { class: 'niveles' }, NIVELES.map((n) =>
        h('button', { class: 'nivel', onclick: () => avanzar(() => sortear(n.nivel)) },
          n.nombre, h('small', {}, puntos(n.puntos))))));
  }

  function pregunta() {
    const { actual, fase } = partida;
    const categoria = CATEGORIAS.find((c) => c.id === actual.categoria);
    const nivel = NIVELES.find((n) => n.nivel === actual.nivel);
    const resuelta = fase === 'resultado';
    const activo = fase === 'robo' ? indiceLadron(partida) : resuelta ? (actual.acerto ?? -1) : indiceActual(partida);

    const opciones = actual.opciones.map((texto, i) => {
      const bien = resuelta && i === actual.correcta;
      const mal = i === actual.descartada;
      return h('button', {
        class: `opcion${bien ? ' bien' : ''}${mal ? ' mal' : ''}`, disabled: resuelta || mal,
        onclick: () => avanzar(() => responder(partida, i)),
      }, texto, bien && h('span', {}, 'Correcta'), mal && h('span', {}, 'No era'));
    });

    let mensaje = null;
    if (fase === 'robo') mensaje = `${partida.jugadores[activo].nombre}, podés robar ${puntos(PUNTOS_ROBO)}`;
    else if (resuelta && actual.acerto === null) mensaje = partida.jugadores.length > 1 ? 'Nadie sumó' : 'Esta vez no';
    else if (resuelta) {
      const quien = partida.jugadores[activo].nombre;
      mensaje = activo === indiceActual(partida) ? `${quien} suma ${puntos(nivel.puntos)}` : `${quien} robó ${puntos(PUNTOS_ROBO)}`;
    }

    const conReloj = fase === 'pregunta' && partida.segundos > 0;
    const relleno = h('div');
    const barra = conReloj && h('div', { class: 'reloj', 'aria-hidden': 'true' }, relleno);
    const ultima = partida.turno + 1 >= partida.rondas * partida.jugadores.length;

    mostrar(encabezado(), tanteador(activo),
      mensaje && h('h2', { 'data-foco': true }, mensaje),
      h('article', { class: 'carta' },
        h('div', { class: 'tema', style: `background:${categoria.color}` }, h('span', {}, categoria.nombre), h('span', {}, nivel.nombre)),
        barra,
        h('div', { class: 'cuerpo' },
          h('h2', { 'data-foco': !mensaje }, actual.pregunta),
          h('div', { class: 'opciones' }, opciones),
          resuelta && actual.dato && h('p', {}, actual.dato))),
      fase === 'robo' && h('button', { class: 'boton secundario', onclick: () => avanzar(() => responder(partida, null)) }, 'Paso'),
      resuelta && h('button', { class: 'boton', onclick: () => avanzar(() => siguiente(partida)) }, ultima ? 'Ver el resultado' : 'Siguiente'));

    if (conReloj) {
      const total = partida.segundos * 1000;
      const fin = Date.now() + total;
      reloj = setInterval(() => {
        const queda = fin - Date.now();
        relleno.style.transform = `scaleX(${Math.max(0, queda / total)})`;
        barra.classList.toggle('apura', queda < 5000);
        if (queda <= 0) avanzar(() => responder(partida, null));
      }, 100);
    }
  }

  function final() {
    const primeros = ganadores(partida);
    const solo = partida.jugadores.length === 1;
    const titulo = solo ? `Hiciste ${puntos(partida.jugadores[0].puntos)}`
      : primeros.length > 1 ? `Empate entre ${new Intl.ListFormat('es').format(primeros.map((j) => j.nombre))}`
        : `Ganó ${primeros[0].nombre}`;
    const orden = [...partida.jugadores].sort((a, b) => b.puntos - a.puntos);
    const { jugadores, rondas, categorias, segundos } = partida;
    guardar('trivia.partida', null);
    mostrar(
      h('h1', { 'data-foco': true, style: 'overflow-wrap:anywhere' }, titulo),
      h('ol', { class: 'podio' }, orden.map((j) => h('li', {},
        h('strong', {}, j.nombre),
        h('small', {}, `${plural(j.aciertos, 'acierto', 'aciertos')} de ${rondas}${solo ? '' : `, ${plural(j.robos, 'robo', 'robos')}`}`),
        h('b', {}, String(j.puntos))))),
      h('div', { class: 'acciones' },
        h('button', { class: 'boton', onclick: () => avanzar(() => {
          // En la revancha empieza la persona siguiente.
          const nombres = jugadores.map((j) => j.nombre);
          partida = crearPartida({ jugadores: [...nombres.slice(1), nombres[0]], rondas, categorias, segundos });
        }) }, solo ? 'Jugar de nuevo' : 'Revancha'),
        h('button', { class: 'boton secundario', onclick: terminar }, 'Cambiar jugadores o temas'),
        h('a', { class: 'enlace', href: '#/' }, 'Volver a los juegos')));
  }

  function dibujar() {
    if (partida.fase === 'elegir') elegir();
    else if (partida.fase === 'fin') final();
    else pregunta();
  }

  if (partida && partida.fase !== 'fin') retomar();
  else configurar();
  return pararReloj;
}
