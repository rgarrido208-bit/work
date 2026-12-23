// Adaptador de SOLO LECTURA para los datos reales. Este archivo importa únicamente
// funciones de consulta de Firestore, y una prueba lo vigila.
//
//   revisiones   proyecto de «Revisión Diaria y Pauta MT»: equipos, revisionDiaria
//   correctivo   proyecto de «App Mantenimiento ZCN»: comentariosCorrectivo (opcional)
//
// Usa Firestore Lite a propósito: sin conexión da error y la pantalla lo dice. La
// versión completa respondería «no hay registros» desde una memoria vacía.
// Cómo conectarlo: docs/integracion.md.

import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { collection, getDocs, getFirestore, limit, orderBy, query, where } from 'firebase/firestore/lite';
import { estaAbierto, numeroDe, traducirFalla, traducirLocomotora, traducirRevision, variantes } from './traducir.js';

// Lector: (colección, { filtros, orden, limite }) -> documentos con su id.
export function crearLector(auth, db) {
  let sesion;
  const entrar = () => (sesion ??= signInAnonymously(auth).catch((error) => { sesion = null; throw error; }));
  return async (coleccion, { filtros = [], orden, limite } = {}) => {
    await entrar();
    const condiciones = filtros.map((f) => where(...f));
    if (orden) condiciones.push(orderBy(...orden));
    if (limite) condiciones.push(limit(limite));
    const { docs } = await getDocs(query(collection(db, coleccion), ...condiciones));
    return docs.map((d) => ({ ...d.data(), id: d.id }));
  };
}

export function crearFuente({ revisiones, correctivo }) {
  // null = no conectado. No es lo mismo que «sin fallas», y la respuesta lo distingue.
  const fallasDe = async (numero) => {
    if (!correctivo) return null;
    const docs = await correctivo('comentariosCorrectivo', { filtros: [['equipoCodigo', 'in', variantes(numero)]] });
    return docs.filter(estaAbierto).map(traducirFalla);
  };
  const equipos = async () => {
    const docs = await revisiones('equipos', { filtros: [['tipo', '==', 'Locomotora']] });
    return docs.filter((e) => numeroDe(e.codigo)).sort((a, b) => numeroDe(a.codigo).localeCompare(numeroDe(b.codigo)));
  };
  const completar = async (equipo) => traducirLocomotora(equipo, await fallasDe(numeroDe(equipo.codigo)));

  return {
    async locomotora(numero) {
      const equipo = (await equipos()).find((e) => numeroDe(e.codigo) === numero);
      return equipo ? completar(equipo) : null;
    },
    // Trae las últimas por fecha escrita y elige por momento real, porque la fecha
    // escrita puede venir adelantada un día (ver `momento` en traducir.js).
    async ultimaRevision(numero) {
      const docs = await revisiones('revisionDiaria', {
        filtros: [['cabecera.locomotora', 'in', variantes(numero)]],
        orden: ['cabecera.fecha', 'desc'],
        limite: 5,
      });
      return docs.map(traducirRevision).sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''))[0] ?? null;
    },
    async flota() {
      return Promise.all((await equipos()).map(completar));
    },
    // Pendientes: el Dashboard Transap los guarda en archivos, no en Firestore, y falta
    // confirmar si la 2302 es QTRON o NFORCE antes de cargar cualquier procedimiento.
    async procedimientos() {
      return [];
    },
    async componentes() {
      return [];
    },
  };
}

function conectar(nombre, json) {
  if (!json) return null;
  const app = initializeApp(JSON.parse(json), nombre);
  return crearLector(getAuth(app), getFirestore(app));
}

// Lee la configuración de .env.local (fuera del repositorio).
export function fuenteFirebase(entorno = import.meta.env) {
  const revisiones = conectar('revisiones', entorno.VITE_FIREBASE_REVISIONES);
  if (!revisiones) throw new Error('Falta VITE_FIREBASE_REVISIONES en .env.local');
  return crearFuente({ revisiones, correctivo: conectar('correctivo', entorno.VITE_FIREBASE_CORRECTIVO) });
}
