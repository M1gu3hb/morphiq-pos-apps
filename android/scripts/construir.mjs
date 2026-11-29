#!/usr/bin/env node
/**
 * CONSTRUYE LA APK FIRMADA DE UN CLIENTE.
 *
 *   MORPHIQ_FIRMA="<ruta>/firma.properties" npm run construir -- don-poncho
 *   MORPHIQ_FIRMA_<ID>="<ruta>/firma.properties" npm run construir -- <cliente>     (p. ej. MORPHIQ_FIRMA_MORPHIQ)
 *
 * 1. Prepara el cliente (`scripts/preparar.mjs`).
 * 2. `npx cap sync android`: copia las pantallas y la configuración a la app nativa.
 * 3. `gradlew assembleRelease`, firmada con el archivo de firma de ESE cliente (ver abajo).
 * 4. Deja en la carpeta del cliente (`salida/` de don-poncho, `salida-<id>/` de los demás): `POS-<cliente>-<version>.apk` y `android.json` (con el sha256 REAL del APK),
 *    el archivo que lee el actualizador de las apps instaladas.
 *
 * Nunca se firma con la llave de depuración: sin la variable de firma no se construye.
 *
 * LA FIRMA ES POR CLIENTE. `don-poncho` lee MORPHIQ_FIRMA, como siempre. Cualquier otro cliente lee
 * MORPHIQ_FIRMA_<ID> (`MORPHIQ_FIRMA_MORPHIQ`) y MORPHIQ_FIRMA a secas NO se acepta para él: una terminal con la
 * llave de un cliente no firma la app de otro. Además la ficha declara la huella SHA-256 PÚBLICA del certificado
 * (`firmaSha256`) y, antes de copiar nada a la carpeta de salida, se compara con la de la APK firmada
 * (`apksigner verify --print-certs`). Para un cliente nuevo la huella es obligatoria en el release.
 *
 * VARIANTE DE DEPURACIÓN (sólo para Miguel): `node scripts/construir.mjs <cliente> --depuracion`
 * (`npm run construir:depuracion`) corre `assembleDebug` y deja `POS-<cliente>-<version>-depuracion.apk`
 * en la carpeta del cliente. No pide la firma, NO toca el APK bueno ni escribe `android.json` (el canal de
 * actualización jamás debe apuntar a ella) y su nombre dice «depuracion» para que no se confunda.
 * Nunca se sube al canal ni se instala al personal.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preparar as prepararCliente } from './preparar.mjs';

const { carpetaDeSalida, esHistorico, variableDeFirma } = createRequire(import.meta.url)('../../compartido/salida.cjs');

const AQUI = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROYECTO = join(AQUI, 'android');
const RAIZ_DE_SALIDA = AQUI;
const APK_DE_GRADLE = join(PROYECTO, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const APK_DE_DEPURACION = join(PROYECTO, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
/** El nombre de la APK de depuración termina SIEMPRE así: es lo que la distingue de la buena en `salida/`. */
export const SUFIJO_DE_ARCHIVO_DEPURACION = '-depuracion.apk';
const ES_WINDOWS = process.platform === 'win32';

