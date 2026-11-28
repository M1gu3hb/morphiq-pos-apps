/**
 * H-2 · La firma es por cliente.
 *  - `don-poncho` sigue leyendo MORPHIQ_FIRMA exactamente como hoy.
 *  - Cualquier otro cliente lee MORPHIQ_FIRMA_<ID> y MORPHIQ_FIRMA a secas NO se acepta para él.
 *  - La ficha puede declarar la huella SHA-256 PÚBLICA del certificado esperado (`firmaSha256`; `firma` ya es el
 *    texto del copyright); se compara con la de la APK firmada (`apksigner verify --print-certs`) ANTES de
 *    copiar nada a la carpeta de salida. Para un cliente nuevo es obligatoria en el release.
 * Todo con un `apksigner` simulado: no se firma nada de verdad.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { construir, construirDepuracion, huellasDeApksigner, rutaDeApksigner } from '../scripts/construir.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ficha = (id) => JSON.parse(readFileSync(join(RAIZ, 'clientes', `${id}.json`), 'utf8'));
const HUELLA = 'ab12'.repeat(16);
const OTRA = 'cd34'.repeat(16);

const SALIDA_DE_APKSIGNER = (hex) => `Signer #1 certificate DN: CN=Prueba\nSigner #1 certificate SHA-256 digest: ${hex}\nSigner #1 certificate SHA-1 digest: 0000\n`;

/** Un taller temporal con un `apksigner` simulado que contesta la huella que se le diga. */
function taller({ declarada, firmada = HUELLA, entorno }) {
  const base = mkdtempSync(join(tmpdir(), 'android-firma-'));
  mkdirSync(join(base, 'gradle'), { recursive: true });
  const apk = join(base, 'gradle', 'app-release.apk');
  const archivoFirma = join(base, 'firma.properties');
  writeFileSync(archivoFirma, 'storeFile=falsa\n');
  const registro = { correr: [], gradleVio: null };
  const dependencias = (id) => ({
    entorno: entorno(archivoFirma),
    raizDeSalida: base,
    apkDeGradle: apk,
    apkDeDepuracion: join(base, 'gradle', 'app-debug.apk'),
    preparar: () => ({ ...ficha(id), version: '1.0.2', versionCode: 4, ...(declarada === undefined ? {} : { firmaSha256: declarada }) }),
    correr: (comando, argumentos, _cwd, env) => {
      registro.correr.push(`${comando} ${argumentos.join(' ')}`);
      if (argumentos.includes('assembleRelease')) registro.gradleVio = env.MORPHIQ_FIRMA;
      writeFileSync(apk, 'apk-firmada');
      writeFileSync(join(base, 'gradle', 'app-debug.apk'), 'apk-de-depuracion');
    },
    huellaDeLaApk: () => huellasDeApksigner(SALIDA_DE_APKSIGNER(firmada)),
  });
  return { base, archivoFirma, registro, dependencias, limpiar: () => rmSync(base, { recursive: true, force: true }) };
}

test('apksigner: se lee la huella SHA-256 del certificado (sin dos puntos, en minúsculas)', () => {
  assert.deepEqual(huellasDeApksigner(SALIDA_DE_APKSIGNER('AB:12'.repeat(1))), ['ab12']);
  assert.deepEqual(huellasDeApksigner('sin huellas'), []);
});

test('don-poncho sigue firmando con MORPHIQ_FIRMA, como hoy, y no necesita huella declarada', () => {
  const t = taller({ entorno: (f) => ({ MORPHIQ_FIRMA: f }) });
  try {
    const { archivo } = construir('don-poncho', t.dependencias('don-poncho'));
    assert.equal(archivo, 'POS-Don-Poncho-1.0.2.apk');
    assert.equal(t.registro.gradleVio, t.archivoFirma);
  } finally {
    t.limpiar();
  }
});

test('don-poncho: si la ficha declara huella y no coincide, no se publica', () => {
  const t = taller({ declarada: HUELLA, firmada: OTRA, entorno: (f) => ({ MORPHIQ_FIRMA: f }) });
  try {
    assert.throws(() => construir('don-poncho', t.dependencias('don-poncho')), /no coincide/);
    assert.ok(!existsSync(join(t.base, 'salida')), 'no se copió nada a la salida');
  } finally {
    t.limpiar();
  }
});

