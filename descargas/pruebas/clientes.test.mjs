import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { crearApp } from '../src/app.mjs';
import { datosDePagina, leerFicha, nombresDeArchivo } from '../src/cliente.mjs';
import { contraste, paleta } from '../src/colores.mjs';
import { iniciarGithubFalso } from '../herramientas/github-falso.mjs';
import { UA } from './agentes.mjs';

/**
 * La página de descargas de CADA cliente de `clientes/*.json`: los textos, los colores, el ícono y los
 * enlaces a los releases son de SU canal y SU prefijo de tag, y no se cuela nada de otro cliente.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ_REPO = join(AQUI, '..', '..');
const IDS = readdirSync(join(RAIZ_REPO, 'clientes'))
  .filter((n) => n.endsWith('.json'))
  .map((n) => n.replace(/\.json$/, ''));
const FICHAS = IDS.map((id) => leerFicha(RAIZ_REPO, id));
const estaticos = { logo: { ruta: '/marca/logo-1.png', ancho: 180, alto: 180 }, icono: { ruta: '/marca/icono-1.png' } };

/** Lo que identifica a un cliente en su página (nunca debe salir en la de otro). */
const marcasDe = (f) => [f.nombre, new URL(f.url).hostname, f.colores.fondo, f.colores.acento, f.colores.texto, f.releases.canal, `${f.id}-v`, f.appId].filter(Boolean).map((m) => m.toLowerCase());

function versionesDe(ficha, version = '1.0.0') {
  const base = `https://github.com/${ficha.releases.repo}/releases/download/${ficha.id}-v${version}`;
  const nombres = nombresDeArchivo(ficha, version);
  return {
    windows: { version, archivo: nombres.windows, url: `${base}/${nombres.windows}`, tamano: 121693856, fecha: '2026-11-15T03:20:14.000Z', sha256: 'a'.repeat(64) },
    android: { version, archivo: nombres.android, url: `${base}/${nombres.android}`, tamano: 3203353, fecha: '2026-11-15T03:20:01.000Z', sha256: 'b'.repeat(64) },
  };
}

/** Corre un guion de Node sin bloquear este proceso; junta lo que escribe. */
function correr(guion, entorno) {
  return new Promise((listo) => {
    const hijo = spawn(process.execPath, [guion], { cwd: join(AQUI, '..'), env: { ...process.env, ...entorno } });
    let salida = '';
    hijo.stdout.on('data', (d) => (salida += d));
    hijo.stderr.on('data', (d) => (salida += d));
    hijo.on('close', (codigo) => listo({ codigo, salida }));
  });
}

test('hay al menos dos clientes: don-poncho y morphiq', () => {
  assert.ok(IDS.includes('don-poncho') && IDS.includes('morphiq'));
});

test('los nombres de los archivos salen del nombre del cliente (como los arman electron-builder y el guion de Android)', () => {
  assert.deepEqual(nombresDeArchivo({ nombre: 'POS Don Poncho' }, '1.0.2'), { windows: 'POS-Don-Poncho-Setup-1.0.2.exe', android: 'POS-Don-Poncho-1.0.2.apk' });
  assert.deepEqual(nombresDeArchivo({ nombre: 'Morphiq POS' }, '1.0.0'), { windows: 'Morphiq-POS-Setup-1.0.0.exe', android: 'Morphiq-POS-1.0.0.apk' });
  assert.equal(nombresDeArchivo({ nombre: 'Ferretería Ñandú' }, '2.0.0').android, 'Ferreteria-Nandu-2.0.0.apk');
});

