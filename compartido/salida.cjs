'use strict';
/**
 * Dónde deja cada cliente lo que construye, y con qué variable se firma su APK.
 * Una sola regla para Electron y Android (por eso es CommonJS: la leen los dos).
 *
 * `don-poncho` es el cliente histórico: conserva `salida/` y la variable `MORPHIQ_FIRMA` tal como eran.
 * Cualquier otro cliente escribe en `salida-<id>/` y firma con `MORPHIQ_FIRMA_<ID>`.
 */
const CLIENTE_HISTORICO = 'don-poncho';

const esHistorico = (id) => id === CLIENTE_HISTORICO;

/** `salida` para el histórico; `salida-<id>` para los demás. */
function carpetaDeSalida(id) {
  return esHistorico(id) ? 'salida' : `salida-${id}`;
}

/** `MORPHIQ_FIRMA` para el histórico; `MORPHIQ_FIRMA_<ID>` (mayúsculas, guion bajo) para los demás. */
function variableDeFirma(id) {
  return esHistorico(id) ? 'MORPHIQ_FIRMA' : `MORPHIQ_FIRMA_${id.toUpperCase().replace(/-/g, '_')}`;
}

module.exports = { CLIENTE_HISTORICO, esHistorico, carpetaDeSalida, variableDeFirma };
