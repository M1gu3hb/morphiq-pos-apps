import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerFicha, nombresDeArchivo } from '../src/cliente.mjs';

/**
 * El cliente de la corrida: `CLIENTE=<id> npm run e2e` (el mismo de `npm run build:local`). No hay uno por
 * omisión: lo que la página debe decir (nombre, tag, instaladores) sale de su ficha.
 */
const RAIZ_REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const id = process.env.CLIENTE;
if (!id) throw new Error('Falta la variable CLIENTE (el id de clientes/<id>.json) para correr las pruebas e2e.');

export const FICHA = leerFicha(RAIZ_REPO, id);
export const PREFIJO = `${FICHA.id}-v`;
export const REPO = FICHA.releases.repo;
export const POS = new URL(FICHA.url);
/** Los nombres de los instaladores de la versión `version`. */
export const instaladores = (version) => nombresDeArchivo(FICHA, version);
const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const enExpresion = escapar;
