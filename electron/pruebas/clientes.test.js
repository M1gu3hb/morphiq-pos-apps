'use strict';
/**
 * La app de Windows con CADA cliente de `clientes/*.json` (don-poncho, morphiq…), con el puente simulado:
 * lo que sale de la ficha (marca, dominio, colores, carpeta de los cortes) y que el puente sólo se
 * expone al dominio de ESE cliente y se niega al de los demás.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { crearGestorDeVentana } = require('../principal/ventana');
const { registrarPuente } = require('../principal/puente');
const { origenPermitido, esOrigenDelCliente } = require('../principal/origen');
const { decidirDestino, permisoConcedido } = require('../principal/navegacion');
const { crearArchivos } = require('../principal/archivos');
const { crearServicioDeImpresion } = require('../principal/impresion/servicio');
const { crearUltimoTicket } = require('../principal/impresion/ultimo-ticket');
const { validarTrabajo } = require('../principal/impresion/validar');

const CARPETA_CLIENTES = path.join(__dirname, '..', '..', 'clientes');
const FICHAS = fs
  .readdirSync(CARPETA_CLIENTES)
  .filter((n) => n.endsWith('.json'))
  .map((n) => JSON.parse(fs.readFileSync(path.join(CARPETA_CLIENTES, n), 'utf8')));
const CARPETA_PANTALLAS = path.resolve(__dirname, 'pantallas-falsas');
const FECHA = new Date(2026, 10, 14, 9, 5);
const b64 = (bytes) => Buffer.from(bytes).toString('base64');

test('hay al menos dos clientes y los dos tienen dominio propio', () => {
  assert.ok(FICHAS.length >= 2);
  assert.ok(FICHAS.some((f) => f.id === 'morphiq'));
  assert.equal(new Set(FICHAS.map((f) => f.dominio)).size, FICHAS.length);
});

for (const cliente of FICHAS) {
  const ajenos = FICHAS.filter((f) => f.id !== cliente.id);
  const contexto = { dominio: cliente.dominio, carpetaPantallas: CARPETA_PANTALLAS };

  test(`[${cliente.id}] la ventana lleva el nombre y el color de fondo del cliente`, () => {
    const opciones = [];
    class VentanaFalsa {
      constructor(o) {
        opciones.push(o);
        this.webContents = { on() {}, getURL: () => '', loadURL: async () => {} };
      }
      setMenuBarVisibility() {}
      on() {}
      isDestroyed() { return false; }
      loadURL() { return Promise.resolve(); }
    }
    const gestor = crearGestorDeVentana({
      electron: { BrowserWindow: VentanaFalsa, app: { isPackaged: true } },
      cliente,
      rutas: { pantallas: CARPETA_PANTALLAS, icono: 'icono.png', preload: 'preload.js' },
      ajustes: () => ({}),
      alAtajoDeMenu() {},
      alAtajoDeSalir() {},
      registrar() {},
    });
    gestor.asegurarVentana();
    assert.equal(opciones.length, 1);
    assert.equal(opciones[0].backgroundColor, cliente.colores.fondo);
    assert.equal(opciones[0].title, cliente.nombre);
  });

  test(`[${cliente.id}] el puente sólo se expone a ${cliente.dominio}: se niega a los demás clientes y a cualquier otro`, async () => {
    const manejadores = new Map();
    const escuchas = new Map();
    const ipc = {
      handle: (c, f) => manejadores.set(c, f),
      removeHandler: (c) => manejadores.delete(c),
      on: (c, f) => escuchas.set(c, f),
      removeAllListeners: (c) => escuchas.delete(c),
    };
    const invocar = (canal, url) => manejadores.get(canal)({ senderFrame: url === undefined ? null : { url } });
    const expuesto = (url) => {
      const evento = { senderFrame: { url } };
      escuchas.get('morphiq:expuesto')(evento);
      return evento.returnValue;
    };
    let ejecuciones = 0;
    registrarPuente({
      ipcMain: ipc,
      permitido: (u) => origenPermitido(u, contexto),
      metodos: { ajustes: () => ((ejecuciones += 1), {}), imprimir: () => ((ejecuciones += 1), {}), abrirCajon: () => ((ejecuciones += 1), {}) },
      registrar() {},
    });
    const buenas = [`https://${cliente.dominio}/`, new URL(cliente.url).href, `https://${cliente.dominio.toUpperCase()}/x?y=1`];
    for (const url of buenas) {
      assert.equal(expuesto(url), true, `expuesto a ${url}`);
      assert.deepEqual(await invocar('morphiq:ajustes', url), { ok: true, valor: {} }, url);
    }
    const ejecutadasBuenas = ejecuciones;
    const ajenas = [
      ...ajenos.flatMap((o) => [`https://${o.dominio}/`, new URL(o.url).href]),
      `https://${cliente.dominio}.evil.com/`,
      `https://evil.${cliente.dominio}/`,
      `http://${cliente.dominio}/`,
      `https://${cliente.dominio.replace(/^www\./, '')}.otro.com/`,
      'https://vercel.app/',
      'about:blank',
    ];
    // El dominio de producción sin «www.» no es el del cliente (el apex no se abre a la app).
    if (cliente.dominio.startsWith('www.')) ajenas.push(`https://${cliente.dominio.slice(4)}/`);
    for (const url of ajenas) {
      assert.equal(expuesto(url), false, `NO expuesto a ${url}`);
      for (const canal of ['morphiq:ajustes', 'morphiq:imprimir', 'morphiq:abrirCajon']) {
        const r = await invocar(canal, url);
        assert.deepEqual([r.ok, r.error.codigo], [false, 'ORIGEN'], `${canal} desde ${url}`);
      }
    }
    assert.equal(ejecuciones, ejecutadasBuenas, 'ni un método corrió para un origen ajeno');
  });

  test(`[${cliente.id}] navegación: ${cliente.dominio} entra a la app; el de otro cliente y el apex se bloquean o salen al navegador`, () => {
    assert.equal(decidirDestino({ url: cliente.url, contexto, pantallaCompleta: true }), 'dentro');
    for (const o of ajenos) {
      assert.equal(decidirDestino({ url: o.url, contexto, pantallaCompleta: true }), 'bloqueado', `${o.id} en pantalla completa`);
      assert.equal(decidirDestino({ url: o.url, contexto, pantallaCompleta: false }), 'afuera', `${o.id} con ventana`);
    }
    assert.equal(permisoConcedido({ permiso: 'media', urlSolicitante: cliente.url, detalles: { mediaTypes: ['video'] }, dominio: cliente.dominio }), true);
    for (const o of ajenos) {
      assert.equal(permisoConcedido({ permiso: 'media', urlSolicitante: o.url, detalles: { mediaTypes: ['video'] }, dominio: cliente.dominio }), false);
      assert.equal(esOrigenDelCliente(o.url, cliente.dominio), false);
    }
    if (cliente.dominio.startsWith('www.')) {
      const apex = `https://${cliente.dominio.slice(4)}/`;
      assert.equal(decidirDestino({ url: apex, contexto, pantallaCompleta: true }), 'bloqueado');
      assert.equal(decidirDestino({ url: apex, contexto, pantallaCompleta: false }), 'afuera');
    }
  });

  test(`[${cliente.id}] los cortes se guardan en Documentos\\${cliente.nombre}\\Cortes y en ninguna otra carpeta`, async () => {
    const documentos = fs.mkdtempSync(path.join(os.tmpdir(), 'morphiq-cliente-'));
    try {
      const archivos = crearArchivos({ carpetaDocumentos: documentos, carpetaDeLaApp: cliente.nombre, shell: { openPath: async () => '' }, registrar() {} });
      const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF\n', 'latin1');
      const r = await archivos.guardar({ folio: 'CC-2', fecha: '2026-11-16', base64: b64(pdf) });
      assert.equal(r.ok, true);
      assert.equal(r.ruta, path.join(documentos, cliente.nombre, 'Cortes', '2026-11', 'Corte-CC-2-2026-11-16.pdf'));
      assert.deepEqual(fs.readdirSync(documentos), [cliente.nombre]);
    } finally {
      fs.rmSync(documentos, { recursive: true, force: true });
    }
  });

  test(`[${cliente.id}] impresión simulada: ticket, cajón y página de prueba salen con el nombre del cliente`, async () => {
    const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'morphiq-impresion-'));
    const llamadas = [];
    const ayudante = {
      ejecutar: async (argumentos) => {
        if (argumentos[0] === 'listar') return { ok: true, impresoras: [{ nombre: 'EPSON TM-T20' }] };
        const archivo = argumentos.find((a) => a.endsWith('.bin'));
        llamadas.push({ argumentos, contenido: archivo ? fs.readFileSync(archivo) : null });
        return { ok: true, fueraDeLinea: false, sinPapel: false, tapaAbierta: false };
      },
    };
    try {
      const servicio = crearServicioDeImpresion({
        ayudante,
        imprimirPorDriver: async () => ({ bytes: 1 }),
        carpetaTemporal: path.join(carpeta, 'tmp'),
        ajustes: () => ({ perfil: null }),
        ultimoTicket: crearUltimoTicket(path.join(carpeta, 'ultimo.json'), () => FECHA),
        cliente: { nombre: cliente.nombre },
        emitir() {},
        ahora: () => FECHA,
      });
      const destino = { conexion: 'spooler', nombre: 'EPSON TM-T20' };
      const ticket = await servicio.imprimir(validarTrabajo({ id: 't1', destino, documento: { tipo: 'crudo', base64: b64([0x1b, 0x40, 0x41, 0x0a]), bloqueBytes: 512, pausaMs: 20 } }));
      assert.deepEqual([ticket.ok, ticket.estado, ticket.bytes], [true, 'enviado', 4]);
      const cajon = await servicio.abrirCajon({ destino, base64: b64([0x1b, 0x70, 0x00, 0x19, 0xfa]) });
      assert.equal(cajon.ok, true);
      const prueba = await servicio.paginaDePrueba(destino);
      assert.equal(prueba.ok, true);
      const texto = llamadas.at(-1).contenido.toString('ascii');
      assert.ok(texto.includes(`${cliente.nombre}\n`), `la página de prueba lleva «${cliente.nombre}»`);
      for (const otro of FICHAS.filter((f) => f.id !== cliente.id)) assert.ok(!texto.includes(otro.nombre), `sin «${otro.nombre}»`);
      assert.equal(llamadas.length, 3, 'ticket, cajón y prueba llegaron al ayudante');
    } finally {
      fs.rmSync(carpeta, { recursive: true, force: true });
    }
  });
}

test('las herramientas de construcción no tienen cliente por omisión: sin decir cuál, no preparan ninguno', () => {
  const { preparar } = require('../herramientas/preparar');
  const anterior = process.env.CLIENTE;
  delete process.env.CLIENTE;
  try {
    assert.throws(() => preparar(), /cliente/i);
    process.env.CLIENTE = 'morphiq';
    assert.match(preparar(), /Morphiq POS/);
  } finally {
    if (anterior === undefined) delete process.env.CLIENTE;
    else process.env.CLIENTE = anterior;
  }
});
