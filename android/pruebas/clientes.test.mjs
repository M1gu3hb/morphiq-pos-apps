/**
 * La app de Android con CADA cliente de `clientes/*.json` (don-poncho, morphiq…): lo que Capacitor y Gradle
 * leen sale de la ficha (paquete, nombre, colores, dominio, canal) y no hay un cliente por omisión en los
 * guiones. Corre con `npm run probar:puente`.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { fichaDeActualizacion, nombreDelArchivo, nombreDelArchivoDeDepuracion } from '../scripts/construir.mjs';
import { atajosXml, configCapacitor, valoresDepuracionXml, valoresXml } from '../scripts/preparar.mjs';
import { preparar as prepararRaiz } from '../../scripts/preparar-cliente.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ANDROID = join(AQUI, '..');
const RAIZ = join(ANDROID, '..');
const VERSION = JSON.parse(readFileSync(join(RAIZ, 'version.json'), 'utf8'));
const FICHAS = readdirSync(join(RAIZ, 'clientes'))
  .filter((n) => n.endsWith('.json'))
  .map((n) => JSON.parse(readFileSync(join(RAIZ, 'clientes', n), 'utf8')))
  .map((f) => ({ ...f, version: VERSION.version, versionCode: VERSION.versionCode }));
const leer = (...partes) => readFileSync(join(ANDROID, ...partes), 'utf8');

test('hay al menos dos clientes con paquete y dominio propios', () => {
  assert.ok(FICHAS.length >= 2);
  assert.equal(new Set(FICHAS.map((f) => f.appId)).size, FICHAS.length);
  assert.equal(new Set(FICHAS.map((f) => f.dominio)).size, FICHAS.length);
});

for (const cliente of FICHAS) {
  const ajenos = FICHAS.filter((f) => f.id !== cliente.id);

  test(`[${cliente.id}] Capacitor: sólo navega a ${cliente.dominio}, fondo del cliente, WebView sin depurar`, () => {
    const config = configCapacitor(cliente);
    assert.equal(config.appId, cliente.appId);
    assert.equal(config.appName, cliente.nombre);
    assert.deepEqual(config.server.allowNavigation, [cliente.dominio]);
    assert.equal(config.server.cleartext, false);
    assert.equal(config.android.backgroundColor, cliente.colores.fondo);
    assert.equal(config.android.webContentsDebuggingEnabled, false);
    const texto = JSON.stringify(config);
    for (const otro of ajenos) {
      for (const marca of [otro.dominio, otro.appId, otro.nombre]) assert.ok(!texto.includes(marca), `sin «${marca}» de ${otro.id}`);
    }
  });

  test(`[${cliente.id}] recursos de Android: nombre, colores y acceso directo a SU paquete (y al de depuración)`, () => {
    const valores = valoresXml(cliente);
    assert.match(valores, new RegExp(`<string name="app_name">${cliente.nombre}</string>`));
    assert.ok(valores.includes(`<color name="morphiq_fondo">${cliente.colores.fondo}</color>`));
    assert.ok(valores.includes(`<color name="morphiq_acento">${cliente.colores.acento}</color>`));
    assert.ok(valores.includes(`Diagnóstico de ${cliente.nombreCorto}`));
    assert.ok(valoresDepuracionXml(cliente).includes(`${cliente.nombre} · depuración`));
    assert.ok(atajosXml(cliente).includes(`android:targetPackage="${cliente.appId}"`));
    assert.ok(atajosXml(cliente, `${cliente.appId}.debug`).includes(`android:targetPackage="${cliente.appId}.debug"`));
    for (const otro of ajenos) {
      const todo = [valores, atajosXml(cliente), valoresDepuracionXml(cliente)].join('\n');
      for (const marca of [otro.nombre, otro.appId, otro.colores.fondo, otro.colores.acento]) assert.ok(!todo.includes(marca), `sin «${marca}» de ${otro.id}`);
    }
  });

  test(`[${cliente.id}] el APK y la ficha de actualización llevan el nombre y la versión del cliente`, () => {
    const archivo = nombreDelArchivo(cliente);
    assert.equal(archivo, `${cliente.nombre.normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^A-Za-z0-9]+/g, '-')}-${VERSION.version}.apk`);
    assert.ok(nombreDelArchivoDeDepuracion(cliente).endsWith('-depuracion.apk'));
    const ficha = fichaDeActualizacion(cliente, archivo, 'a'.repeat(64), 'notas');
    assert.deepEqual(Object.keys(ficha).sort(), ['apk', 'notas', 'sha256', 'version', 'versionCode']);
    assert.equal(ficha.apk, archivo);
    assert.equal(ficha.versionCode, VERSION.versionCode);
  });

  test(`[${cliente.id}] preparar deja en android/generado la ficha, el ícono y las pantallas del cliente`, () => {
    const salida = mkdtempSync(join(tmpdir(), 'android-cliente-'));
    try {
      prepararRaiz(cliente.id, { salida });
      const generado = JSON.parse(readFileSync(join(salida, 'android', 'generado', 'cliente.json'), 'utf8'));
      assert.deepEqual([generado.id, generado.appId, generado.dominio, generado.releases.canal], [cliente.id, cliente.appId, cliente.dominio, cliente.releases.canal]);
      assert.ok(existsSync(join(salida, 'android', 'generado', 'icono.png')));
      for (const pantalla of ['index.html', 'diagnostico.html', 'sin-internet.html', 'acerca.html', 'marca.js', 'estilos.css', 'logo.png']) {
        assert.ok(existsSync(join(salida, 'android', 'www', pantalla)), pantalla);
      }
      const marca = readFileSync(join(salida, 'android', 'www', 'marca.js'), 'utf8');
      assert.ok(marca.includes(`"sonda": "https://${cliente.dominio}/"`), 'la sonda de «Sin internet» es del dominio del cliente');
    } finally {
      rmSync(salida, { recursive: true, force: true });
    }
  });
}

test('los guiones de Android no tienen cliente por omisión: hay que decir cuál se prepara, se construye o se prueba', () => {
  const paquete = JSON.parse(leer('package.json'));
  for (const [nombre, comando] of Object.entries(paquete.scripts)) {
    for (const otro of FICHAS) assert.ok(!comando.includes(otro.id), `scripts.${nombre} fija el cliente «${otro.id}»`);
  }
  assert.match(leer('scripts', 'probar.mjs'), /process\.argv\[2\]/);
  for (const otro of FICHAS) assert.ok(!leer('scripts', 'probar.mjs').includes(otro.id), `probar.mjs fija «${otro.id}»`);
});
