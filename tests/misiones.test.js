import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearPartida, cumplir, acusar, cambiar, CAMBIOS } from '../juegos/misiones/motor.js';

const mazo = JSON.parse(readFileSync(new URL('../juegos/misiones/misiones.json', import.meta.url), 'utf8'));
const nueva = (meta = 5, lugar = 'casa') => crearPartida({ jugadores: ['Ana', 'Leo'], meta, lugar }, mazo);

test('reparte una misión de cada nivel, sin repetir y del lugar elegido', () => {
  for (const lugar of ['casa', 'salida']) {
    const p = nueva(5, lugar);
    for (const j of p.jugadores) assert.deepEqual(j.mano.map((m) => m.nivel), [1, 2, 3]);
    assert.equal(new Set(p.usadas).size, 6);
    for (const t of p.usadas) assert.ok([undefined, lugar].includes(mazo.find((m) => m.texto === t).lugar));
  }
});

test('cumplir suma, repone y termina al llegar a la meta', () => {
  const p = nueva();
  const vieja = p.jugadores[0].mano[2].texto;
  cumplir(p, 0, 2, true, mazo);
  assert.equal(p.jugadores[0].puntos, 3);
  assert.notEqual(p.jugadores[0].mano[2].texto, vieja);
  cumplir(p, 0, 1, false, mazo);
  assert.equal(p.jugadores[0].puntos, 3);
  cumplir(p, 0, 1, true, mazo);
  assert.equal(p.fase, 'fin');
});

test('acusar bien suma 1 y quema la misión; mal resta 1 sin bajar de cero', () => {
  const p = nueva();
  const vieja = p.jugadores[1].mano[0].texto;
  acusar(p, 0, 0, mazo);
  assert.equal(p.jugadores[0].puntos, 1);
  assert.notEqual(p.jugadores[1].mano[0].texto, vieja);
  acusar(p, 0, null, mazo);
  acusar(p, 0, null, mazo);
  assert.equal(p.jugadores[0].puntos, 0);
});

test('los cambios son limitados y el mazo no se agota', () => {
  const p = nueva(1000);
  for (let i = 0; i < CAMBIOS + 2; i++) cambiar(p, 0, 0, mazo);
  assert.equal(p.jugadores[0].cambios, 0);
  for (let i = 0; i < 60; i++) cumplir(p, i % 2, i % 3, true, mazo);
  assert.equal(new Set(p.jugadores.flatMap((j) => j.mano.map((m) => m.texto))).size, 6);
});
