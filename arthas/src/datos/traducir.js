// Traduce los documentos de las aplicaciones del taller al contrato de A.R.T.H.A.S.
// Funciones puras: sin red. Regla: lo que no está en el documento queda vacío, y
// lo que no se reconoce pasa tal cual se escribió; aquí no se interpreta nada.

// «LOC-D2304», «D-2304» o «2304» -> «2304». Exacto o null, nunca aproximado.
export function numeroDe(codigo) {
  const texto = String(codigo ?? '').split('·')[0].trim();
  return /^(?:LOC-?)?(?:D-?)?(\d{4})$/i.exec(texto)?.[1] ?? null;
}

// Formas en que las aplicaciones pueden haber guardado la locomotora. El campo es
// texto con sugerencias: si no se elige la sugerencia, queda lo que se tecleó.
export const variantes = (numero) => {
  const formas = [`LOC-D${numero}`, `LOC-D-${numero}`, `D-${numero}`, `D${numero}`];
  return [...formas, ...formas.map((x) => x.toLowerCase()), numero];
};

const vacio = (v) => v == null || String(v).trim() === '';
const texto = (v) => (vacio(v) ? null : String(v).trim());
const aNumero = (v) => (vacio(v) || Number.isNaN(Number(v)) ? null : Number(v));

// Puntos del formulario vigente de Revisión Diaria, en su orden. Sirve para mostrar
// los nombres con tildes y para saber qué quedó sin llenar.
const FORMULARIO = [
  ['presionAceiteMotor', 'Presión aceite motor'],
  ['presionAceiteCompresor', 'Presión aceite compresor'],
  ...[
    'Nivel de aceite de motor', 'Nivel de agua refrigerante', 'Nivel de arena TC', 'Nivel de arena TL', 'Aceite compresor', 'Aceite gobernador',
    'Claxon', 'Campana', 'Alertor', 'Prueba de arenadores', 'Prueba AC vía', 'Fuga de aire por válvulas', 'Estado de accesorios', 'Calefacción',
    'Estado del asiento', 'Funcionamiento y estado de riel', 'Limpia parabrisas', 'Ventana seguridad', 'Vidrios de cabina', 'Funcionamiento de baño (bombeo)',
    'Filtración de aceite', 'Filtración de petróleo', 'Ruido anormal', 'Dispositivo de seguridad', 'Fugas de aire', 'Despichar interenfriador de compresor',
    'Luces de cabina', 'Farolas delanteras', 'Farolas traseras', 'Luces de zanja', 'Numeradores delantero', 'Numeradores trasero', 'Luces de escalón',
    'Luz zona motor', 'Luz zona filtro michiana', 'Luces de plataforma', 'Luces laterales', 'Culateras', 'Luces de instrumentos', 'Luz prueba de fusible',
    'Estado fusible de repuesto', 'Luz zona bomba turbo', 'Revisión de cuarto fresco', 'Estado de jumper', 'Voltaje batería sin carga', 'Voltaje batería con carga',
    'Zapatas', 'Ruedas', 'Rodamiento - Estado', 'Rodamiento - Color', 'Rodamiento - Tapa', 'Boquillas areneras', 'Cables de alta tensión MT', 'Soporte de cables MT',
    'Cilindros de frenos', 'Pasadores chavetas C.F.', 'Tuberías de aire', 'Mangueras de aire', 'Pasadores de amortiguador de tracción', 'Purga depósito N° 1 y 2',
    'Resortes suspensión', 'Ductos de ventilación', 'Seguro chaveta enganche',
  ].map((nombre) => [claveDe(nombre), nombre]),
];

