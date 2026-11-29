/**
 * Lo que sale de `preparar-cliente.mjs` es SÓLO del cliente que se prepara: la marca de un cliente no
 * se cuela en la de otro, y lo que antes estaba fijo en el código compartido (colores de las pantallas,
 * carpeta de los cortes) sale de `clientes/<id>.json`.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { preparar, validarCliente } from '../preparar-cliente.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const leerFicha = (id) => JSON.parse(readFileSync(join(RAIZ, 'clientes', `${id}.json`), 'utf8'));

/** Todos los archivos de una carpeta (rutas relativas, con `/`). */
function archivos(carpeta, prefijo = '') {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? archivos(join(carpeta, e.name), `${prefijo}${e.name}/`) : [`${prefijo}${e.name}`],
  );
}

/** Prepara `id` en una carpeta temporal y devuelve lo generado. */
function prepararAparte(id) {
  const salida = mkdtempSync(join(tmpdir(), 'preparar-cliente-'));
  const completo = preparar(id, { salida });
  const de = (carpeta, etiqueta) => archivos(join(salida, carpeta)).map((r) => `${etiqueta}/${r}`);
  const lista = [...de('electron/generado', 'electron/generado'), ...de('android/www', 'android/www'), ...de('android/generado', 'android/generado')];
  return {
    completo,
    lista,
    leer: (ruta) => readFileSync(join(salida, ruta)),
    texto: (ruta) => readFileSync(join(salida, ruta), 'utf8'),
    limpiar: () => rmSync(salida, { recursive: true, force: true }),
  };
}

const esTexto = (ruta) => /\.(json|js|html|css)$/.test(ruta);
const huella = (buffer) => createHash('sha256').update(buffer).digest('hex');

/** Las marcas de un cliente que NO deben salir en el otro. */
function marcasDe(ficha) {
  return [ficha.nombre, ficha.dominio, ficha.appId, ficha.releases.canal, ficha.colores.fondo, ficha.colores.acento, ficha.colores.texto].map((m) => m.toLowerCase());
}

const DON_PONCHO_EN_CODIGO = /don[ _-]?poncho|donponcho|vercel\.app/i;

test('Morphiq: lo generado no lleva NADA de Don Poncho (nombre, dominio, appId, canal, colores, ícono)', () => {
  const dp = leerFicha('don-poncho');
  const a = prepararAparte('morphiq');
  try {
    assert.ok(a.lista.length > 15, 'se generó algo');
    for (const ruta of a.lista.filter(esTexto)) {
      const texto = a.texto(ruta);
      assert.doesNotMatch(texto, DON_PONCHO_EN_CODIGO, `${ruta} nombra a Don Poncho`);
      for (const marca of marcasDe(dp)) assert.ok(!texto.toLowerCase().includes(marca), `${ruta} lleva «${marca}» de Don Poncho`);
    }
    assert.notEqual(huella(a.leer('electron/generado/icono.png')), huella(readFileSync(join(RAIZ, 'clientes', dp.icono))), 'el ícono no es el de Don Poncho');
    assert.notEqual(huella(a.leer('android/www/logo.png')), huella(readFileSync(join(RAIZ, 'clientes', dp.logo))), 'el logo no es el de Don Poncho');
  } finally {
    a.limpiar();
  }
});

test('Don Poncho: lo generado no lleva nada de Morphiq (nombre, dominio, appId, canal, colores)', () => {
  const mq = leerFicha('morphiq');
  const a = prepararAparte('don-poncho');
  try {
    for (const ruta of a.lista.filter(esTexto)) {
      const texto = a.texto(ruta).toLowerCase();
      for (const marca of marcasDe(mq)) assert.ok(!texto.includes(marca), `${ruta} lleva «${marca}» de Morphiq`);
    }
  } finally {
    a.limpiar();
  }
});

