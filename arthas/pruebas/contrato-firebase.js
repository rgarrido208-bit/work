// Las mismas comprobaciones corren con documentos en memoria (npm test) y contra
// el emulador de Firebase con el SDK real (npm run probar:firebase).
import assert from 'node:assert/strict';
import { responder } from '../src/nucleo/responder.js';

export function probarContrato(test, obtenerFuente) {
  test('locomotora: une la ficha con sus correctivos abiertos', async () => {
    const l = await obtenerFuente().locomotora('2304');
    assert.equal(l.numero, '2304');
    assert.deepEqual(l.fallasAbiertas.map((f) => f.descripcion), ['Actividad inventada pendiente']);
  });

  test('locomotora: un número que no existe devuelve null', async () => {
    assert.equal(await obtenerFuente().locomotora('2305'), null);
  });

  test('ultimaRevision: la más reciente, aunque se haya escrito «D-2304»', async () => {
    const r = await obtenerFuente().ultimaRevision('2304');
    assert.equal(r.id, 'rev-2304-nueva');
    assert.equal(r.locomotora, '2304');
    assert.equal(await obtenerFuente().ultimaRevision('2302'), null);
  });

  test('flota: solo locomotoras, en orden', async () => {
    assert.deepEqual((await obtenerFuente().flota()).map((l) => l.numero), ['2302', '2304']);
  });

  test('sin procedimientos ni componentes mientras no se confirmen', async () => {
    assert.deepEqual(await obtenerFuente().procedimientos(), []);
    assert.deepEqual(await obtenerFuente().componentes(), []);
  });

  test('«estado de la 2304» no la declara operativa por el valor de fábrica del maestro', async () => {
    const { voz } = await responder('estado de la 2304', { fuente: obtenerFuente(), ahora: new Date('2026-12-22T15:00:00Z') });
    assert.doesNotMatch(voz, /está operativa/);
    assert.match(voz, /una falla abierta: actividad inventada pendiente/);
  });
}
