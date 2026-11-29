#!/usr/bin/env node
/**
 * CONSTRUYE LA PÁGINA DE UN CLIENTE SIN TOCAR GITHUB: levanta un GitHub falso (la versión 1.0.0 del cliente,
 * «la de la construcción»), corre `construir.mjs` contra él y lo apaga. Es lo que se hace antes de
 * `npm run e2e` y para probar la construcción sin que exista todavía el canal del cliente.
 *
 *   CLIENTE=morphiq node herramientas/construir-local.mjs
 *
 * Lo que sale es una página de PRUEBA (los enlaces apuntan a 127.0.0.1): no se despliega. Para Vercel se usa
 * `npm run build` (con el canal real ya publicado).
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerFicha } from '../src/cliente.mjs';
import { iniciarGithubFalso } from './github-falso.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ_DESCARGAS = join(AQUI, '..');
const id = process.env.CLIENTE;
if (!id) {
  console.error('Falta la variable CLIENTE (el id de clientes/<id>.json).');
  process.exit(1);
}
const github = await iniciarGithubFalso(Number(process.env.PUERTO_DE_CONSTRUCCION ?? 3213), { ficha: leerFicha(join(RAIZ_DESCARGAS, '..'), id), version: '1.0.0' });
const codigo = await new Promise((listo) => {
  const hijo = spawn(process.execPath, [join(RAIZ_DESCARGAS, 'construir.mjs')], {
    cwd: RAIZ_DESCARGAS,
    stdio: 'inherit',
    env: { ...process.env, DESCARGAS_GITHUB: github.url, DESCARGAS_GITHUB_API: github.url },
  });
  hijo.on('close', listo);
});
github.cerrar();
process.exit(codigo ?? 1);
