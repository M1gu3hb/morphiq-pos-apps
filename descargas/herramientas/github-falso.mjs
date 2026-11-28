#!/usr/bin/env node
/**
 * UN GITHUB DE MENTIRA para las pruebas: el canal y un release de UN cliente con una versión que no existe
 * en el de verdad (por omisión la 9.9.9), para comprobar que la página ofrece la nueva sin desplegar nada y
 * para construir la página sin tocar GitHub.
 *
 *   CLIENTE=morphiq PUERTO=3211 node herramientas/github-falso.mjs
 *
 * Los nombres (canal, etiqueta, instaladores) salen de `clientes/<id>.json`; no hay un cliente por omisión.
 */
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerFicha, nombresDeArchivo } from '../src/cliente.mjs';

export const VERSION_FALSA = '9.9.9';
const HUELLA_EXE = 'a'.repeat(64);
const HUELLA_APK = 'b'.repeat(64);
const RAIZ_REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * @param {number} puerto
 * @param {{ ficha: object, version?: string }} opciones `ficha`: la de `clientes/<id>.json`.
 */
export function iniciarGithubFalso(puerto = 0, { ficha, version = VERSION_FALSA } = {}) {
  if (!ficha) throw new Error('El GitHub falso es de un cliente: falta la ficha.');
  const repo = ficha.releases.repo;
  const { windows: exe, android: apk } = nombresDeArchivo(ficha, version);
  const tamanos = { [exe]: 125829120, [apk]: 3355443 };
  const release = `/${repo}/releases/download/${ficha.id}-v${version}`;
  const canal = `/${repo}/releases/download/${ficha.releases.canal}`;
  const textos = {
    [`${canal}/latest.yml`]: [
      `version: ${version}`,
      'files:',
      `  - url: ${exe}`,
      '    sha512: no-importa',
      `    size: ${tamanos[exe]}`,
      `path: ${exe}`,
      'sha512: no-importa',
      "releaseDate: '2027-01-20T18:00:00.000Z'",
      '',
    ].join('\n'),
    [`${canal}/android.json`]: JSON.stringify({ versionCode: 99, version, apk, sha256: HUELLA_APK }),
    [`${release}/SHA256SUMS.txt`]: `${HUELLA_EXE} *${exe}\n${HUELLA_APK} *${apk}\n`,
  };

  const servidor = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://local');
    if (textos[pathname] !== undefined) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(textos[pathname]);
      return;
    }
    const archivo = pathname.startsWith(`${release}/`) ? pathname.slice(release.length + 1) : null;
    if (archivo && tamanos[archivo]) {
      // HEAD dice el tamaño «real»; GET entrega un archivo diminuto (las pruebas sólo ven que baje).
      const contenido = Buffer.from(`archivo de prueba ${archivo}\n`);
      res.writeHead(200, {
        'Content-Length': req.method === 'HEAD' ? tamanos[archivo] : contenido.length,
        'Last-Modified': 'Wed, 20 Jan 2027 18:05:00 GMT',
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename=${archivo}`,
      });
      res.end(req.method === 'HEAD' ? undefined : contenido);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });
  return new Promise((resolver) => {
    servidor.listen(puerto, '127.0.0.1', () => {
      resolver({
        url: `http://127.0.0.1:${servidor.address().port}`,
        /** La URL del canal, la que llevan `latest.yml` y `android.json` (para que una prueba espere a que esté arriba). */
        urlDelCanal: `http://127.0.0.1:${servidor.address().port}${canal}/latest.yml`,
        cerrar: () => servidor.close(),
      });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const id = process.env.CLIENTE;
  if (!id) throw new Error('Falta la variable CLIENTE (el id de clientes/<id>.json).');
  const { url } = await iniciarGithubFalso(Number(process.env.PUERTO ?? 3211), { ficha: leerFicha(RAIZ_REPO, id), version: process.env.VERSION_FALSA ?? VERSION_FALSA });
  console.log(`GitHub falso de ${id} en ${url}`);
}
