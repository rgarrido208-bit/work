// Respuestas del motor con registros como los reales: checklist con medidas, puntos
// sin llenar y fallas no conectadas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder } from '../src/nucleo/responder.js';

const ahora = new Date('2026-12-22T15:00:00Z');
const base = { id: 'r', locomotora: '2304', fecha: '2026-12-22T12:00:00Z' };
const voz = async (q, revision, loco = {}) => {
  const ficha = { numero: '2304', estado: 'OPERATIVO', fallasAbiertas: [], ...loco };
  const fuente = {
    locomotora: async () => ficha, ultimaRevision: async () => revision, flota: async () => [ficha],
    procedimientos: async () => [], componentes: async () => [],
  };
  return (await responder(q, { fuente, ahora })).voz;
};
const REVISION = 'última revisión de la 2304';

test('una medida no se lee como observación ni como conforme', async () => {
  const v = await voz(REVISION, { ...base, items: [{ sistema: 'Claxon', resultado: 'ok' }, { sistema: 'Aceite', resultado: 'Full' }] });
  assert.doesNotMatch(v, /Con observaciones|Todos los puntos conformes/);
  assert.match(v, /1 de 2 puntos conformes\. 1 con medida o texto anotado\./);
});

test('los puntos sin llenar se dicen', async () => {
  const v = await voz(REVISION, { ...base, items: [{ sistema: 'Claxon', resultado: 'ok' }, { sistema: 'Ruedas', resultado: null }] });
  assert.match(v, /1 de 2 puntos conformes\. 1 sin llenar\./);
});

test('una revisión sin puntos no se da por conforme', async () => {
  const v = await voz(REVISION, { ...base, items: [] });
  assert.doesNotMatch(v, /conformes/);
  assert.match(v, /No tiene puntos de revisión registrados/);
});

test('lee las observaciones y las alarmas tal como se escribieron', async () => {
  const v = await voz(REVISION, { ...base, items: [{ sistema: 'Claxon', resultado: 'ok' }], observaciones: 'Texto literal A', alarmas: 'Texto literal B' });
  assert.match(v, /Observaciones: Texto literal A/);
  assert.match(v, /Alarmas: Texto literal B/);
});

test('fallas no conectadas: no afirma que no hay', async () => {
  for (const q of ['estado de la 2304', '¿qué hago con la 2304?', 'resumen de la flota']) {
    const v = await voz(q, null, { fallasAbiertas: null });
    assert.doesNotMatch(v, /No tiene fallas abiertas|no tiene fallas abiertas|Ninguna con fallas/, q);
    assert.match(v, /registro de fallas no está conectado/i, q);
  }
});
