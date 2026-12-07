// Reglas de Misiones secretas. Cada persona tiene tres misiones en la mano,
// una por nivel. Cumplir suma el nivel; descubrir suma 1; acusar mal resta 1.

export const CAMBIOS = 3;

export function crearPartida({ jugadores, meta, lugar }, mazo, azar = Math.random) {
  const p = {
    jugadores: jugadores.map((nombre) => ({ nombre, puntos: 0, cambios: CAMBIOS, mano: [] })),
    meta, lugar, usadas: [], historial: [], fase: 'juego',
  };
  p.jugadores.forEach((j) => { j.mano = [1, 2, 3].map((nivel) => sacar(p, nivel, mazo, azar)); });
  return p;
}

function sacar(p, nivel, mazo, azar) {
  const enMano = p.jugadores.flatMap((j) => j.mano.map((m) => m.texto));
  const posibles = mazo.filter((m) => m.nivel === nivel && (!m.lugar || m.lugar === p.lugar) && !enMano.includes(m.texto));
  const nuevas = posibles.filter((m) => !p.usadas.includes(m.texto));
  const de = nuevas.length ? nuevas : posibles;
  const { texto } = de[Math.floor(azar() * de.length)];
  p.usadas.push(texto);
  return { nivel, texto };
}

function reponer(p, quien, i, mazo, azar) {
  const { mano } = p.jugadores[quien];
  mano[i] = sacar(p, mano[i].nivel, mazo, azar);
}

function sumar(p, quien, n) {
  const j = p.jugadores[quien];
  j.puntos = Math.max(0, j.puntos + n);
  if (j.puntos >= p.meta) p.fase = 'fin';
}

// Si la otra persona no la da por válida, la misión se pierde: ya quedó a la vista.
export function cumplir(p, quien, i, vale, mazo, azar = Math.random) {
  if (p.fase !== 'juego') return;
  const mision = p.jugadores[quien].mano[i];
  p.historial.push({ tipo: vale ? 'cumplida' : 'rechazada', quien, texto: mision.texto });
  reponer(p, quien, i, mazo, azar);
  if (vale) sumar(p, quien, mision.nivel);
}

// i = null cuando la acusación no coincide con ninguna misión.
export function acusar(p, acusador, i, mazo, azar = Math.random) {
  if (p.fase !== 'juego') return;
  const otro = 1 - acusador;
  if (i === null) {
    p.historial.push({ tipo: 'fallida', quien: acusador });
    sumar(p, acusador, -1);
    return;
  }
  p.historial.push({ tipo: 'descubierta', quien: acusador, texto: p.jugadores[otro].mano[i].texto });
  reponer(p, otro, i, mazo, azar);
  sumar(p, acusador, 1);
}

export function cambiar(p, quien, i, mazo, azar = Math.random) {
  const j = p.jugadores[quien];
  if (p.fase !== 'juego' || j.cambios < 1) return;
  j.cambios--;
  reponer(p, quien, i, mazo, azar);
}
