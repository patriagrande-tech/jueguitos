import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASOS } from '../juegos/caso/casos.js';
import { crearInvestigacion, disponibles, investigar, acusar } from '../juegos/caso/motor.js';

for (const { id } of CASOS) {
  test(`caso ${id}: se puede recorrer entero y resolver`, () => {
    const caso = JSON.parse(readFileSync(new URL(`../juegos/caso/casos/${id}.json`, import.meta.url), 'utf8'));
    const inv = crearInvestigacion();
    assert.equal(new Set(caso.pistas.map((p) => p.id)).size, caso.pistas.length);
    for (let p; (p = disponibles(caso, inv).find((x) => !inv.vistas.includes(x.id)));) investigar(caso, inv, p.id);
    assert.equal(inv.vistas.length, caso.pistas.length, 'hay pistas inalcanzables');
    for (const p of caso.pistas) assert.ok(['persona', 'lugar'].includes(p.tipo) && p.texto.length, p.id);
    assert.deepEqual([...caso.preguntas[0].opciones].sort(), caso.sospechosos.map((s) => s.nombre).sort());

    const bien = caso.preguntas.map((q) => q.opciones[0]);
    assert.equal(acusar(caso, inv, [caso.preguntas[0].opciones[1], ...bien.slice(1)]), bien.length - 1);
    assert.equal(inv.cerrado, null);
    acusar(caso, inv, bien);
    assert.equal(inv.cerrado, 'resuelto');
  });
}