export function nombreDelArchivo(cliente) {
  const base = cliente.nombre.normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${base}-${cliente.version}.apk`;
}

/** `POS-Don-Poncho-1.0.1-depuracion.apk`: el nombre de la APK de depuración. */
export function nombreDelArchivoDeDepuracion(cliente) {
  return nombreDelArchivo(cliente).replace(/.apk$/, SUFIJO_DE_ARCHIVO_DEPURACION);
}

export function fichaDeActualizacion(cliente, archivo, sha256, notas) {
  return { versionCode: cliente.versionCode, version: cliente.version, apk: archivo, sha256, notas };
}

function correr(comando, argumentos, cwd, entorno) {
  const resultado = spawnSync(comando, argumentos, { cwd, stdio: 'inherit', env: entorno, shell: ES_WINDOWS });
  if (resultado.status !== 0) {
    throw new Error(`Falló «${comando} ${argumentos.join(' ')}» (código ${resultado.status ?? resultado.signal}).`);
  }
}

function entornoDeAndroid(base = process.env) {
  const entorno = { ...base };
  if (!entorno.ANDROID_HOME && !entorno.ANDROID_SDK_ROOT) {
    const local = process.env.LOCALAPPDATA;
    if (local) entorno.ANDROID_HOME = join(local, 'Android', 'Sdk');
  }
  return entorno;
}

/** Quita los dos puntos y las mayúsculas: `AB:12` y `ab12` son la misma huella. */
const normalizarHuella = (huella) => String(huella).replace(/[^0-9a-fA-F]/g, '').toLowerCase();

/** Las huellas SHA-256 de los certificados que `apksigner verify --print-certs` imprime (una por firmante). */
export function huellasDeApksigner(texto) {
  return [...String(texto).matchAll(/certificate SHA-256 digest:\s*([0-9a-fA-F:]+)/g)].map((m) => normalizarHuella(m[1]));
}

/** `apksigner` de la `build-tools` más nueva del SDK de Android. */
export function rutaDeApksigner(entorno = process.env) {
  const sdk = entorno.ANDROID_HOME || entorno.ANDROID_SDK_ROOT || (entorno.LOCALAPPDATA ? join(entorno.LOCALAPPDATA, 'Android', 'Sdk') : '');
  const nombre = ES_WINDOWS ? 'apksigner.bat' : 'apksigner';
  const carpeta = join(sdk, 'build-tools');
  const versiones = existsSync(carpeta) ? readdirSync(carpeta).filter((v) => existsSync(join(carpeta, v, nombre))) : [];
  if (versiones.length === 0) throw new Error('No se encontró «apksigner» en las build-tools del SDK de Android (ANDROID_HOME): sin él no se puede comprobar la huella de la firma.');
  versiones.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return join(carpeta, versiones[versiones.length - 1], nombre);
}

/** Las huellas del certificado con que quedó firmada la APK. */
function huellasDeLaApk(apk, entorno) {
  const ruta = rutaDeApksigner(entorno);
  const comillas = (t) => (ES_WINDOWS ? `"${t}"` : t);
  const resultado = spawnSync(comillas(ruta), ['verify', '--print-certs', comillas(apk)], { encoding: 'utf8', shell: ES_WINDOWS });
  if (resultado.status !== 0) throw new Error(`apksigner no pudo verificar la APK (código ${resultado.status ?? resultado.signal}).`);
  return huellasDeApksigner(resultado.stdout);
}

/** El archivo de firma de ESTE cliente: `MORPHIQ_FIRMA` (don-poncho) o `MORPHIQ_FIRMA_<ID>` (los demás). */
function archivoDeFirma(id, entorno) {
  const variable = variableDeFirma(id);
  const firma = entorno[variable];
  if (!firma) {
    const aviso = esHistorico(id) ? '' : ` (MORPHIQ_FIRMA a secas no vale para «${id}»: así una terminal con la llave de otro cliente no firma esta app)`;
    throw new Error(`Falta la variable de entorno ${variable} con la ruta de firma.properties de «${id}»${aviso}. Sin ella no se compila el release.`);
  }
  if (!existsSync(firma)) throw new Error(`${variable} apunta a un archivo que no existe.`);
  return firma;
}

/** Un cliente nuevo no construye el release sin la huella declarada; don-poncho sólo la compara si la declara. */
function exigirHuellaDeclarada(id, cliente) {
  const declarada = cliente.firmaSha256 ? normalizarHuella(cliente.firmaSha256) : '';
  if (declarada === '' && !esHistorico(id)) {
    throw new Error('falta `firmaSha256` en la ficha: la dirección la escribe al crear la llave (clientes/' + id + '.json). Sin ella no se construye el release; la depuración sí.');
  }
  return declarada;
}

/** Compara la huella declarada con la de la APK firmada; si no se puede fiar, falla. Nada se copió aún. */
function comprobarHuella(id, declarada, huellas) {
  if (declarada === '') return;
  if (huellas.length !== 1) throw new Error(`apksigner dio ${huellas.length} huellas de firmante y se esperaba una: no se publica «${id}».`);
  if (huellas[0] !== declarada) {
    throw new Error(`La huella del certificado de la APK (${huellas[0]}) no coincide con la de la ficha de «${id}» (${declarada}): se firmó con otra llave. No se publica.`);
  }
}

/** Lo que se inyecta en las dos construcciones: en producción son los de siempre; las pruebas los simulan. */
function dependenciasPorOmision(sobre = {}) {
  return {
    entorno: process.env,
    raizDeSalida: RAIZ_DE_SALIDA,
    apkDeGradle: APK_DE_GRADLE,
    apkDeDepuracion: APK_DE_DEPURACION,
    preparar: prepararCliente,
    correr,
    huellaDeLaApk: huellasDeLaApk,
    ...sobre,
  };
}

/** Sólo la APK de depuración: no necesita firma, no toca la buena ni `android.json`. */
export function construirDepuracion(id, sobre = {}) {
  const d = dependenciasPorOmision(sobre);
  const cliente = d.preparar(id);
  const entorno = entornoDeAndroid(d.entorno);
  d.correr('npx', ['cap', 'sync', 'android'], AQUI, entorno);
  const gradlew = ES_WINDOWS ? `"${join(PROYECTO, 'gradlew.bat')}"` : join(PROYECTO, 'gradlew');
  d.correr(gradlew, ['assembleDebug', '--console=plain'], PROYECTO, entorno);
  if (!existsSync(d.apkDeDepuracion)) throw new Error('Gradle terminó pero no dejó el APK de depuración.');

  // Cada cliente tiene su carpeta: borrar aquí nunca toca lo de otro.
  const salida = join(d.raizDeSalida, carpetaDeSalida(id));
  mkdirSync(salida, { recursive: true });
  for (const anterior of readdirSync(salida)) {
    if (anterior.endsWith(SUFIJO_DE_ARCHIVO_DEPURACION)) rmSync(join(salida, anterior), { force: true });
  }
  const archivo = nombreDelArchivoDeDepuracion(cliente);
  copyFileSync(d.apkDeDepuracion, join(salida, archivo));
  return { archivo, salida, sha256: createHash('sha256').update(readFileSync(join(salida, archivo))).digest('hex') };
}

export function construir(id, sobre = {}) {
  const d = dependenciasPorOmision(sobre);
  const firma = archivoDeFirma(id, d.entorno);

  const cliente = d.preparar(id);
  const declarada = exigirHuellaDeclarada(id, cliente);
  // Gradle sólo conoce MORPHIQ_FIRMA: aquí recibe la llave de ESTE cliente, nunca la de otro.
  const entorno = { ...entornoDeAndroid(d.entorno), MORPHIQ_FIRMA: firma };
  d.correr('npx', ['cap', 'sync', 'android'], AQUI, entorno);
  const gradlew = ES_WINDOWS ? `"${join(PROYECTO, 'gradlew.bat')}"` : join(PROYECTO, 'gradlew');
  d.correr(gradlew, ['assembleRelease', '--console=plain'], PROYECTO, entorno);
  if (!existsSync(d.apkDeGradle)) throw new Error('Gradle terminó pero no dejó el APK del release.');
  if (declarada !== '') comprobarHuella(id, declarada, d.huellaDeLaApk(d.apkDeGradle, entorno));

  // Sólo se renuevan el APK y android.json DE ESTE CLIENTE: las notas de los hitos (HITO-*.txt) se conservan
  // y lo de los demás clientes vive en su propia carpeta, que aquí ni se mira.
  const salida = join(d.raizDeSalida, carpetaDeSalida(id));
  mkdirSync(salida, { recursive: true });
  for (const anterior of readdirSync(salida)) {
    // La de depuración (si hay) también sale: la carpeta queda sólo con lo que se publica.
    if (anterior.endsWith('.apk') || anterior === 'android.json') rmSync(join(salida, anterior), { force: true });
  }
  const archivo = nombreDelArchivo(cliente);
  copyFileSync(d.apkDeGradle, join(salida, archivo));
  const sha256 = createHash('sha256').update(readFileSync(join(salida, archivo))).digest('hex');
  const notas = d.entorno.MORPHIQ_NOTAS || `Versión ${cliente.version}`;
  writeFileSync(join(salida, 'android.json'), `${JSON.stringify(fichaDeActualizacion(cliente, archivo, sha256, notas), null, 2)}
`);
  return { archivo, salida, sha256 };
}

/** Lo que la CLI imprime al terminar: la carpeta REAL donde quedó el archivo (la de ese cliente). */
export function mensajeFinal({ archivo, salida, sha256 }) {
  return `\nListo: ${basename(salida)}/${archivo}\nsha256: ${sha256}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argumentos = process.argv.slice(2);
  const id = argumentos.find((a) => !a.startsWith('--'));
  const depuracion = argumentos.includes('--depuracion');
  if (!id) {
    console.error('Uso: node scripts/construir.mjs <cliente> [--depuracion]   (el cliente se dice siempre: no hay uno por omisión)');
    process.exit(2);
  }
  try {
    console.log(mensajeFinal(depuracion ? construirDepuracion(id) : construir(id)));
    if (depuracion) console.log('Es la variante de DEPURACIÓN: no se sube al canal ni se instala al personal.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
