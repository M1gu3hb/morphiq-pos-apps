/**
 * H-3 · UNA SOLA validación de la ficha, y fichas que no se pisan entre sí.
 *  - La validación vive en `compartido/ficha.mjs` y la usan `preparar-cliente.mjs` (Electron y Android) y la
 *    página de descargas: una ficha mala se rechaza igual en los tres.
 *  - `id`, `appId`, `dominio`, `canal` y `repo+canal` son ÚNICOS entre todas las fichas de `clientes/`.
 */
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { validarFicha } from '../../compartido/ficha.mjs';
import { leerFicha as leerFichaDeDescargas, validarFicha as validarFichaDeDescargas } from '../../descargas/src/cliente.mjs';
import { preparar, validarCliente } from '../preparar-cliente.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ARCHIVOS = readdirSync(join(RAIZ, 'clientes')).filter((n) => n.endsWith('.json'));
const FICHAS = ARCHIVOS.map((n) => ({ archivo: n.replace(/\.json$/, ''), ficha: JSON.parse(readFileSync(join(RAIZ, 'clientes', n), 'utf8')) }));
const ficha = (id) => FICHAS.find((f) => f.archivo === id).ficha;

test('las fichas reales (don-poncho y morphiq) pasan tal cual están, con su id = nombre de archivo', () => {
  assert.ok(FICHAS.length >= 2);
  for (const { archivo, ficha: f } of FICHAS) assert.deepEqual(validarFicha(f, { idEsperado: archivo }), [], archivo);
});

/** [qué se rompe, cómo, parte del mensaje que debe salir] */
const FICHAS_MALAS = [
  ['id distinto del nombre de archivo', (f) => ({ ...f, id: 'otro' }), /id/],
  ['id con mayúsculas', (f) => ({ ...f, id: 'Don_Poncho' }), /«id»/],
  ['appId que no es un paquete', (f) => ({ ...f, appId: 'mx.Morphiq.POS' }), /appId/],
  ['appId de una sola parte', (f) => ({ ...f, appId: 'morphiq' }), /appId/],
  ['dominio con punto final', (f) => ({ ...f, dominio: `${f.dominio}.` }), /dominio/],
  ['dominio con comodín', (f) => ({ ...f, dominio: '*.pos.com' }), /dominio/],
  ['dominio con puerto', (f) => ({ ...f, dominio: `${f.dominio}:8443` }), /dominio/],
  ['url de otro dominio', (f) => ({ ...f, url: 'https://otro.example.com' }), /dominio/],
  ['url http', (f) => ({ ...f, url: `http://${f.dominio}` }), /https/],
  ['releases.repo vacío', (f) => ({ ...f, releases: { ...f.releases, repo: '' } }), /releases\.repo/],
  ['releases.canal vacío', (f) => ({ ...f, releases: { ...f.releases, canal: '' } }), /releases\.canal/],
  ['ícono fuera de clientes/<id>/', (f) => ({ ...f, icono: '../../../x.png' }), /icono/],
  ['logo en la carpeta de otro cliente', (f) => ({ ...f, logo: 'otro-cliente/logo.png' }), /logo/],
  ['ícono que no es .png', (f) => ({ ...f, icono: `${f.id}/icono.svg` }), /icono/],
  ['color que no es hexadecimal', (f) => ({ ...f, colores: { ...f.colores, acento: 'rojo' } }), /colores\.acento/],
  ['huella de firma mal formada', (f) => ({ ...f, firmaSha256: 'no-es-una-huella' }), /firmaSha256/],
];

for (const id of ['don-poncho', 'morphiq']) {
  for (const [que, rompe, mensaje] of FICHAS_MALAS) {
    test(`[${id}] la ficha con ${que} se rechaza (compartido, preparar-cliente y descargas)`, () => {
      const mala = rompe(ficha(id));
      assert.ok(validarFicha(mala, { idEsperado: id }).some((e) => mensaje.test(e)), 'compartido');
      assert.ok(validarCliente(mala, { idEsperado: id }).some((e) => mensaje.test(e)), 'preparar-cliente');
      assert.ok(validarFichaDeDescargas(mala, { idEsperado: id }).some((e) => mensaje.test(e)), 'descargas');
    });
  }
}

test('la huella de firma vacía o de 64 dígitos hexadecimales es válida; con dos puntos también', () => {
  const base = ficha('morphiq');
  for (const huella of ['', 'ab'.repeat(32), 'AB'.repeat(32), 'ab:'.repeat(31) + 'ab']) {
    assert.deepEqual(validarFicha({ ...base, firmaSha256: huella }, { idEsperado: 'morphiq' }), [], huella);
  }
});

test('preparar() y leerFicha() de descargas rechazan una ficha con el id de otro nombre de archivo', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'ficha-id-'));
  try {
    const f = ficha('morphiq');
    mkdirSync(join(raiz, 'clientes', 'morphiq'), { recursive: true });
    cpSync(join(RAIZ, 'clientes', f.icono), join(raiz, 'clientes', f.icono));
    cpSync(join(RAIZ, 'clientes', f.logo), join(raiz, 'clientes', f.logo));
    writeFileSync(join(raiz, 'clientes', 'copia.json'), JSON.stringify(f));
    assert.throws(() => preparar('copia', { raizDeClientes: raiz, salida: join(raiz, 'out') }), /id/);
    assert.throws(() => leerFichaDeDescargas(raiz, 'copia'), /id/);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

/** Cada valor aparece una sola vez entre todas las fichas. */
function unicos(nombre, valorDe) {
  test(`único entre todas las fichas: ${nombre}`, () => {
    const vistos = new Map();
    for (const { archivo, ficha: f } of FICHAS) {
      const valor = valorDe(f);
      assert.ok(valor, `${archivo} no tiene ${nombre}`);
      assert.ok(!vistos.has(valor), `${archivo} repite ${nombre} «${valor}» de ${vistos.get(valor)}`);
      vistos.set(valor, archivo);
    }
  });
}
unicos('id', (f) => f.id);
unicos('appId', (f) => f.appId);
unicos('dominio', (f) => f.dominio);
unicos('releases.canal', (f) => f.releases.canal);
unicos('releases.repo + releases.canal', (f) => `${f.releases.repo}#${f.releases.canal}`);