test('los colores de las pantallas salen del cliente', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'preparar-fixture-'));
  try {
    const base = leerFicha('don-poncho');
    // La ficha de un cliente apunta a SU carpeta (clientes/<id>/): se copian los PNG de prueba ahí.
    const ficha = { ...base, id: 'tienda-prueba', icono: 'tienda-prueba/icono-512.png', logo: 'tienda-prueba/logo.png', colores: { fondo: '#102030', texto: '#f0e0d0', acento: '#0a8f4e' } };
    mkdirSync(join(raiz, 'clientes', 'tienda-prueba'), { recursive: true });
    cpSync(join(RAIZ, 'clientes', base.icono), join(raiz, 'clientes', ficha.icono));
    cpSync(join(RAIZ, 'clientes', base.logo), join(raiz, 'clientes', ficha.logo));
    writeFileSync(join(raiz, 'clientes', 'tienda-prueba.json'), JSON.stringify(ficha));
    const destino = join(raiz, 'out');
    preparar('tienda-prueba', { raizDeClientes: raiz, salida: destino });
    const css = readFileSync(join(destino, 'android', 'www', 'estilos.css'), 'utf8');
    assert.match(css, /--fondo: #102030;/);
    assert.match(css, /--texto: #f0e0d0;/);
    assert.match(css, /--acento: #0a8f4e;/);
    assert.doesNotMatch(css, /#161614|#f4efe6|#c0392b/i);
    assert.equal(css, readFileSync(join(destino, 'electron', 'generado', 'pantallas', 'estilos.css'), 'utf8'));
    assert.doesNotMatch(css, /\{\{/, 'no queda ningún marcador sin llenar');
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test('el nombre del cliente es también la carpeta de los cortes: debe servir como nombre de carpeta de Windows', () => {
  const base = leerFicha('don-poncho');
  for (const malo of ['Mi: POS', 'a/b', 'a\\b', 'POS?', 'POS.', 'POS ', 'CON', 'com1', 'x'.repeat(61), '<POS>', 'a|b', '"POS"', '  ']) {
    const errores = validarCliente({ ...base, nombre: malo });
    assert.ok(errores.some((e) => /nombre/.test(e)), `«${malo}» debería rechazarse: ${errores.join('; ')}`);
  }
  for (const bueno of ['Morphiq POS', 'POS Don Poncho', 'Ferretería Ñandú']) {
    assert.deepEqual(validarCliente({ ...base, nombre: bueno }), [], bueno);
  }
});

test('colores que no son #rrggbb no se preparan', () => {
  const base = leerFicha('don-poncho');
  assert.ok(validarCliente({ ...base, colores: { fondo: 'rojo', texto: '#ffffff', acento: '#00ff00' } }).some((e) => /colores\.fondo/.test(e)));
  assert.ok(validarCliente({ ...base, colores: { fondo: '#000000', texto: '#ffffff' } }).some((e) => /colores\.acento/.test(e)));
});

test('Morphiq: la ficha es la acordada (appId, dominio exacto, canal, firma)', () => {
  const ficha = leerFicha('morphiq');
  assert.equal(ficha.id, 'morphiq');
  assert.equal(ficha.nombre, 'Morphiq POS');
  assert.equal(ficha.nombreCorto, 'Morphiq');
  assert.equal(ficha.appId, 'mx.morphiq.pos.maestro');
  assert.equal(ficha.url, 'https://www.pos-mh-astral-systems.com');
  assert.equal(ficha.dominio, 'www.pos-mh-astral-systems.com');
  assert.equal(ficha.releases.canal, 'canal-morphiq');
  assert.equal(ficha.firma, 'Hecho por MORPHIQ');
  assert.deepEqual(validarCliente(ficha), []);
  assert.ok(existsSync(join(RAIZ, 'clientes', ficha.icono)) && existsSync(join(RAIZ, 'clientes', ficha.logo)));
});

test('Don Poncho sigue siendo válido', () => {
  assert.deepEqual(validarCliente(leerFicha('don-poncho')), []);
});
