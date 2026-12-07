// Reglas de Caso policial: qué pistas están abiertas y cómo se evalúa la acusación.

export const crearInvestigacion = () => ({ vistas: [], ayudas: 0, marcas: {}, notas: '', intentos: 0, cerrado: null });

export const disponibles = (caso, inv) =>
  caso.pistas.filter((p) => (p.requiere || []).every((id) => inv.vistas.includes(id)));

// Devuelve las pistas que se abrieron al ver esta.
export function investigar(caso, inv, id) {
  const antes = disponibles(caso, inv);
  if (!antes.some((p) => p.id === id)) throw new Error(`Pista cerrada: ${id}`);
  if (!inv.vistas.includes(id)) inv.vistas.push(id);
  return disponibles(caso, inv).filter((p) => !antes.includes(p));
}

export const contarAciertos = (caso, respuestas) =>
  caso.preguntas.filter((q, i) => q.opciones[0] === respuestas[i]).length;

export function acusar(caso, inv, respuestas) {
  const aciertos = contarAciertos(caso, respuestas);
  inv.intentos++;
  if (aciertos === caso.preguntas.length) inv.cerrado = 'resuelto';
  return aciertos;
}
