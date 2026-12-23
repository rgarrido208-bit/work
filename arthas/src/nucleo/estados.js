// Aspectos de señal: el color nunca va solo, siempre acompaña a un texto.
const ESTADOS = {
  operativa: { texto: 'Operativa', aspecto: 'verde', voz: 'operativa' },
  operativa_con_restriccion: { texto: 'Con restricción', aspecto: 'ambar', voz: 'operativa con restricción' },
  detenida: { texto: 'Detenida', aspecto: 'rojo', voz: 'detenida' },
};

// Un valor desconocido se muestra tal cual; no se interpreta como operativa.
export const describirEstado = (valor) =>
  ESTADOS[valor] ?? { texto: valor ? `Sin clasificar: ${valor}` : 'Sin estado registrado', aspecto: 'gris', voz: 'sin un estado reconocido' };

// Horas tras las cuales una revisión diaria se considera vencida.
export const HORAS_VIGENCIA = 24;

export function antiguedad(iso, ahora = new Date()) {
  const fecha = new Date(iso);
  if (!iso || Number.isNaN(fecha.getTime())) return { texto: 'sin fecha registrada', vencida: true };
  const horas = Math.floor((ahora - fecha) / 3_600_000);
  if (horas < 0) return { texto: 'con fecha futura, revisar registro', vencida: true };
  const dias = Math.floor(horas / 24);
  const texto =
    horas < 1 ? 'hace menos de una hora' : horas < 24 ? `hace ${horas} ${horas === 1 ? 'hora' : 'horas'}` : `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
  return { texto, vencida: horas >= HORAS_VIGENCIA };
}

export const formatoFecha = (iso, conHora = true) => {
  const fecha = new Date(iso);
  if (!iso || Number.isNaN(fecha.getTime())) return 'Sin fecha';
  return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', year: 'numeric', ...(conHora && { hour: '2-digit', minute: '2-digit', hour12: false }) }).format(fecha);
};
