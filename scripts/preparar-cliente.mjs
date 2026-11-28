#!/usr/bin/env node
/**
 * PREPARA UN CLIENTE: de `clientes/<id>.json` y `compartido/` salen las carpetas `generado/` de
 * cada app. Lo que cambia por cliente (nombre, ícono, URL, dominio, colores) entra SÓLO por aquí:
 * nada de un cliente está escrito en el código compartido.
 *
 *   node scripts/preparar-cliente.mjs <cliente>      (don-poncho, morphiq…)
 *
 * Deja:
 *   electron/generado/cliente.json   la ficha del cliente + `version` y `versionCode`
 *   electron/generado/icono.png      el ícono de 512 px
 *   electron/generado/pantallas/     Diagnóstico, Sin internet y Acerca de + `marca.js`
 *   android/generado/cliente.json    lo mismo
 *   android/generado/icono.png
 *   android/www/                     las pantallas + `marca.js` + `index.html` (webDir de Capacitor)
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarFicha } from '../compartido/ficha.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));

/** La validación es la de `compartido/ficha.mjs`, la misma de la página de descargas. */
export const validarCliente = validarFicha;

/**
 * Tintes de respaldo de las pantallas, para navegadores sin `color-mix` (p. ej. Chromium < 111 de los
 * Windows 7/8): grises neutros de un fondo oscuro. Los navegadores nuevos los reemplazan por una mezcla
 * de los colores del cliente (ver `estilos.css`).
 */
const TINTES_DE_RESPALDO = Object.freeze({ tenue: '#a9a59d', linea: '#3a3936', tarjeta: '#21211f' });

export function marcaJs(cliente, version) {
  const marca = {
    id: cliente.id,
    nombre: cliente.nombre,
    nombreCorto: cliente.nombreCorto,
    colores: cliente.colores,
    firma: cliente.firma,
    version: version.version,
    // A dónde pregunta «Sin internet» para saber si ya volvió la red.
    sonda: `${new URL(cliente.url).origin}/`,
  };
  return `window.MARCA = Object.freeze(${JSON.stringify(marca, null, 2)});\n`;
}

/** Llena los marcadores `{{…}}` de `estilos.css` con los colores del cliente. */
export function estilosDelCliente(plantilla, cliente) {
  const valores = { ...TINTES_DE_RESPALDO, ...cliente.colores };
  return plantilla.replace(/\{\{(\w+)\}\}/g, (marcador, nombre) => {
    if (valores[nombre] === undefined) throw new Error(`estilos.css pide «${nombre}» y el cliente no lo trae`);
    return valores[nombre];
  });
}

/**
 * @param {string} id
 * @param {{ raizDeClientes?: string, salida?: string }} [opciones]
 *   `raizDeClientes`: de dónde se leen `clientes/`, `compartido/` y `version.json`.
 *   `salida`: dónde se escribe `electron/generado`, `android/generado` y `android/www` (para probar sin ensuciar el repo).
 */
export function preparar(id, { raizDeClientes = RAIZ, salida = RAIZ } = {}) {
  const ficha = join(raizDeClientes, 'clientes', `${id}.json`);
  if (!existsSync(ficha)) throw new Error(`No existe clientes/${id}.json`);
  const cliente = leerJson(ficha);
  const errores = validarFicha(cliente, { idEsperado: id });
  if (errores.length > 0) throw new Error(`clientes/${id}.json: ${errores.join('; ')}`);

  const version = leerJson(join(RAIZ, 'version.json'));
  const completo = { ...cliente, version: version.version, versionCode: version.versionCode };
  const icono = join(raizDeClientes, 'clientes', cliente.icono);
  const logo = join(raizDeClientes, 'clientes', cliente.logo);
  const pantallas = join(RAIZ, 'compartido', 'pantallas');
  const estilos = estilosDelCliente(readFileSync(join(pantallas, 'estilos.css'), 'utf8'), cliente);

  const destinos = [
    { generado: join(salida, 'electron', 'generado'), paginas: join(salida, 'electron', 'generado', 'pantallas') },
    { generado: join(salida, 'android', 'generado'), paginas: join(salida, 'android', 'www') },
  ];
  for (const { generado, paginas } of destinos) {
    rmSync(generado, { recursive: true, force: true });
    rmSync(paginas, { recursive: true, force: true });
    mkdirSync(generado, { recursive: true });
    mkdirSync(paginas, { recursive: true });
    writeFileSync(join(generado, 'cliente.json'), `${JSON.stringify(completo, null, 2)}\n`);
    cpSync(icono, join(generado, 'icono.png'));
    cpSync(pantallas, paginas, { recursive: true });
    writeFileSync(join(paginas, 'estilos.css'), estilos);
    cpSync(icono, join(paginas, 'icono.png'));
    cpSync(logo, join(paginas, 'logo.png'));
    writeFileSync(join(paginas, 'marca.js'), marcaJs(cliente, version));
  }
  // Capacitor exige un `index.html` en su webDir aunque la app cargue la URL de producción.
  cpSync(join(salida, 'android', 'www', 'sin-internet.html'), join(salida, 'android', 'www', 'index.html'));
  return completo;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const id = process.argv[2];
  if (!id) {
    console.error('Uso: node scripts/preparar-cliente.mjs <cliente>');
    process.exit(2);
  }
  try {
    const cliente = preparar(id);
    console.log(`Listo: ${cliente.nombre} ${cliente.version} (${cliente.dominio})`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
