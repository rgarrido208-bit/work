// Prueba el adaptador con el SDK real contra el emulador. Nunca sale de este equipo:
// el proyecto «demo-» no existe en Firebase. Se corre con npm run probar:firebase.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { collection, connectFirestoreEmulator, doc, getDocs, getFirestore, setDoc, setLogLevel } from 'firebase/firestore/lite';
import { crearFuente, crearLector } from '../../src/datos/firebase.js';
import { probarContrato } from '../contrato-firebase.js';
import { CORRECTIVO, EQUIPOS, REVISIONES } from '../ejemplos-firebase.js';

setLogLevel('silent'); // la última prueba provoca un rechazo a propósito
const EJEMPLOS = { equipos: EQUIPOS, revisionDiaria: REVISIONES, comentariosCorrectivo: CORRECTIVO };
const apps = [];
function abrir(nombre) {
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-arthas' }, nombre);
  apps.push(app);
  const auth = getAuth(app);
  const db = getFirestore(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9197', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8187);
  return { auth, db };
}

const sembrador = abrir('sembrador');
const foto = async () => {
  const todo = {};
  for (const nombre of Object.keys(EJEMPLOS)) todo[nombre] = (await getDocs(collection(sembrador.db, nombre))).docs.map((d) => [d.id, d.data()]);
  return todo;
};
let antes;
before(async () => {
  await signInAnonymously(sembrador.auth);
  for (const [nombre, docs] of Object.entries(EJEMPLOS)) for (const d of docs) await setDoc(doc(sembrador.db, nombre, d.id), d);
  antes = await foto();
});
after(() => Promise.all(apps.map(deleteApp)));

const lector = (nombre) => { const { auth, db } = abrir(nombre); return crearLector(auth, db); };
const fuente = crearFuente({ revisiones: lector('revisiones'), correctivo: lector('correctivo') });
probarContrato(test, () => fuente);

test('después de todas las consultas la base quedó idéntica', async () => {
  assert.equal(antes.revisionDiaria.length, REVISIONES.length);
  assert.deepEqual(await foto(), antes);
});

test('sin sesión las reglas rechazan la lectura', async () => {
  await assert.rejects(getDocs(collection(abrir('anonimo').db, 'revisionDiaria')), /permission/i);
});