// Misma regla con que la aplicación arma la clave de cada punto.
function claveDe(nombre) {
  return nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// «Ok» es la única palabra de conformidad que usa el taller. Una medida («Full»,
// «66 V») o cualquier otro texto se muestra tal cual, sin darlo por bueno ni por malo.
const resultado = (v) => (/^ok$/i.test(texto(v) ?? '') ? 'ok' : texto(v));

function puntos(doc) {
  const checklist = doc.checklist ?? {};
  const conocidas = new Set(FORMULARIO.map(([clave]) => clave));
  const otras = Object.keys(checklist).filter((clave) => !conocidas.has(clave) && !vacio(checklist[clave]));
  const todos = [
    ['Nivel de combustible', doc.cabecera?.nivelCombustible],
    ...FORMULARIO.map(([clave, nombre]) => [nombre, checklist[clave]]),
    ['Fecha y hora MMI', doc.revisionEstadoFechaHoraMMI],
  ].map(([sistema, v]) => ({ sistema, resultado: resultado(v) }));
  // Con claves de un formulario anterior no se sabe qué puntos tenía esa versión:
  // se muestran los llenados y no se acusa a nadie de haber dejado puntos vacíos.
  if (!otras.length) return todos;
  const nombre = (clave) => clave.charAt(0).toUpperCase() + clave.slice(1).replaceAll('-', ' ');
  return [...todos.filter((x) => x.resultado !== null), ...otras.map((clave) => ({ sistema: nombre(clave), resultado: resultado(checklist[clave]) }))];
}

const instante = (v) => {
  const d = new Date(v ?? NaN);
  return Number.isNaN(d.getTime()) ? null : d;
};
const diaLocal = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

// Une fecha y hora locales. Nunca devuelve un momento posterior al de guardado: el
// formulario propone la fecha en UTC y, de noche en Chile, anota el día siguiente.
function momento(fecha, horas, creadoEn) {
  const creado = instante(creadoEn);
  // La hora más tardía del día: si la revisión cruza la medianoche, es la de inicio.
  const hora = horas.filter((h) => !vacio(h)).sort().at(-1);
  const escrito = vacio(fecha) ? null : instante(`${fecha}T${hora ?? '00:00'}`);
  if (!escrito) return { fecha: creado?.toISOString() ?? null, sinHora: false };
  if (creado && (escrito > creado || (!hora && diaLocal(creado) === fecha))) return { fecha: creado.toISOString(), sinHora: false };
  return { fecha: escrito.toISOString(), sinHora: !hora };
}

// Las firmas (imágenes) no se copian: A.R.T.H.A.S no las necesita.
export function traducirRevision(doc) {
  const c = doc.cabecera ?? {};
  return {
    id: doc.id,
    locomotora: numeroDe(c.locomotora),
    ...momento(c.fecha, [c.inicioRevision, c.finRevision], doc.createdAt),
    inspector: texto(doc.revisorNombre),
    turno: null, // la aplicación no lo registra
    horometro: aNumero(c.horometro),
    kilometraje: aNumero(c.kilometraje),
    items: puntos(doc),
    observaciones: texto(doc.observaciones),
    alarmas: texto(doc.alarmasQTron),
  };
}

const ESPECIALIDADES = { diesel: 'Diésel', electrico: 'Eléctrico', neumatico: 'Neumático', rodado: 'Rodado', estructural: 'Estructural' };

// La aplicación trata un correctivo sin estado como pendiente; aquí igual.
export const estaAbierto = (doc) => doc.estado !== 'finalizado';

// Severidad, código y procedimiento no existen en Correctivo. Las fotos no se copian.
export function traducirFalla(doc) {
  return {
    id: doc.id,
    codigo: null,
    especialidad: ESPECIALIDADES[doc.especialidad] ?? texto(doc.especialidad),
    descripcion: texto(doc.descripcion) ?? 'Sin descripción',
    severidad: null,
    reportada: momento(doc.fecha, [doc.hora], doc.createdAt).fecha,
    procedimientoId: null,
  };
}

// `estado` va tal como está en el maestro de equipos. Hoy todas dicen «OPERATIVO»
// porque es el valor con que se crean, no porque alguien lo actualice; por eso no se
// traduce a «operativa» y la pantalla lo muestra como «Sin clasificar».
export const traducirLocomotora = (doc, fallasAbiertas) => ({
  numero: numeroDe(doc.codigo),
  estado: texto(doc.estado),
  ubicacion: texto(doc.ubicacion),
  actualizado: null, // el maestro no guarda cuándo se editó
  fallasAbiertas,
});