for (const ficha of FICHAS) {
  const ajenas = FICHAS.filter((f) => f.id !== ficha.id);
  const cliente = datosDePagina(ficha);
  const responder = crearApp({ cliente, estaticos, fuente: { obtener: async () => versionesDe(ficha) }, avisar: () => {} });
  const pedir = (ruta, ua = UA.windows10) => responder({ metodo: 'GET', ruta, cabeceras: { host: `${ficha.id}-apps.example.test`, 'x-forwarded-proto': 'https', 'user-agent': ua } });

  test(`[${ficha.id}] la página lleva el nombre, los colores y el POS del cliente y nada de los demás`, async () => {
    const r = await pedir('/');
    assert.equal(r.estado, 200);
    const html = r.cuerpo.toLowerCase();
    assert.ok(r.cuerpo.includes(ficha.nombre), 'el nombre');
    assert.ok(r.cuerpo.includes(ficha.firma), 'la firma');
    assert.ok(html.includes(ficha.colores.fondo.toLowerCase()) && html.includes(ficha.colores.acento.toLowerCase()), 'los colores');
    assert.ok(r.cuerpo.includes(`/${ficha.releases.repo}`) || r.cuerpo.includes(ficha.releases.repo) || r.cuerpo.includes(`${ficha.id}-v1.0.0`), 'enlaces a SU tag');
    for (const otra of ajenas) {
      for (const marca of marcasDe(otra)) assert.ok(!html.includes(marca), `la página de ${ficha.id} lleva «${marca}» de ${otra.id}`);
    }
    const iphone = await pedir('/', UA.iphone);
    assert.ok(iphone.cuerpo.includes(`<a href="${ficha.url}">Abrir el POS</a>`), 'en iPhone abre el POS de ESTE cliente');
  });

  test(`[${ficha.id}] /windows y /android van al release de su prefijo de tag (${ficha.id}-v…) con el nombre de archivo del cliente`, async () => {
    const nombres = nombresDeArchivo(ficha, '1.0.0');
    const win = await pedir('/windows');
    const and = await pedir('/android');
    const base = `https://github.com/${ficha.releases.repo}/releases/download/${ficha.id}-v1.0.0`;
    assert.equal(win.cabeceras.Location, `${base}/${nombres.windows}`);
    assert.equal(and.cabeceras.Location, `${base}/${nombres.android}`);
  });

  test(`[${ficha.id}] el texto sobre el acento se lee (contraste AA, 4.5)`, () => {
    const p = paleta(ficha.colores);
    assert.ok(contraste(p.sobreAcento, ficha.colores.acento) >= 4.5, `${contraste(p.sobreAcento, ficha.colores.acento).toFixed(2)}`);
    assert.ok(contraste(ficha.colores.texto, ficha.colores.fondo) >= 7, 'texto sobre fondo');
  });

  test(`[${ficha.id}] construir.mjs, con un GitHub falso, deja su página lista (canal ${ficha.releases.canal}) y sin nada de otro cliente`, async () => {
    const github = await iniciarGithubFalso(0, { ficha, version: '3.4.5' });
    const salida = mkdtempSync(join(tmpdir(), 'descargas-construir-'));
    try {
      // Asíncrono: el GitHub falso vive en ESTE proceso y tiene que seguir contestando mientras construye el hijo.
      const r = await correr(join(AQUI, '..', 'construir.mjs'), { CLIENTE: ficha.id, DESCARGAS_GITHUB: github.url, DESCARGAS_GITHUB_API: github.url, DESCARGAS_SALIDA: salida });
      assert.equal(r.codigo, 0, r.salida);
      const config = JSON.parse(readFileSync(join(salida, 'functions', 'index.func', 'config.json'), 'utf8'));
      assert.deepEqual([config.cliente.id, config.cliente.canal, config.cliente.prefijo, config.cliente.nombre], [ficha.id, ficha.releases.canal, `${ficha.id}-v`, ficha.nombre]);
      assert.equal(config.conocida.windows.version, '3.4.5');
      assert.equal(config.conocida.windows.archivo, nombresDeArchivo(ficha, '3.4.5').windows);
      assert.ok(config.conocida.android.url.startsWith(`${github.url}/${ficha.releases.repo}/releases/download/${ficha.id}-v3.4.5/`));
      const todo = [readFileSync(join(salida, 'functions', 'index.func', 'config.json'), 'utf8'), readFileSync(join(salida, 'functions', 'index.func', 'index.mjs'), 'utf8')].join('\n').toLowerCase();
      for (const otra of ajenas) {
        for (const marca of [otra.nombre, otra.releases.canal, `${otra.id}-v`]) assert.ok(!todo.includes(marca.toLowerCase()), `la construcción de ${ficha.id} lleva «${marca}» de ${otra.id}`);
      }
      assert.equal(readdirSync(join(salida, 'static', 'marca')).length, 2, 'logo e ícono');
    } finally {
      github.cerrar();
      rmSync(salida, { recursive: true, force: true });
    }
  });
}
