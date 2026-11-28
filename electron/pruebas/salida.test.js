'use strict';
/**
 * H-1 · La salida es por cliente: construir un cliente no pisa lo de otro.
 * `don-poncho` conserva `salida/` y los demás escriben en `salida-<id>/`. Se evalúa la configuración REAL de
 * electron-builder con la ficha de cada cliente (sin armar nada).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const ELECTRON = path.join(__dirname, '..');
const CARPETA_CLIENTES = path.join(ELECTRON, '..', 'clientes');
const FICHAS = fs
  .readdirSync(CARPETA_CLIENTES)
  .filter((n) => n.endsWith('.json'))
  .map((n) => JSON.parse(fs.readFileSync(path.join(CARPETA_CLIENTES, n), 'utf8')));

/** Evalúa `electron-builder.config.js` como si `generado/cliente.json` fuera la ficha de `ficha`. */
function configuracionDe(ficha) {
  const requerirReal = createRequire(path.join(ELECTRON, 'electron-builder.config.js'));
  const requerir = (ruta) => (ruta === './generado/cliente.json' ? { ...ficha, version: '1.0.2', versionCode: 4 } : requerirReal(ruta));
  const modulo = { exports: {} };
  const fuente = fs.readFileSync(path.join(ELECTRON, 'electron-builder.config.js'), 'utf8');
  new Function('module', 'exports', 'require', fuente)(modulo, modulo.exports, requerir);
  return modulo.exports;
}

test('don-poncho conserva su carpeta de salida de siempre: salida/', () => {
  const dp = FICHAS.find((f) => f.id === 'don-poncho');
  assert.equal(configuracionDe(dp).directories.output, 'salida');
});

test('cada otro cliente escribe en su propia carpeta: salida-<id>/', () => {
  const otros = FICHAS.filter((f) => f.id !== 'don-poncho');
  assert.ok(otros.length >= 1);
  for (const ficha of otros) assert.equal(configuracionDe(ficha).directories.output, `salida-${ficha.id}`);
});

test('ningún cliente comparte carpeta de salida con otro', () => {
  const carpetas = FICHAS.map((f) => configuracionDe(f).directories.output);
  assert.equal(new Set(carpetas).size, FICHAS.length);
});
