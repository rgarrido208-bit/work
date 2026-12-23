// DATOS SIMULADOS. Ningún valor, paso ni plano de este archivo proviene de
// Revisiones Diarias ni del Dashboard Transap. No usar para trabajo real.
// Las fechas son relativas a hoy para que la demostración no envejezca.

const hace = (horas) => new Date(Date.now() - horas * 3_600_000).toISOString();

export const LOCOMOTORAS = [
  {
    numero: '2302',
    estado: 'operativa',
    ubicacion: 'Patio, vía 2',
    actualizado: hace(52),
    fallasAbiertas: [],
  },
  {
    numero: '2304',
    estado: 'operativa_con_restriccion',
    ubicacion: 'Taller, foso 1',
    actualizado: hace(3),
    fallasAbiertas: [
      { codigo: 'GR-01', descripcion: 'Actuación repetida de relé de tierra', severidad: 'alta', reportada: hace(9), procedimientoId: 'PROC-SIM-01' },
      { codigo: 'NE-07', descripcion: 'Fuga menor en compresor de aire', severidad: 'baja', reportada: hace(27), procedimientoId: null },
    ],
  },
];

export const REVISIONES = [
  {
    id: 'rev-sim-2302-a', locomotora: '2302', fecha: hace(52), inspector: 'Inspector de ejemplo', turno: 'Noche',
    horometro: 41250, kilometraje: 812400,
    items: [
      { sistema: 'Motor diésel', resultado: 'ok' },
      { sistema: 'Enfriamiento', resultado: 'ok' },
      { sistema: 'Sistema eléctrico', resultado: 'ok' },
      { sistema: 'Neumático y frenos', resultado: 'ok' },
      { sistema: 'Bogies y rodado', resultado: 'ok' },
    ],
    observaciones: 'Sin novedades.',
  },
  {
    id: 'rev-sim-2304-a', locomotora: '2304', fecha: hace(3), inspector: 'Inspector de ejemplo', turno: 'Día',
    horometro: 38712, kilometraje: 765180,
    items: [
      { sistema: 'Motor diésel', resultado: 'ok' },
      { sistema: 'Enfriamiento', resultado: 'ok' },
      { sistema: 'Sistema eléctrico', resultado: 'falla', nota: 'Tres actuaciones de relé de tierra en el último turno.' },
      { sistema: 'Neumático y frenos', resultado: 'observado', nota: 'Fuga menor en compresor, dentro de seguimiento.' },
      { sistema: 'Bogies y rodado', resultado: 'ok' },
    ],
    observaciones: 'Queda con restricción hasta medir aislamiento.',
  },
];

export const PROCEDIMIENTOS = [
  {
    id: 'PROC-SIM-01', codigo: 'PROC-SIM-01', tipo: 'evento', version: 'ejemplo',
    titulo: 'Actuación de relé de tierra',
    palabrasClave: ['ground relay', 'relay', 'rele', 'GR', 'falla a tierra', 'fuga a tierra', 'aislamiento', 'GR-01'],
    advertencias: [
      'Bloquear y etiquetar antes de abrir el gabinete de alta tensión.',
      'Esperar la descarga de condensadores y verificar ausencia de tensión.',
    ],
    pasos: [
      'Llevar el acelerador a ralentí y anotar hora, muesca y velocidad del evento.',
      'Revisar en pantalla cuántas actuaciones hubo en la última hora.',
      'Al cuarto reseteo dentro de una hora, verificar que el voltaje del generador quedó limitado a 625 V.',
      'Detener, bloquear y etiquetar el equipo.',
      'Inspeccionar cables, conectores y motores de tracción en busca de humedad o daño.',
      'Medir aislamiento por circuito y registrar los valores en la revisión diaria.',
    ],
    escalar: 'Si la falla persiste, informar al supervisor eléctrico antes de reponer el servicio.',
    planos: [{ codigo: 'EL-SIM-014', hoja: 3, titulo: 'Circuito de protección a tierra', url: null }],
  },
  {
    id: 'PROC-SIM-02', codigo: 'PROC-SIM-02', tipo: 'mantenimiento', version: 'ejemplo',
    titulo: 'Prueba de ventiladores de enfriamiento',
    palabrasClave: ['probar', 'ventilador', 'fan', 'enfriamiento', 'temperatura', 'sobretemperatura', 'radiador', 'refrigeracion'],
    advertencias: ['Mantener manos y herramientas fuera del radio de las aspas: el arranque es automático.'],
    pasos: [
      'Confirmar que el área de los ventiladores está despejada.',
      'Subir temperatura con el motor en vacío y observar la lectura en pantalla.',
      'Verificar arranque del ventilador 1 a 78 °C.',
      'Verificar arranque del ventilador 2 a 83 °C.',
      'Verificar arranque del ventilador 3 a 87 °C.',
      'Registrar temperaturas reales de arranque en la revisión diaria.',
    ],
    escalar: 'Si algún ventilador no arranca a su temperatura, dejar la locomotora fuera de servicio y avisar al supervisor.',
    planos: [{ codigo: 'EL-SIM-021', hoja: 1, titulo: 'Control de ventiladores', url: null }],
  },
];

export const COMPONENTES = [
  {
    id: 'COMP-SIM-GR', codigo: 'GR', nombre: 'Relé de tierra', sistema: 'Protección eléctrica', ubicacion: 'Gabinete de alta tensión',
    palabrasClave: ['ground relay', 'relay', 'rele', 'falla a tierra'],
    funcion: 'Detecta fuga de corriente a tierra en el circuito de tracción y corta la excitación.',
    especificaciones: [
      { nombre: 'Límite tras cuarto reseteo en 1 h', valor: '625 V' },
    ],
    planos: [{ codigo: 'EL-SIM-014', hoja: 3, titulo: 'Circuito de protección a tierra', url: null }],
    procedimientos: ['PROC-SIM-01'],
  },
  {
    id: 'COMP-SIM-FAN1', codigo: 'FAN-1', nombre: 'Ventilador de enfriamiento 1', sistema: 'Enfriamiento', ubicacion: 'Techo, sección de radiadores',
    palabrasClave: ['fan', 'radiador', 'enfriamiento'],
    funcion: 'Primera etapa de enfriamiento forzado del motor diésel.',
    especificaciones: [{ nombre: 'Temperatura de arranque', valor: '78 °C' }],
    planos: [{ codigo: 'EL-SIM-021', hoja: 1, titulo: 'Control de ventiladores', url: null }],
    procedimientos: ['PROC-SIM-02'],
  },
];
