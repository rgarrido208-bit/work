import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fuenteSimulada as fuente } from '../src/datos/index.js';
import { antiguedad, describirEstado, formatoFecha } from '../src/nucleo/estados.js';
import { abrir, responder } from '../src/nucleo/responder.js';
import { despuesDeActivacion, extraerNumeros } from '../src/nucleo/texto.js';

const pedir = (q, contexto) => responder(q, { fuente, contexto });
const tipos = (r) => r.tarjetas.map((t) => t.tipo);

test('lee el número de locomotora en todas sus formas habladas', () => {
  for (const dicho of [
    'la 2304', 'la 2.304', 'la 23 04', 'la 2 3 0 4', 'la 2300 4', 'la dos mil trescientos cuatro',
    'la veintitrés cero cuatro', 'la dos tres cero cuatro', 'la 23 cero cuatro', '¿la 2304?',
  ]) assert.deepEqual(extraerNumeros(dicho).numeros, ['2304'], dicho);
  assert.deepEqual(extraerNumeros('veintitrés treinta y uno').numeros, ['2331']);
  assert.deepEqual(extraerNumeros('la 2302 y la 2304').numeros, ['2302', '2304']);
  assert.deepEqual(extraerNumeros('dos mil trescientos dos y dos mil trescientos cuatro').numeros, ['2302', '2304']);
});

test('no inventa un número cuando faltan o sobran cifras', () => {
  for (const dicho of ['la 230', 'la 23045', 'la veintitrés cuatro', 'la 2304 2', 'un relé']) {
    assert.deepEqual(extraerNumeros(dicho).numeros, [], dicho);
  }
});

test('una locomotora desconocida no se reemplaza por la más parecida', async () => {
  const r = await pedir('ARTHAS, estado de la 2305');
  assert.deepEqual(tipos(r), ['sin_datos']);
  assert.match(r.voz, /No tengo registros de la 2305/);
  assert.equal(r.contexto.loco, null);
});

test('consultas del taller', async () => {
  const casos = [
    ['ARTHAS, dime en qué estado está la 2304.', ['estado']],
    ['ARTHAS, datos de la última revisión diaria de la 2302.', ['revision']],
    ['ARTHAS, ¿qué hacer frente a un evento de relé de tierra?', ['procedimiento']],
    ['qué hacer frente a un evento de falla a tierra', ['procedimiento']],
    ['ARTHAS, muéstrame el procedimiento para probar los ventiladores', ['procedimiento']],
    ['ARTHAS, consulta técnica del componente GR', ['componente']],
    ['muéstrame el plano del relé de tierra', ['componente']],
    ['¿qué hago con la 2304?', ['procedimiento', 'sin_datos', 'estado']],
    ['compara la 2302 y la 2304', ['estado', 'estado']],
    ['resumen de la flota', ['flota']],
    ['procedimiento para cambiar bielas', ['sin_datos']],
    ['procedimiento para reemplazar ventiladores', ['opciones']],
    ['qué hacer ante un evento de alta temperatura', ['opciones']],
    ['¿a qué hora es el almuerzo?', ['sin_datos']],
  ];
  for (const [q, esperado] of casos) assert.deepEqual(tipos(await pedir(q)), esperado, q);
});

test('usa la última locomotora solo si la consulta fue reciente', async () => {
  const a = await pedir('estado de la 2304');
  assert.equal((await pedir('¿y la última revisión?', a.contexto)).tarjetas[0].datos.locomotora, '2304');
  const vencido = { ...a.contexto, en: Date.now() - 10 * 60_000 };
  assert.match((await pedir('¿y la última revisión?', vencido)).voz, /De qué locomotora/);
});

test('lee un procedimiento paso a paso', async () => {
  let r = await pedir('qué hacer con el relé de tierra');
  r = await pedir('siguiente', r.contexto);
  assert.match(r.voz, /^Paso 2:/);
  r = await pedir('repite', r.contexto);
  assert.match(r.voz, /^Paso 2:/);
  for (let i = 0; i < 5; i += 1) r = await pedir('siguiente paso', r.contexto);
  assert.match(r.voz, /^Fin del procedimiento/);
});

test('avisa revisión vencida y no da por operativo un estado desconocido', async () => {
  assert.match((await pedir('estado de la 2302')).voz, /vencida/);
  assert.equal(antiguedad(undefined).vencida, true);
  assert.equal(describirEstado('en_prueba').aspecto, 'gris');
});

test('una fecha sin hora registrada no muestra una hora', () => {
  assert.match(formatoFecha('2026-12-22T12:00:00'), /12:00/);
  assert.doesNotMatch(formatoFecha('2026-12-22T12:00:00', false), /:/);
});

test('palabra de activación', () => {
  assert.equal(despuesDeActivacion('oye Artas, estado de la 2304'), 'estado de la 2304');
  assert.equal(despuesDeActivacion('Arthas'), '');
  assert.equal(despuesDeActivacion('pásame la llave'), null);
});

test('abrir por id', async () => {
  assert.deepEqual(tipos(await abrir('procedimiento', 'PROC-SIM-01', { fuente })), ['procedimiento']);
  assert.deepEqual(tipos(await abrir('procedimiento', 'X', { fuente })), ['sin_datos']);
});
