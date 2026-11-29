/**
 * H-1 · La salida es por cliente: construir un cliente no borra ni pisa lo de otro.
 * `don-poncho` conserva `salida/`; cualquier otro cliente escribe en `salida-<id>/`.
 * Se corre el guion REAL de construcción con sus bordes simulados (Gradle, `cap sync` y `preparar`).
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { construir, construirDepuracion, mensajeFinal } from '../scripts/construir.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ficha = (id) => JSON.parse(readFileSync(join(RAIZ, 'clientes', `${id}.json`), 'utf8'));
const FIRMA_FALSA = 'a'.repeat(64);

/** Un taller temporal: carpeta de salida, APK «de Gradle» y una firma que existe. */
function taller() {
  const base = mkdtempSync(join(tmpdir(), 'android-salida-'));
  const apkRelease = join(base, 'gradle', 'app-release.apk');
  const apkDepuracion = join(base, 'gradle', 'app-debug.apk');
  mkdirSync(join(base, 'gradle'), { recursive: true });
  const firma = join(base, 'firma.properties');
  writeFileSync(firma, 'storeFile=falsa\n');
  const llamadas = [];
  const dependencias = (id) => ({
    entorno: { MORPHIQ_FIRMA: firma, MORPHIQ_FIRMA_MORPHIQ: firma },
    raizDeSalida: base,
    apkDeGradle: apkRelease,
    apkDeDepuracion: apkDepuracion,
    preparar: () => ({ ...ficha(id), version: '1.0.2', versionCode: 4, firmaSha256: FIRMA_FALSA }),
    correr: (comando, argumentos) => {
      llamadas.push([comando, ...argumentos].join(' '));
      writeFileSync(apkRelease, `release-de-${id}`);
      writeFileSync(apkDepuracion, `debug-de-${id}`);
    },
    huellaDeLaApk: () => [FIRMA_FALSA],
  });
  return { base, firma, dependencias, llamadas, limpiar: () => rmSync(base, { recursive: true, force: true }) };
}

const contenido = (carpeta) => Object.fromEntries(readdirSync(carpeta).map((n) => [n, readFileSync(join(carpeta, n), 'utf8')]));

test('construir morphiq con archivos de don-poncho presentes no los toca; escribe en salida-morphiq/', () => {
  const t = taller();
  try {
    const salidaDp = join(t.base, 'salida');
    mkdirSync(salidaDp, { recursive: true });
    writeFileSync(join(salidaDp, 'POS-Don-Poncho-1.0.1.apk'), 'apk-de-don-poncho');
    writeFileSync(join(salidaDp, 'android.json'), '{"cliente":"don-poncho"}');
    writeFileSync(join(salidaDp, 'HITO-1.txt'), 'notas');
    const antes = contenido(salidaDp);

    const { archivo } = construir('morphiq', t.dependencias('morphiq'));

    assert.deepEqual(contenido(salidaDp), antes, 'salida/ (Don Poncho) quedó idéntica');
    assert.equal(archivo, 'Morphiq-POS-1.0.2.apk');
    assert.deepEqual(readdirSync(join(t.base, 'salida-morphiq')).sort(), ['Morphiq-POS-1.0.2.apk', 'android.json']);
  } finally {
    t.limpiar();
  }
});

test('construir don-poncho con archivos de morphiq presentes no los toca; escribe en salida/', () => {
  const t = taller();
  try {
    const salidaMq = join(t.base, 'salida-morphiq');
    mkdirSync(salidaMq, { recursive: true });
    writeFileSync(join(salidaMq, 'Morphiq-POS-1.0.2.apk'), 'apk-de-morphiq');
    writeFileSync(join(salidaMq, 'android.json'), '{"cliente":"morphiq"}');
    const antes = contenido(salidaMq);

    const { archivo } = construir('don-poncho', t.dependencias('don-poncho'));

    assert.deepEqual(contenido(salidaMq), antes, 'salida-morphiq/ quedó idéntica');
    assert.equal(archivo, 'POS-Don-Poncho-1.0.2.apk');
    assert.deepEqual(readdirSync(join(t.base, 'salida')).sort(), ['POS-Don-Poncho-1.0.2.apk', 'android.json']);
  } finally {
    t.limpiar();
  }
});

test('el borrado previo de cada cliente sólo toca SU carpeta (APK viejas de él sí salen)', () => {
  const t = taller();
  try {
    const salidaMq = join(t.base, 'salida-morphiq');
    mkdirSync(salidaMq, { recursive: true });
    writeFileSync(join(salidaMq, 'Morphiq-POS-1.0.1.apk'), 'vieja');
    writeFileSync(join(salidaMq, 'HITO-9.txt'), 'notas que se conservan');
    construir('morphiq', t.dependencias('morphiq'));
    assert.ok(!existsSync(join(salidaMq, 'Morphiq-POS-1.0.1.apk')), 'la APK vieja de morphiq se renueva');
    assert.ok(existsSync(join(salidaMq, 'HITO-9.txt')), 'las notas se conservan');
  } finally {
    t.limpiar();
  }
});

test('la depuración de morphiq tampoco toca salida/ de don-poncho', () => {
  const t = taller();
  try {
    const salidaDp = join(t.base, 'salida');
    mkdirSync(salidaDp, { recursive: true });
    writeFileSync(join(salidaDp, 'POS-Don-Poncho-1.0.2-depuracion.apk'), 'depuracion-de-dp');
    const antes = contenido(salidaDp);
    const { archivo } = construirDepuracion('morphiq', t.dependencias('morphiq'));
    assert.deepEqual(contenido(salidaDp), antes);
    assert.equal(archivo, 'Morphiq-POS-1.0.2-depuracion.apk');
    assert.ok(existsSync(join(t.base, 'salida-morphiq', archivo)));
  } finally {
    t.limpiar();
  }
});

test('R2-2 · el mensaje final dice la carpeta REAL: salida-<id>/ para morphiq, salida/ (como siempre) para don-poncho', () => {
  const t = taller();
  try {
    const mq = construir('morphiq', t.dependencias('morphiq'));
    const textoMq = mensajeFinal(mq);
    assert.match(textoMq, /Listo: salida-morphiq\/Morphiq-POS-1\.0\.2\.apk/);
    assert.ok(!/Listo: salida\//.test(textoMq), textoMq);
    const dp = construir('don-poncho', t.dependencias('don-poncho'));
    assert.equal(mensajeFinal(dp), `
Listo: salida/${dp.archivo}
sha256: ${dp.sha256}`);
    const depuracion = construirDepuracion('morphiq', t.dependencias('morphiq'));
    assert.match(mensajeFinal(depuracion), /Listo: salida-morphiq\/Morphiq-POS-1\.0\.2-depuracion\.apk/);
  } finally {
    t.limpiar();
  }
});