test('un cliente nuevo NO acepta MORPHIQ_FIRMA a secas: falla diciendo cuál variable poner', () => {
  const t = taller({ declarada: HUELLA, entorno: (f) => ({ MORPHIQ_FIRMA: f }) });
  try {
    assert.throws(() => construir('morphiq', t.dependencias('morphiq')), /MORPHIQ_FIRMA_MORPHIQ/);
    assert.deepEqual(t.registro.correr, [], 'ni siquiera se empezó a construir');
  } finally {
    t.limpiar();
  }
});

test('un cliente nuevo firma con MORPHIQ_FIRMA_<ID>: Gradle recibe ESA llave aunque haya otra en la terminal', () => {
  const t = taller({
    declarada: HUELLA,
    entorno: (f) => ({ MORPHIQ_FIRMA: '/llave/de/otro/cliente.properties', MORPHIQ_FIRMA_MORPHIQ: f }),
  });
  try {
    construir('morphiq', t.dependencias('morphiq'));
    assert.equal(t.registro.gradleVio, t.archivoFirma);
  } finally {
    t.limpiar();
  }
});

test('un cliente nuevo sin huella declarada se niega a construir el release; la depuración sí construye', () => {
  for (const declarada of [undefined, '']) {
    const t = taller({ declarada, entorno: (f) => ({ MORPHIQ_FIRMA_MORPHIQ: f }) });
    try {
      assert.throws(() => construir('morphiq', t.dependencias('morphiq')), /falta `firmaSha256` en la ficha: la dirección la escribe al crear la llave/);
      assert.ok(!t.registro.correr.some((c) => c.includes('assembleRelease')), 'Gradle no se llamó');
      assert.ok(!existsSync(join(t.base, 'salida-morphiq')), 'no se creó la carpeta de salida');
      const dep = construirDepuracion('morphiq', t.dependencias('morphiq'));
      assert.equal(dep.archivo, 'Morphiq-POS-1.0.2-depuracion.apk');
    } finally {
      t.limpiar();
    }
  }
});

test('la huella de la APK firmada no coincide con la de la ficha: falla y NO deja nada en la salida', () => {
  const t = taller({ declarada: HUELLA, firmada: OTRA, entorno: (f) => ({ MORPHIQ_FIRMA_MORPHIQ: f }) });
  try {
    assert.throws(() => construir('morphiq', t.dependencias('morphiq')), /no coincide/);
    assert.ok(!existsSync(join(t.base, 'salida-morphiq')), 'no se copió nada a la salida');
  } finally {
    t.limpiar();
  }
});

test('la huella coincide (mayúsculas o con dos puntos en la ficha): se publica en salida-morphiq/', () => {
  const conPuntos = HUELLA.toUpperCase().match(/../g).join(':');
  for (const declarada of [HUELLA, HUELLA.toUpperCase(), conPuntos]) {
    const t = taller({ declarada, entorno: (f) => ({ MORPHIQ_FIRMA_MORPHIQ: f }) });
    try {
      construir('morphiq', t.dependencias('morphiq'));
      assert.deepEqual(readdirSync(join(t.base, 'salida-morphiq')).sort(), ['Morphiq-POS-1.0.2.apk', 'android.json']);
    } finally {
      t.limpiar();
    }
  }
});

test('si apksigner no da ninguna huella (o da dos), no se confía: falla', () => {
  for (const huellas of [[], [HUELLA, OTRA]]) {
    const t = taller({ declarada: HUELLA, entorno: (f) => ({ MORPHIQ_FIRMA_MORPHIQ: f }) });
    try {
      assert.throws(() => construir('morphiq', { ...t.dependencias('morphiq'), huellaDeLaApk: () => huellas }), /huella|firmante/i);
      assert.ok(!existsSync(join(t.base, 'salida-morphiq')));
    } finally {
      t.limpiar();
    }
  }
});

test('apksigner se busca en el SDK (la build-tools más nueva) y, sin él, se dice claro', () => {
  const sdk = mkdtempSync(join(tmpdir(), 'sdk-falso-'));
  try {
    assert.throws(() => rutaDeApksigner({ ANDROID_HOME: sdk }), /apksigner/);
    for (const v of ['33.0.2', '34.0.0', '9.0.0']) {
      mkdirSync(join(sdk, 'build-tools', v), { recursive: true });
      writeFileSync(join(sdk, 'build-tools', v, process.platform === 'win32' ? 'apksigner.bat' : 'apksigner'), '');
    }
    assert.match(rutaDeApksigner({ ANDROID_HOME: sdk }).replaceAll('\\', '/'), /build-tools\/34\.0\.0\/apksigner/);
  } finally {
    rmSync(sdk, { recursive: true, force: true });
  }
});
