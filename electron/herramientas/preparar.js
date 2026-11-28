'use strict';
/**
 * Prepara el cliente con el script de la raíz del repo. El cliente se dice SIEMPRE (argumento o variable
 * `CLIENTE`): no hay uno por omisión, para no armar la app de un cliente creyendo que es la de otro.
 *
 *   node herramientas/preparar.js morphiq        (o: CLIENTE=morphiq npm run preparar)
 */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const SCRIPT = path.join(__dirname, '..', '..', 'scripts', 'preparar-cliente.mjs');

function preparar(cliente = process.env.CLIENTE) {
  if (!cliente) throw new Error('Falta el cliente: pásalo como argumento o en la variable CLIENTE (los ids son los de clientes/<id>.json).');
  return execFileSync(process.execPath, [SCRIPT, cliente], { encoding: 'utf8' }).trim();
}

if (require.main === module) {
  try {
    console.log(preparar(process.argv[2]));
  } catch (error) {
    console.error(error.stderr || error.message);
    process.exit(1);
  }
}

module.exports = { preparar };
