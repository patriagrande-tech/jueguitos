import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATEGORIAS } from '../juegos/trivia/categorias.js';

const todas = new Set();
for (const { id } of CATEGORIAS) {
  test(`preguntas de ${id}`, () => {
    const lista = JSON.parse(readFileSync(new URL(`../juegos/trivia/preguntas/${id}.json`, import.meta.url), 'utf8'));
    for (const nivel of [1, 2, 3]) assert.ok(lista.some((q) => q.nivel === nivel), `falta nivel ${nivel}`);
    for (const q of lista) {
      assert.ok([1, 2, 3].includes(q.nivel), q.pregunta);
      assert.equal(q.opciones.length, 4, q.pregunta);
      assert.ok(q.opciones.every((o) => o.trim()), q.pregunta);
      assert.equal(new Set(q.opciones).size, 4, `opciones repetidas: ${q.pregunta}`);
      assert.ok(!todas.has(q.pregunta), `pregunta repetida: ${q.pregunta}`);
      todas.add(q.pregunta);
    }
  });
}
