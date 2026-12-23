import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crearFuente, fuenteFirebase } from '../src/datos/firebase.js';
import { numeroDe, traducirFalla, traducirRevision } from '../src/datos/traducir.js';
import { probarContrato } from './contrato-firebase.js';
import { CORRECTIVO, EQUIPOS, FIRMA, REVISIONES } from './ejemplos-firebase.js';

process.env.TZ = 'America/Santiago'; // en diciembre, UTC-3

const rev = (cabecera, resto = {}) => traducirRevision({ id: 'x', cabecera: { locomotora: 'LOC-D2304', ...cabecera }, checklist: {}, ...resto });
const punto = (r, sistema) => r.items.find((x) => x.sistema === sistema);

test('reconoce el número en todas las formas en que se guarda', () => {
  for (const x of ['LOC-D2304', 'loc-d2304', 'D-2304', 'D2304', '2304', ' D-2304 ', 'LOC-D2304 · D-2304']) assert.equal(numeroDe(x), '2304', x);
  for (const x of ['EGS-28', 'LOC-D23045', 'D-230', '', undefined, null, 'D-2304 y D-2302']) assert.equal(numeroDe(x), null, String(x));
});

test('checklist: solo «Ok» es conforme; una medida queda tal cual y lo vacío queda sin dato', () => {
  const r = rev({}, { checklist: { claxon: 'Ok', campana: ' OK ', 'nivel-de-aceite-de-motor': 'Full', alertor: '  ' } });
  assert.equal(punto(r, 'Claxon').resultado, 'ok');
  assert.equal(punto(r, 'Campana').resultado, 'ok');
  assert.equal(punto(r, 'Nivel de aceite de motor').resultado, 'Full');
  assert.equal(punto(r, 'Alertor').resultado, null);
  assert.equal(punto(r, 'Ruedas').resultado, null);
});

test('checklist: un registro del formulario anterior conserva sus puntos y no inventa vacíos', () => {
  const r = rev({}, { checklist: { bocina: 'Ok', 'aceite-motor': '+3/4', campana: 'Ok' }, revisionEstadoFechaHoraMMI: 'Ok' });
  assert.deepEqual(r.items.map((x) => [x.sistema, x.resultado]), [['Campana', 'ok'], ['Fecha y hora MMI', 'ok'], ['Bocina', 'ok'], ['Aceite motor', '+3/4']]);
});

test('fecha: usa la hora escrita en la revisión', () => {
  assert.equal(rev({ fecha: '2026-12-22', inicioRevision: '08:00', finRevision: '08:40' }, { createdAt: '2026-12-22T20:00:00.000Z' }).fecha, '2026-12-22T11:40:00.000Z');
});

test('fecha: una revisión que cruza la medianoche no se atrasa un día', () => {
  assert.equal(rev({ fecha: '2026-12-22', inicioRevision: '23:30', finRevision: '00:20' }, { createdAt: '2026-12-23T03:25:00.000Z' }).fecha, '2026-12-23T02:30:00.000Z');
});

test('fecha: de noche la aplicación anota el día siguiente; nunca queda después de guardada', () => {
  // 22:30 del día 22 en Chile ya es día 23 en UTC, y el formulario propone esa fecha.
  const creada = '2026-12-23T01:30:00.000Z';
  assert.equal(rev({ fecha: '2026-12-23', inicioRevision: '22:00' }, { createdAt: creada }).fecha, creada);
  assert.equal(rev({ fecha: '2026-12-23' }, { createdAt: creada }).fecha, creada);
});

test('fecha: sin hora escrita usa la de guardado del mismo día, o avisa que no hay hora', () => {
  const mismoDia = rev({ fecha: '2026-12-22' }, { createdAt: '2026-12-22T20:00:00.000Z' });
  assert.deepEqual([mismoDia.fecha, mismoDia.sinHora], ['2026-12-22T20:00:00.000Z', false]);
  const pasadaDespues = rev({ fecha: '2026-12-20' }, { createdAt: '2026-12-22T20:00:00.000Z' });
  assert.deepEqual([pasadaDespues.fecha, pasadaDespues.sinHora], ['2026-12-20T03:00:00.000Z', true]);
});

test('fecha: sin fecha ni registro de guardado queda sin fecha', () => {
  assert.equal(rev({}).fecha, null);
  assert.equal(rev({ fecha: '' }, { createdAt: '2026-12-22T20:00:00.000Z' }).fecha, '2026-12-22T20:00:00.000Z');
});

test('horómetro y kilometraje pasan a número, y vacío no es cero', () => {
  const r = rev({ horometro: '38712', kilometraje: '' });
  assert.equal(r.horometro, 38712);
  assert.equal(r.kilometraje, null);
});

test('las firmas y las fotos no salen del adaptador', () => {
  assert.ok(!JSON.stringify(traducirRevision(REVISIONES[1])).includes(FIRMA));
  assert.ok(!JSON.stringify(traducirFalla(CORRECTIVO[0])).includes('FOTO'));
});

test('correctivo: conserva la descripción literal y no inventa severidad ni procedimiento', () => {
  const f = traducirFalla(CORRECTIVO[0]);
  assert.equal(f.descripcion, 'Actividad inventada pendiente');
  assert.equal(f.especialidad, 'Neumático');
  assert.equal(f.reportada, '2026-12-21T13:30:00.000Z');
  assert.deepEqual([f.codigo, f.severidad, f.procedimientoId], [null, null, null]);
});

// Lector en memoria: responde las consultas como Firestore, sobre los ejemplos.
const valor = (doc, ruta) => ruta.split('.').reduce((x, k) => x?.[k], doc);
const enMemoria = (colecciones) => async (coleccion, { filtros = [], orden, limite = Infinity } = {}) => {
  const cumple = { '==': (a, b) => a === b, in: (a, b) => b.includes(a) };
  const docs = colecciones[coleccion].filter((d) => filtros.every(([campo, op, b]) => cumple[op](valor(d, campo), b)));
  if (orden) docs.sort((a, b) => String(valor(b, orden[0])).localeCompare(String(valor(a, orden[0]))));
  return docs.slice(0, limite);
};
const revisiones = enMemoria({ equipos: EQUIPOS, revisionDiaria: REVISIONES });
probarContrato(test, () => crearFuente({ revisiones, correctivo: enMemoria({ comentariosCorrectivo: CORRECTIVO }) }));

test('correctivo sin estado cuenta como pendiente, igual que en la aplicación', async () => {
  const { estado, ...antiguo } = CORRECTIVO[0];
  const l = await crearFuente({ revisiones, correctivo: enMemoria({ comentariosCorrectivo: [antiguo] }) }).locomotora('2304');
  assert.equal(l.fallasAbiertas.length, 1);
});

test('sin el proyecto de Correctivo las fallas quedan desconocidas, no en cero', async () => {
  assert.equal((await crearFuente({ revisiones }).locomotora('2304')).fallasAbiertas, null);
});

test('si la lectura falla, el error llega a la pantalla', async () => {
  const caido = async () => { throw new Error('sin conexión'); };
  await assert.rejects(crearFuente({ revisiones: caido }).flota(), /sin conexión/);
});

test('sin configuración lo dice en vez de responder vacío', () => {
  assert.throws(() => fuenteFirebase({}), /VITE_FIREBASE_REVISIONES/);
});

test('el adaptador no importa ninguna función de escritura', () => {
  const codigo = readFileSync(new URL('../src/datos/firebase.js', import.meta.url), 'utf8');
  assert.doesNotMatch(codigo, /setDoc|addDoc|updateDoc|deleteDoc|writeBatch|runTransaction/);
});
