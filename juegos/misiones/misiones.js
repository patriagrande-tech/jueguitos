import { h, leer, guardar, mostrarEn } from '../../js/ui.js';
import { crearPartida, cumplir, acusar, cambiar } from './motor.js';

const puntos = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
let mazo = null;

export function montar(raiz) {
  let partida = leer('misiones.partida', null);
  let secreta = false; // hay misiones a la vista
  const nombre = (i) => partida.jugadores[i].nombre;
  const leerMision = (texto, quien) => texto.replaceAll('{otro}', nombre(1 - quien));

  function mostrar(...elementos) {
    secreta = false;
    mostrarEn(raiz, ...elementos);
  }
  const boton = (texto, onclick, clase = 'boton') => h('button', { type: 'button', class: clase, onclick }, texto);
  const secundario = (texto, onclick) => boton(texto, onclick, 'boton secundario');
  const titulo = (texto) => h('h1', { 'data-foco': true }, texto);
  const volver = () => h('a', { class: 'enlace', href: '#/' }, 'Volver a los juegos');

  async function conMazo(seguir) {
    try {
      if (!mazo) {
        const r = await fetch(new URL('misiones.json', import.meta.url));
        if (!r.ok) throw new Error(r.status);
        mazo = await r.json();
      }
    } catch {
      if (raiz.isConnected) mostrar(titulo('No se cargaron las misiones'), h('p', {}, 'Revisá la conexión y probá de nuevo.'), boton('Reintentar', () => conMazo(seguir)), volver());
      return;
    }
    if (raiz.isConnected) seguir();
  }

  function aplicar(accion) {
    accion();
    guardar('misiones.partida', partida);
  }

  const reglas = () => h('details', {}, h('summary', {}, 'Cómo se juega'), h('ul', {},
    h('li', {}, 'Cada persona tiene tres misiones secretas, de 1, 2 y 3 puntos. Sigan con su día e intenten cumplirlas con disimulo.'),
    h('li', {}, 'No vale pedir directamente lo que dice la misión ni contar que es por el juego.'),
    h('li', {}, 'Cuando cumplas una, avisá y mostrala. Si la otra persona la da por válida, sumás y recibís una nueva.'),
    h('li', {}, 'Si sospechás, acusá diciendo cuál es la misión. Si acertás, sumás 1 y la misión se pierde. Si errás, restás 1.'),
    h('li', {}, 'Cada persona puede cambiar tres misiones por partida.')));

  function configurar() {
    const previa = leer('misiones.config', { jugadores: ['', ''], meta: 10, lugar: 'casa' });
    const campo = (i) => h('input', { name: 'nombre', value: previa.jugadores[i], maxlength: 16, placeholder: `Jugador ${i + 1}`, 'aria-label': `Nombre del jugador ${i + 1}`, autocomplete: 'off' });
    const fichas = (name, opciones, elegida) => h('div', { class: 'fichas' }, opciones.map(([value, texto]) =>
      h('label', { class: 'ficha' }, h('input', { type: 'radio', name, value, checked: value === elegida }), h('span', {}, texto))));
    mostrar(volver(), titulo('Misiones secretas'),
      h('p', {}, 'Un juego para todo el día, mientras hacen otra cosa.'),
      h('form', { onsubmit: (e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        const config = { jugadores: datos.getAll('nombre').map((n) => n.trim()), meta: Number(datos.get('meta')), lugar: datos.get('lugar') };
        guardar('misiones.config', config);
        conMazo(() => {
          aplicar(() => { partida = crearPartida({ ...config, jugadores: config.jugadores.map((n, i) => n || `Jugador ${i + 1}`) }, mazo); });
          tablero();
        });
      } },
        h('fieldset', {}, h('legend', {}, '¿Quiénes juegan?'), campo(0), campo(1)),
        h('fieldset', {}, h('legend', {}, '¿Dónde van a estar?'), fichas('lugar', [['casa', 'En casa'], ['salida', 'De salida']], previa.lugar)),
        h('fieldset', {}, h('legend', {}, 'Gana quien llegue a'), fichas('meta', [[5, '5 puntos'], [10, '10 puntos'], [15, '15 puntos']], previa.meta)),
        h('button', { class: 'boton' }, 'Repartir misiones')),
      reglas());
  }

  const tanteador = () => h('ul', { class: 'tanteador', 'aria-label': 'Puntaje' }, partida.jugadores.map((j) =>
    h('li', {}, h('span', { class: 'quien' }, j.nombre), h('b', {}, String(j.puntos)))));

  function historial() {
    if (!partida.historial.length) return null;
    const frase = ({ tipo, quien }) => ({
      cumplida: `${nombre(quien)} cumplió`,
      rechazada: `A ${nombre(quien)} no le valió`,
      descubierta: `${nombre(quien)} descubrió a ${nombre(1 - quien)}`,
      fallida: `${nombre(quien)} acusó mal`,
    })[tipo];
    return h('section', { class: 'historial' }, h('h2', {}, 'Hasta ahora'), h('ul', {}, [...partida.historial].reverse().map((e) =>
      h('li', {}, h('strong', {}, frase(e)),
        e.texto && h('span', {}, leerMision(e.texto, e.tipo === 'descubierta' ? 1 - e.quien : e.quien))))));
  }

  function tablero(mensaje) {
    if (partida.fase === 'fin') return final();
    mostrar(volver(), titulo(mensaje || 'Misiones en curso'), tanteador(),
      h('p', { class: 'suave' }, `Gana quien llegue a ${partida.meta}.`),
      h('div', { class: 'acciones' },
        [0, 1].map((i) => boton(`Misiones de ${nombre(i)}`, () => tapada(i, () => mano(i)))),
        secundario('Tengo una sospecha', sospecha)),
      historial(), reglas(),
      boton('Terminar la partida', confirmarFin, 'enlace'));
  }

  function confirmarFin() {
    mostrar(titulo('¿Terminar la partida?'), h('p', {}, 'Se pierden los puntos y las misiones.'),
      h('div', { class: 'acciones' }, boton('Seguir jugando', () => tablero()), secundario('Terminar', nueva)));
  }

  function nueva() {
    aplicar(() => { partida = null; });
    configurar();
  }

  function tapada(quien, seguir) {
    mostrar(titulo(`Que mire solo ${nombre(quien)}`), h('p', {}, 'La otra persona, a mirar para otro lado.'),
      h('div', { class: 'acciones' }, boton(`Soy ${nombre(quien)}, mostrar`, seguir), secundario('Volver', () => tablero())));
  }

  const carta = (m, quien, ...pie) => h('article', { class: 'mision' },
    h('small', {}, puntos(m.nivel)), h('p', {}, leerMision(m.texto, quien)), pie.length > 0 && h('div', { class: 'pie' }, pie));

  function mano(quien) {
    const j = partida.jugadores[quien];
    mostrar(titulo(`Misiones de ${j.nombre}`),
      j.mano.map((m, i) => carta(m, quien,
        boton('La cumplí', () => revisar(quien, i)),
        j.cambios > 0 && boton('Cambiarla', () => { aplicar(() => cambiar(partida, quien, i, mazo)); mano(quien); }, 'enlace'))),
      h('p', { class: 'suave' }, j.cambios ? `Cambios que te quedan: ${j.cambios}.` : 'Ya no te quedan cambios.'),
      boton('Tapar y volver', () => tablero()));
    secreta = true;
  }

  function revisar(quien, i) {
    const m = partida.jugadores[quien].mano[i];
    const otro = nombre(1 - quien);
    const cerrar = (vale) => {
      aplicar(() => cumplir(partida, quien, i, vale, mazo));
      tablero(vale ? `${nombre(quien)} suma ${puntos(m.nivel)}` : 'No valió');
    };
    mostrar(titulo(`Mostrásela a ${otro}`), carta(m, quien),
      h('p', {}, `${otro}, ¿la cumplió? Si no vale, la misión se pierde.`),
      h('div', { class: 'acciones' }, boton('Vale', () => cerrar(true)), secundario('No vale', () => cerrar(false)),
        boton('Me equivoqué, volver', () => mano(quien), 'enlace')));
    secreta = true;
  }

  function sospecha() {
    mostrar(titulo('¿Quién sospecha?'), h('p', {}, 'Si acierta suma 1 punto. Si se equivoca, resta 1.'),
      h('div', { class: 'acciones' }, [0, 1].map((i) => boton(nombre(i), () => acusacion(i))), secundario('Volver', () => tablero())));
  }

  function acusacion(acusador) {
    const otro = 1 - acusador;
    mostrar(titulo(`${nombre(acusador)}, decilo en voz alta`),
      h('p', {}, `¿Qué misión creés que tiene ${nombre(otro)}? Después pasale el celular.`),
      h('div', { class: 'acciones' }, boton(`Soy ${nombre(otro)}, ver si acertó`, () => veredicto(acusador)), secundario('Volver', () => tablero())));
  }

  function veredicto(acusador) {
    const otro = 1 - acusador;
    const cerrar = (i) => {
      aplicar(() => acusar(partida, acusador, i, mazo));
      tablero(i === null ? `${nombre(acusador)} se equivocó` : `${nombre(acusador)} descubrió a ${nombre(otro)}`);
    };
    mostrar(titulo('¿Era alguna de estas?'), h('p', {}, `${nombre(otro)}, jugá limpio.`),
      partida.jugadores[otro].mano.map((m, i) => carta(m, otro, boton('Era esta', () => cerrar(i)))),
      secundario('No era ninguna', () => cerrar(null)));
    secreta = true;
  }

  function final() {
    const gana = partida.jugadores.findIndex((j) => j.puntos >= partida.meta);
    const registro = historial();
    mostrar(titulo(`Ganó ${nombre(gana)}`), tanteador(),
      h('h2', {}, 'Quedaron sin cumplir'),
      partida.jugadores.map((j, i) => h('section', { class: 'historial' }, h('h3', {}, j.nombre), h('ul', {}, j.mano.map((m) => h('li', {}, leerMision(m.texto, i)))))),
      registro, boton('Jugar otra', nueva), volver());
  }

  // Si se bloquea el celular con misiones a la vista, se tapan.
  const alOcultar = () => { if (document.hidden && secreta) tablero(); };
  document.addEventListener('visibilitychange', alOcultar);
  if (partida) conMazo(() => tablero()); else configurar();
  return () => document.removeEventListener('visibilitychange', alOcultar);
}
