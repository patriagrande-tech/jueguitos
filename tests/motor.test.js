import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearPartida, sacarPregunta, responder, siguiente, ganadores, indiceActual } from '../juegos/trivia/motor.js';

const banco = [1, 2, 3].flatMap((nivel) => [0, 1, 2].map((i) => (
  { nivel, categoria: 'x', pregunta: `${nivel}-${i}`, opciones: ['bien', 'a', 'b', 'c'] })));
const nueva = (jugadores = ['Ana', 'Leo'], rondas = 2) =>
  crearPartida({ jugadores, rondas, categorias: ['x'], segundos: 0 });
const errada = (p) => (p.actual.correcta + 1) % 4;

test('acertar suma según la dificultad', () => {
  const p = nueva();
  sacarPregunta(p, 3, banco);
  assert.equal(p.actual.opciones[p.actual.correcta], 'bien');
  responder(p, p.actual.correcta);
  assert.equal(p.jugadores[0].puntos, 3);
  assert.equal(p.fase, 'resultado');
});

test('si erra, la otra persona puede robar un punto', () => {
  const p = nueva();
  sacarPregunta(p, 2, banco);
  responder(p, errada(p));
  assert.equal(p.fase, 'robo');
  responder(p, p.actual.correcta);
  assert.deepEqual(p.jugadores.map((j) => j.puntos), [0, 1]);
  siguiente(p);
  assert.equal(indiceActual(p), 1);
});

test('se puede pasar el robo, y un toque de más no suma', () => {
  const p = nueva();
  sacarPregunta(p, 1, banco);
  responder(p, null);
  responder(p, null);
  assert.equal(p.fase, 'resultado');
  responder(p, p.actual.correcta);
  assert.deepEqual(p.jugadores.map((j) => j.puntos), [0, 0]);
});

test('jugando solo no hay robo y termina a las rondas pedidas', () => {
  const p = nueva(['Ana'], 2);
  for (let i = 0; i < 2; i++) {
    sacarPregunta(p, 1, banco);
    responder(p, errada(p));
    assert.equal(p.fase, 'resultado');
    siguiente(p);
  }
  assert.equal(p.fase, 'fin');
});

test('no repite en la partida, evita las vistas y no se queda sin preguntas', () => {
  const p = nueva(['Ana'], 10);
  const salio = [];
  for (let i = 0; i < 4; i++) {
    sacarPregunta(p, 1, banco, ['1-0', '1-1']);
    salio.push(p.actual.pregunta);
  }
  assert.equal(salio[0], '1-2');
  assert.equal(new Set(salio.slice(0, 3)).size, 3);
});

test('el empate devuelve a todos los que empataron', () => {
  assert.equal(ganadores(nueva()).length, 2);
});
