// Documentos INVENTADOS con la forma exacta que guardan las aplicaciones reales.
// Ningún valor, nombre ni fecha proviene de la base en uso.

export const FIRMA = 'data:image/png;base64,FIRMA-DE-EJEMPLO';

export const EQUIPOS = [
  { id: 'seed-equipos-loc-d2304', codigo: 'LOC-D2304', nombre: 'D-2304', tipo: 'Locomotora', familia: 'Locomotora Diesel', ubicacion: 'Taller de ejemplo', zona: 'Zona de ejemplo', estado: 'OPERATIVO' },
  { id: 'seed-equipos-loc-d2302', codigo: 'LOC-D2302', nombre: 'D-2302', tipo: 'Locomotora', familia: 'Locomotora Diesel', ubicacion: 'Taller de ejemplo', zona: 'Zona de ejemplo', estado: 'OPERATIVO' },
  { id: 'seed-equipos-egs-99', codigo: 'EGS-99', nombre: 'EGS-99', tipo: 'Carro', familia: 'Carro EGS', ubicacion: 'Taller de ejemplo', zona: 'Zona de ejemplo', estado: 'OPERATIVO' },
];

const revision = (id, cabecera, checklist, resto) => ({
  id, cabecera, checklist, observaciones: '', alarmasQTron: 'Sin alarmas', revisionEstadoFechaHoraMMI: 'Ok',
  revisorNombre: 'Revisor de ejemplo', supervisorNombre: 'Supervisor de ejemplo', firmaRevisor: FIRMA, firmaSupervisor: FIRMA,
  updatedAt: resto.createdAt, ...resto,
});

export const REVISIONES = [
  revision(
    'rev-2304-vieja',
    { locomotora: 'LOC-D2304', fecha: '2026-12-20', inicioRevision: '08:00', finRevision: '08:40', kilometraje: '1000', horometro: '100', nivelCombustible: '1500' },
    { claxon: 'Ok' }, { createdAt: '2026-12-20T11:45:00.000Z' },
  ),
  // Escrita a mano como «D-2304»: la aplicación la guarda tal cual.
  revision(
    'rev-2304-nueva',
    { locomotora: 'D-2304', fecha: '2026-12-22', inicioRevision: '08:00', finRevision: '08:40', kilometraje: '1200', horometro: '110', nivelCombustible: '1600' },
    { claxon: 'Ok', campana: 'OK', 'nivel-de-aceite-de-motor': 'Full', presionAceiteMotor: '32' },
    { createdAt: '2026-12-22T11:45:00.000Z', observaciones: 'Observación inventada para la prueba.' },
  ),
];

export const CORRECTIVO = [
  { id: 'cor-1', especialidad: 'neumatico', equipoCodigo: 'LOC-D2304', equipoNombre: 'D-2304', autor: 'Técnico de ejemplo', autorCargo: 'Cargo de ejemplo', fecha: '2026-12-21', hora: '10:30', descripcion: 'Actividad inventada pendiente', estado: 'pendiente', fotos: ['data:image/jpeg;base64,FOTO'], createdAt: '2026-12-21T13:31:00.000Z', updatedAt: '2026-12-21T13:31:00.000Z' },
  { id: 'cor-2', especialidad: 'electrico', equipoCodigo: 'LOC-D2304', equipoNombre: 'D-2304', autor: 'Técnico de ejemplo', autorCargo: '', fecha: '2026-12-19', hora: '09:00', descripcion: 'Actividad inventada terminada', estado: 'finalizado', fotos: [], createdAt: '2026-12-19T12:01:00.000Z', updatedAt: '2026-12-19T12:01:00.000Z' },
  { id: 'cor-3', especialidad: 'rodado', equipoCodigo: 'EGS-99', equipoNombre: 'EGS-99', autor: 'Técnico de ejemplo', autorCargo: '', fecha: '2026-12-21', hora: '11:00', descripcion: 'Actividad inventada de un carro', estado: 'pendiente', fotos: [], createdAt: '2026-12-21T14:01:00.000Z', updatedAt: '2026-12-21T14:01:00.000Z' },
];
