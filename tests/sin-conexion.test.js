import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);

test('sw.js guarda todos los archivos de los juegos', () => {
  const codigo = readFileSync(new URL('sw.js', raiz), 'utf8').split('self.addEventListener')[0];
  const lista = new Function(`${codigo}; return ARCHIVOS;`)();
  for (const f of lista) assert.ok(existsSync(new URL(f, raiz)), `no existe ${f}`);
  const juegos = readdirSync(new URL('juegos/', raiz), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^.*?\/juegos\//, 'juegos/').replace('//', '/'));
  for (const f of juegos) assert.ok(lista.includes(f), `falta en sw.js: ${f}`);
});
