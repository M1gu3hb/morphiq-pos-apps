/**
 * LA VALIDACIÓN DE LA FICHA DEL CLIENTE (`clientes/<id>.json`): una sola, compartida por
 * `scripts/preparar-cliente.mjs` (y con él Electron y Android) y por la página de descargas.
 * Quien lea una ficha la valida AQUÍ; ninguna otra carpeta tiene su propia versión.
 *
 * `validarFicha(ficha, { idEsperado })` devuelve la lista de errores (vacía si es válida). Con `idEsperado`
 * (el nombre del archivo sin `.json`) exige que el `id` de la ficha sea ese.
 */

/** Los campos que toda ficha trae. `firmaSha256` es opcional (ver abajo). */
export const CAMPOS = ['id', 'nombre', 'nombreCorto', 'appId', 'url', 'dominio', 'colores', 'icono', 'logo', 'releases', 'firma'];

export const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ETIQUETA = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
/** Un paquete de Android: segmentos que empiezan con letra, separados por puntos (al menos dos). */
const APP_ID = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/;
/** Un host exacto: etiquetas de letras, números y guiones, sin punto final, sin comodines ni rutas. */
const HOST = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
/** La huella SHA-256 pública del certificado: 64 dígitos hexadecimales (con o sin dos puntos). */
const HUELLA = /^(?:[0-9a-fA-F]{2}:?){31}[0-9a-fA-F]{2}$/;
const SEGMENTO = /^[A-Za-z0-9_.-]+$/;

/** Lo que Windows no deja en el nombre de una carpeta, y los nombres que reserva. */
const CARACTERES_PROHIBIDOS = /[<>:"/\\|?*\u0000-\u001f]/;
const RESERVADOS = /^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$/i;
const NOMBRE_MAX = 60;

/** El nombre del cliente también es la carpeta de `Documentos` donde guarda sus cortes (Windows). */
function motivoDelNombre(nombre) {
  if (typeof nombre !== 'string' || nombre.trim() === '') return 'falta el «nombre»';
  if (nombre !== nombre.trim() || nombre.endsWith('.')) return '«nombre» no puede empezar ni terminar en espacio, ni terminar en punto (es una carpeta de Windows)';
  if (nombre.length > NOMBRE_MAX) return `«nombre» pasa de ${NOMBRE_MAX} caracteres`;
  if (CARACTERES_PROHIBIDOS.test(nombre)) return '«nombre» lleva un carácter que Windows no deja en una carpeta';
  if (RESERVADOS.test(nombre)) return '«nombre» es un nombre que Windows reserva';
  return null;
}

/** `<id>/algo.png`: un .png DENTRO de `clientes/<id>/`, sin `..` ni rutas absolutas. */
function rutaDentroDeLaCarpeta(ruta, id) {
  if (typeof ruta !== 'string' || !ruta.endsWith('.png')) return false;
  const partes = ruta.split('/');
  return partes.length >= 2 && partes[0] === id && partes.every((p) => SEGMENTO.test(p) && p !== '.' && p !== '..');
}

export function validarFicha(ficha, { idEsperado } = {}) {
  const errores = [];
  const exigir = (condicion, mensaje) => {
    if (!condicion) errores.push(mensaje);
  };
  if (typeof ficha !== 'object' || ficha === null || Array.isArray(ficha)) return ['la ficha no es un objeto'];
  for (const campo of CAMPOS) exigir(ficha[campo] !== undefined, `falta «${campo}»`);

  exigir(ID.test(ficha.id ?? ''), '«id» debe ser minúsculas, números y guiones');
  if (idEsperado !== undefined) exigir(ficha.id === idEsperado, `el «id» de la ficha (${ficha.id}) no es «${idEsperado}» (el nombre del archivo)`);
  const motivo = ficha.nombre === undefined ? null : motivoDelNombre(ficha.nombre);
  if (motivo) errores.push(motivo);
  exigir(typeof ficha.firma === 'string' && ficha.firma.trim() !== '', 'falta «firma»');
  for (const color of ['fondo', 'texto', 'acento']) {
    exigir(COLOR.test(ficha.colores?.[color] ?? ''), `«colores.${color}» debe ser #rrggbb`);
  }
  exigir(rutaDentroDeLaCarpeta(ficha.logo, ficha.id), '«logo» debe ser un .png dentro de clientes/<id>/');
  exigir(rutaDentroDeLaCarpeta(ficha.icono, ficha.id), '«icono» debe ser un .png dentro de clientes/<id>/');
  exigir(REPO.test(ficha.releases?.repo ?? ''), '«releases.repo» debe ser «dueño/repo»');
  exigir(ETIQUETA.test(ficha.releases?.canal ?? ''), '«releases.canal» no es una etiqueta válida');
  exigir(typeof ficha.appId === 'string' && APP_ID.test(ficha.appId), '«appId» no es válido');

  let url = null;
  try {
    url = new URL(ficha.url);
  } catch {
    errores.push('«url» no es una URL');
  }
  if (url) {
    exigir(url.protocol === 'https:', '«url» debe ser https');
    exigir(url.hostname === ficha.dominio, '«url» no es del «dominio» permitido');
  }
  exigir(typeof ficha.dominio === 'string' && HOST.test(ficha.dominio), '«dominio» debe ser un host exacto (sin comodines, rutas, puerto ni punto final)');

  if (ficha.firmaSha256 !== undefined) {
    exigir(ficha.firmaSha256 === '' || (typeof ficha.firmaSha256 === 'string' && HUELLA.test(ficha.firmaSha256)), '«firmaSha256» debe estar vacía o ser la huella SHA-256 (64 dígitos hexadecimales)');
  }
  return errores;
}
