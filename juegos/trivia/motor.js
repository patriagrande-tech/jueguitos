// Reglas de la trivia. No toca la pantalla: la partida es un objeto simple
// que se puede guardar como JSON y probar con Node.
//
// Fases: elegir -> pregunta -> (robo) -> resultado -> elegir ... -> fin

export const NIVELES = [
  { nivel: 1, nombre: 'Fácil', puntos: 1 },
  { nivel: 2, nombre: 'Media', puntos: 2 },
  { nivel: 3, nombre: 'Difícil', puntos: 3 },
];
export const PUNTOS_ROBO = 1;

export function crearPartida({ jugadores, rondas, categorias, segundos }) {
  return {
    jugadores: jugadores.map((nombre) => ({ nombre, puntos: 0, aciertos: 0, robos: 0 })),
    rondas, categorias, segundos,
    turno: 0, fase: 'elegir', usadas: [], actual: null,
  };
}

export const indiceActual = (p) => p.turno % p.jugadores.length;
export const indiceLadron = (p) => (p.turno + 1) % p.jugadores.length;
export const rondaActual = (p) => Math.floor(p.turno / p.jugadores.length) + 1;

export function mezclar(lista, azar = Math.random) {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

// Prefiere preguntas nunca vistas; si se acabaron, las de partidas anteriores;
// y recién como último recurso repite una de esta misma partida.
export function sacarPregunta(p, nivel, banco, vistas = [], azar = Math.random) {
  const posibles = banco.filter((q) => q.nivel === nivel && p.categorias.includes(q.categoria));
  const sinUsar = posibles.filter((q) => !p.usadas.includes(q.pregunta));
  const nuevas = sinUsar.filter((q) => !vistas.includes(q.pregunta));
  const mazo = [nuevas, sinUsar, posibles].find((m) => m.length);
  if (!mazo) throw new Error('No hay preguntas para esa dificultad');

  // Primero se sortea la categoría, para que todas salgan parejo.
  const categorias = [...new Set(mazo.map((q) => q.categoria))];
  const categoria = categorias[Math.floor(azar() * categorias.length)];
  const delTema = mazo.filter((q) => q.categoria === categoria);
  const q = delTema[Math.floor(azar() * delTema.length)];

  const opciones = mezclar(q.opciones, azar);
  p.actual = {
    pregunta: q.pregunta, categoria, nivel, dato: q.dato || '',
    opciones, correcta: opciones.indexOf(q.opciones[0]),
    descartada: null, acerto: null,
  };
  p.usadas.push(q.pregunta);
  p.fase = 'pregunta';
}

// opcion = null cuando se acaba el tiempo o quien puede robar pasa.
export function responder(p, opcion) {
  if (p.fase !== 'pregunta' && p.fase !== 'robo') return;
  const robando = p.fase === 'robo';
  const quien = robando ? indiceLadron(p) : indiceActual(p);

  if (opcion === p.actual.correcta) {
    const j = p.jugadores[quien];
    j.puntos += robando ? PUNTOS_ROBO : NIVELES.find((n) => n.nivel === p.actual.nivel).puntos;
    if (robando) j.robos++; else j.aciertos++;
    p.actual.acerto = quien;
    p.fase = 'resultado';
  } else if (!robando && p.jugadores.length > 1) {
    p.actual.descartada = opcion;
    p.fase = 'robo';
  } else {
    p.fase = 'resultado';
  }
}

export function siguiente(p) {
  if (p.fase !== 'resultado') return;
  p.turno++;
  p.actual = null;
  p.fase = p.turno >= p.rondas * p.jugadores.length ? 'fin' : 'elegir';
}

export function ganadores(p) {
  const max = Math.max(...p.jugadores.map((j) => j.puntos));
  return p.jugadores.filter((j) => j.puntos === max);
}
