/**
 * R2-5 · el proyecto de Vercel sólo se redespliega si cambió algo que la página LEE: `descargas/`, `clientes/`
 * y `compartido/` (la validación de la ficha, que `descargas` importa). Lo demás de `vercel.json` no se mueve.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const vercel = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'vercel.json'), 'utf8'));

test('el ignoreCommand mira descargas/, ../clientes y ../compartido', () => {
  const [, comando, rutas] = /^(git diff --quiet HEAD\^ HEAD --) (.*)$/.exec(vercel.ignoreCommand) ?? [];
  assert.ok(comando, vercel.ignoreCommand);
  assert.deepEqual(rutas.split(' ').sort(), ['.', '../clientes', '../compartido']);
});

test('el resto de vercel.json no cambia (lo que se construye es lo mismo)', () => {
  assert.deepEqual({ ...vercel, ignoreCommand: undefined }, {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: null,
    installCommand: 'npm ci',
    buildCommand: 'npm run build',
    ignoreCommand: undefined,
  });
});
