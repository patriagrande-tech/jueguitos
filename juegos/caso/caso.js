import { h, leer, guardar, mostrarEn } from '../../js/ui.js';
import { CASOS } from './casos.js';
import { crearInvestigacion, disponibles, investigar, acusar } from './motor.js';

const MARCAS = [['', 'Sin marcar'], ['sospecha', 'Sospecho'], ['descarta', 'Descarto']];
const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function montar(raiz) {
  let ficha = null; // entrada de CASOS
  let caso = null;  // contenido del archivo
  let inv = null;   // avance guardado

  const mostrar = (...e) => mostrarEn(raiz, ...e);
  const salvar = () => guardar(`caso.${ficha.id}`, inv);
  const boton = (texto, onclick, clase = 'boton') => h('button', { type: 'button', class: clase, onclick }, texto);
  const titulo = (texto) => h('h1', { 'data-foco': true }, texto);
  const papel = (parrafos) => h('article', { class: 'papel' }, parrafos.map((t) => h('p', {}, t)));

  function lista() {
    mostrar(h('a', { class: 'enlace', href: '#/' }, 'Volver a los juegos'), titulo('Caso policial'),
      h('p', {}, 'Investiguen en equipo: túrnense para leer cada pista en voz alta, discutan y acusen juntos. Cada caso lleva unos 20 minutos y se juega una sola vez.'),
      h('div', { class: 'casos' }, CASOS.map((c) => {
        const avance = leer(`caso.${c.id}`, null);
        const estado = avance?.cerrado === 'resuelto' ? 'Resuelto' : avance?.cerrado ? 'Cerrado sin resolver' : avance ? 'En curso' : null;
        return h('button', { class: 'caso-carta', onclick: () => abrir(c) },
          h('strong', {}, c.nombre), h('span', {}, c.resumen), estado && h('small', {}, estado));
      })));
  }

  async function abrir(c) {
    try {
      const r = await fetch(new URL(`casos/${c.id}.json`, import.meta.url));
      if (!r.ok) throw new Error(r.status);
      caso = await r.json();
    } catch {
      if (raiz.isConnected) mostrar(titulo('No se pudo abrir el caso'), h('p', {}, 'Revisá la conexión y probá de nuevo.'), boton('Reintentar', () => abrir(c)), boton('Volver a los casos', lista, 'enlace'));
      return;
    }
    if (!raiz.isConnected) return;
    ficha = c;
    inv = leer(`caso.${c.id}`, null);
    if (inv?.cerrado) solucion();
    else if (inv) expediente();
    else {
      inv = crearInvestigacion();
      mostrar(boton('Volver a los casos', lista, 'enlace'), titulo(c.nombre), papel(caso.intro),
        boton('Empezar a investigar', () => { salvar(); expediente(); }));
    }
  }

  function expediente() {
    const abiertas = disponibles(caso, inv);
    const grupo = (nombre, tipo) => h('section', { class: 'grupo' }, h('h2', {}, nombre),
      h('div', { class: 'pistas' }, abiertas.filter((p) => p.tipo === tipo).map((p) => {
        const vista = inv.vistas.includes(p.id);
        return h('button', { class: `pista${vista ? ' vista' : ''}`, onclick: () => verPista(p) }, p.nombre, h('small', {}, vista ? 'Releer' : 'Investigar'));
      })));

    const notas = h('textarea', { id: 'notas', rows: 5, oninput: (e) => { inv.notas = e.target.value; salvar(); } });
    notas.value = inv.notas;

    mostrar(boton('Volver a los casos', lista, 'enlace'), titulo(ficha.nombre),
      h('details', {}, h('summary', {}, 'Releer el comienzo'), papel(caso.intro)),
      h('section', { class: 'grupo' }, h('h2', {}, 'Sospechosos'), h('ul', { class: 'sospechosos' }, caso.sospechosos.map((s) =>
        h('li', { 'data-marca': inv.marcas[s.id] || '' },
          h('div', {}, h('strong', {}, s.nombre), h('span', {}, s.quien)),
          h('select', { 'aria-label': `Marca para ${s.nombre}`, onchange: (e) => {
            inv.marcas[s.id] = e.target.value;
            e.target.closest('li').dataset.marca = e.target.value;
            salvar();
          } }, MARCAS.map(([v, t]) => h('option', { value: v, selected: (inv.marcas[s.id] || '') === v }, t))))))),
      grupo('Hablar con', 'persona'), grupo('Revisar', 'lugar'),
      h('section', { class: 'grupo' }, h('h2', {}, h('label', { for: 'notas' }, 'Notas')), notas),
      h('section', { class: 'grupo' },
        caso.ayudas.slice(0, inv.ayudas).map((t) => papel([t])),
        inv.ayudas < caso.ayudas.length && boton(`Pedir una ayuda (${veces(caso.ayudas.length - inv.ayudas, 'disponible', 'disponibles')})`, () => { inv.ayudas++; salvar(); verAyuda(); }, 'enlace')),
      boton('Resolver el caso', acusacion));
  }

  function verAyuda() {
    mostrar(titulo('Una ayuda'), papel([caso.ayudas[inv.ayudas - 1]]), boton('Volver al expediente', expediente));
  }

  function verPista(p) {
    const nuevas = investigar(caso, inv, p.id);
    salvar();
    mostrar(titulo(p.nombre), papel(p.texto),
      nuevas.length > 0 && h('p', { class: 'nueva' }, `Ahora también pueden investigar: ${new Intl.ListFormat('es').format(nuevas.map((n) => n.nombre))}.`),
      boton('Volver al expediente', expediente));
  }

  function acusacion() {
    mostrar(boton('Volver al expediente', expediente, 'enlace'), titulo('¿Qué pasó?'),
      h('p', {}, 'Pónganse de acuerdo antes de responder.'),
      h('form', { onsubmit: (e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        const aciertos = acusar(caso, inv, caso.preguntas.map((_, i) => datos.get(`p${i}`)));
        salvar();
        if (inv.cerrado) solucion(); else fallida(aciertos);
      } },
        caso.preguntas.map((q, i) => h('fieldset', {}, h('legend', {}, q.texto), h('div', { class: 'fichas' },
          [...q.opciones].sort((a, b) => a.localeCompare(b, 'es')).map((o) =>
            h('label', { class: 'ficha' }, h('input', { type: 'radio', name: `p${i}`, value: o, required: true }), h('span', {}, o)))))),
        h('button', { class: 'boton' }, 'Acusar')));
  }

  function fallida(aciertos) {
    mostrar(titulo('Algo no cierra'),
      h('p', {}, `Acertaron ${aciertos} de ${caso.preguntas.length}. No les decimos cuáles.`),
      h('div', { class: 'acciones' }, boton('Seguir investigando', expediente),
        boton('Rendirse y ver la solución', () => { inv.cerrado = 'rendido'; salvar(); solucion(); }, 'boton secundario')));
  }

  function solucion() {
    const resuelto = inv.cerrado === 'resuelto';
    mostrar(boton('Volver a los casos', lista, 'enlace'), titulo(resuelto ? 'Caso resuelto' : 'La solución'),
      resuelto && h('p', {}, `Lo lograron con ${veces(inv.vistas.length, 'pista', 'pistas')} de ${caso.pistas.length}, ${veces(inv.ayudas, 'ayuda', 'ayudas')} y ${veces(inv.intentos, 'acusación', 'acusaciones')}.`),
      papel(caso.solucion),
      boton('Borrar el avance de este caso', () => { guardar(`caso.${ficha.id}`, null); lista(); }, 'enlace'));
  }

  lista();
}
