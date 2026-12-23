// Motor local de A.R.T.H.A.S: interpreta la consulta, pide los datos a la fuente
// y arma la respuesta. Todo dato de la respuesta sale de la fuente; aquí no se
// redacta ni se completa contenido técnico.
//
// Respuesta: { voz, tarjetas, contexto }
//   voz       texto corto para leer en voz alta
//   tarjetas  [{ tipo, datos }] que dibuja la interfaz
//   contexto  { loco, proc, paso, en } para "¿y la última revisión?" o "siguiente"

import { antiguedad, describirEstado } from './estados.js';
import { despuesDeActivacion, extraerNumeros, normalizar, palabrasUtiles, puntaje } from './texto.js';

const SEGURO = 0.6; // desde aquí el documento se abre directo
const POSIBLE = 0.3; // desde aquí solo se ofrece como opción, a confirmar por el técnico
const MINUTOS_CONTEXTO = 3;

const PIDE = {
  accion: /\b(que (hacer|hago|hacemos|debo)|procedimientos?|protocolos?|como (se|puedo|debo))\b/,
  revision: /\b(revision(es)?|revisada|revisaron|inspeccion|horometro|kilometraje|checklist)\b/,
  estado: /\b(estado|como esta|situacion|condicion)\b/,
  componente: /\b(componentes?|planos?|piezas?|codigo|consulta tecnica|donde (esta|va|queda)|que es)\b/,
  flota: /\b(flota|todas|que locomotoras|cuales locomotoras|cuantas locomotoras|resumen)\b/,
  siguiente: /^(el |la |paso )?(siguiente|proximo)( paso)?$|^(continua|continuar|sigue|avanza)$/,
  repetir: /^(repite|repetir|repitelo|otra vez|de nuevo)( .*)?$/,
};

const lista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
const plural = (n, uno, varios) => (n === 1 ? `una ${uno}` : `${n} ${varios}`);

// Distinto de «no tiene fallas»: la fuente no pudo consultarlas porque no está conectada.
const SIN_REGISTRO_FALLAS = 'El registro de fallas no está conectado.';

function vozEstado(loco, revision, ahora) {
  const fallas = loco.fallasAbiertas ?? [];
  const partes = [`La ${loco.numero} está ${describirEstado(loco.estado).voz}.`];
  partes.push(
    loco.fallasAbiertas === null
      ? SIN_REGISTRO_FALLAS
      : fallas.length
      ? `Tiene ${plural(fallas.length, 'falla abierta', 'fallas abiertas')}: ${lista(fallas.map((f) => f.descripcion.toLowerCase()))}.`
      : 'No tiene fallas abiertas registradas.',
  );
  if (!revision) partes.push('No encontré revisiones diarias.');
  else {
    const a = antiguedad(revision.fecha, ahora);
    partes.push(`Última revisión ${a.texto}.${a.vencida ? ' Atención, está vencida.' : ''}`);
  }
  return partes.join(' ');
}

function vozRevision(revision, ahora) {
  const a = antiguedad(revision.fecha, ahora);
  const items = revision.items ?? [];
  const malos = items.filter((x) => x.resultado === 'falla' || x.resultado === 'observado');
  const conformes = items.filter((x) => x.resultado === 'ok').length;
  const vacios = items.filter((x) => !x.resultado).length;
  const anotados = items.length - conformes - vacios - malos.length;
  return [
    `Última revisión de la ${revision.locomotora}, ${a.texto}.`,
    a.vencida ? 'Atención, está vencida.' : '',
    malos.length ? `Con observaciones en ${lista(malos.map((x) => x.sistema.toLowerCase()))}.` : '',
    !items.length ? 'No tiene puntos de revisión registrados.' : '',
    items.length && conformes === items.length ? 'Todos los puntos conformes.' : '',
    anotados || vacios ? `${conformes} de ${items.length} puntos conformes.` : '',
    anotados ? `${anotados} con medida o texto anotado.` : '',
    vacios ? `${vacios} sin llenar.` : '',
    revision.observaciones ? `Observaciones: ${revision.observaciones}` : '',
    revision.alarmas ? `Alarmas: ${revision.alarmas}` : '',
  ].filter(Boolean).join(' ');
}

const vozProcedimiento = (p) =>
  `${p.titulo}. ${p.pasos.length} pasos. ${p.advertencias?.length ? `Antes de comenzar: ${p.advertencias.join(' ')} ` : ''}Paso 1: ${p.pasos[0]} Di siguiente para continuar.`;

const vozComponente = (c) =>
  `${c.nombre}, código ${c.codigo}. Ubicación: ${c.ubicacion}. ${c.planos?.length ? `Referencia en plano ${c.planos[0].codigo}, hoja ${c.planos[0].hoja}.` : 'Sin plano asociado.'}`;

const sinDatos = (titulo, detalle, sugerencias = []) => ({ tipo: 'sin_datos', datos: { titulo, detalle, sugerencias } });

// Busca en procedimientos y componentes. Si dos empatan, devuelve ambos para que
// el técnico elija: no se decide por él.
async function buscar(fuente, palabras, prefiereComponente) {
  if (!palabras.length) return [];
  const [procs, comps] = await Promise.all([fuente.procedimientos(), fuente.componentes()]);
  const evaluar = (tipo, docs, campos) =>
    docs.map((d) => ({ tipo, datos: d, p: puntaje(palabras, campos(d)) })).filter((x) => x.p >= POSIBLE);

  const a = evaluar('procedimiento', procs, (d) => [d.codigo, d.titulo, ...(d.palabrasClave ?? [])]);
  const b = evaluar('componente', comps, (d) => [d.codigo, d.nombre, ...(d.palabrasClave ?? [])]);
  const [primero, segundo] = prefiereComponente ? [b, a] : [a, b];
  const candidatos = [primero, segundo].find((xs) => xs.some((x) => x.p >= SEGURO)) ?? [...primero, ...segundo];
  const mejor = Math.max(0, ...candidatos.map((x) => x.p));
  return candidatos.filter((x) => x.p === mejor);
}

// "Siguiente" y "repite" son frases exactas: valen sin nombrar a ARTHAS en manos libres.
export const esComandoDePaso = (texto) => [PIDE.siguiente, PIDE.repetir].some((re) => re.test(normalizar(texto)));

export async function responder(consulta, { fuente, contexto = {}, ahora = new Date() }) {
  const frase = despuesDeActivacion(consulta) ?? normalizar(consulta);
  const vigente = contexto.en && ahora - contexto.en < MINUTOS_CONTEXTO * 60_000;
  const ctx = (nuevo) => ({ ...contexto, ...nuevo, en: ahora.getTime() });

  // Lectura paso a paso de un procedimiento abierto (sin vencimiento: el paso puede tomar rato).
  if (contexto.proc && (PIDE.siguiente.test(frase) || PIDE.repetir.test(frase))) {
    const p = (await fuente.procedimientos()).find((x) => x.id === contexto.proc);
    if (p) {
      const avanzar = PIDE.siguiente.test(frase);
      const paso = avanzar ? contexto.paso + 1 : contexto.paso;
      const fin = paso >= p.pasos.length;
      return {
        voz: fin ? `Fin del procedimiento. ${p.escalar ?? ''}`.trim() : `Paso ${paso + 1}: ${p.pasos[paso]}`,
        tarjetas: [{ tipo: 'procedimiento', datos: p, paso: Math.min(paso, p.pasos.length) }],
        contexto: ctx({ proc: p.id, paso: Math.min(paso, p.pasos.length) }),
        continua: true,
      };
    }
  }

  const { numeros, resto } = extraerNumeros(frase);
  const utiles = palabrasUtiles(resto);

  if (!numeros.length && PIDE.flota.test(frase)) {
    const flota = await fuente.flota();
    const conFalla = flota.filter((l) => l.fallasAbiertas?.length);
    const sinRegistro = flota.some((l) => l.fallasAbiertas === null);
    return {
      voz: `${flota.length} locomotoras registradas. ${conFalla.length ? `Con fallas abiertas: ${lista(conFalla.map((l) => l.numero))}.` : sinRegistro ? SIN_REGISTRO_FALLAS : 'Ninguna con fallas abiertas.'}`,
      tarjetas: [{ tipo: 'flota', datos: flota }],
      contexto,
    };
  }

  // Consulta de conocimiento, sola o cruzada con una locomotora.
  const hallados = await buscar(fuente, utiles, PIDE.componente.test(frase));
  if (!numeros.length && hallados.length) return respuestaConocimiento(hallados, ctx);

  // Sin número: se usa la última locomotora consultada solo si es reciente, y se dice cuál es.
  let locos = numeros;
  if (!locos.length && !utiles.length && vigente && contexto.loco && (PIDE.revision.test(frase) || PIDE.estado.test(frase) || PIDE.accion.test(frase))) {
    locos = [contexto.loco];
  }

  if (!locos.length) {
    const flota = await fuente.flota();
    if (!utiles.length && (PIDE.revision.test(frase) || PIDE.estado.test(frase))) {
      return {
        voz: '¿De qué locomotora?',
        tarjetas: [sinDatos('¿De qué locomotora?', 'Di o toca el número.', flota.map((l) => `${PIDE.revision.test(frase) ? 'Última revisión' : 'Estado'} de la ${l.numero}`))],
        contexto,
      };
    }
    return {
      voz: 'No encontré eso en mis registros.',
      tarjetas: [sinDatos('Sin resultados', `No hay registros que respondan a «${consulta.trim()}». Prueba con el número de locomotora, el nombre de la falla o el código del componente.`)],
      contexto,
      sinResolver: true, // punto de entrada para el asistente con IA en el servidor
    };
  }

  const voces = [];
  const tarjetas = [];
  let nuevo = { loco: locos.at(-1), proc: null, paso: 0 };

  for (const numero of locos) {
    const [loco, revision] = await Promise.all([fuente.locomotora(numero), fuente.ultimaRevision(numero)]);
    if (!loco) {
      const flota = await fuente.flota();
      voces.push(`No tengo registros de la ${numero}.`);
      tarjetas.push(sinDatos(`Sin registros de la ${numero}`, 'Ese número no está en la base de datos. Verifica si se escuchó bien.', flota.map((l) => `Estado de la ${l.numero}`)));
      nuevo = { ...nuevo, loco: null };
      continue;
    }

    if (PIDE.accion.test(frase)) {
      const cruzado = await procedimientosDeLoco(fuente, loco, hallados);
      voces.push(cruzado.voz);
      tarjetas.push(...cruzado.tarjetas, { tipo: 'estado', datos: { loco, revision } });
      if (cruzado.proc) nuevo = { ...nuevo, proc: cruzado.proc, paso: 0 };
    } else if (PIDE.revision.test(frase)) {
      if (revision) {
        voces.push(vozRevision(revision, ahora));
        tarjetas.push({ tipo: 'revision', datos: revision });
      } else {
        voces.push(`La ${numero} no tiene revisiones diarias registradas.`);
        tarjetas.push(sinDatos(`Sin revisiones de la ${numero}`, 'La locomotora existe, pero no hay revisiones diarias asociadas.'));
      }
    } else {
      voces.push(vozEstado(loco, revision, ahora));
      tarjetas.push({ tipo: 'estado', datos: { loco, revision } });
    }
  }
  return { voz: voces.join(' '), tarjetas, contexto: ctx(nuevo) };
}

function respuestaConocimiento(hallados, ctx) {
  const parcial = hallados[0].p < SEGURO;
  if (hallados.length > 1 || parcial) {
    return {
      voz: parcial ? 'No encontré exactamente eso. Revisa si te sirve lo que muestro.' : `Encontré ${hallados.length} coincidencias. ¿Cuál necesitas?`,
      tarjetas: [{ tipo: 'opciones', parcial, datos: hallados.map(({ tipo, datos }) => ({ tipo, id: datos.id, codigo: datos.codigo, titulo: datos.titulo ?? datos.nombre })) }],
      contexto: ctx({}),
    };
  }
  const [{ tipo, datos }] = hallados;
  return tipo === 'procedimiento'
    ? { voz: vozProcedimiento(datos), tarjetas: [{ tipo, datos, paso: 0 }], contexto: ctx({ proc: datos.id, paso: 0 }) }
    : { voz: vozComponente(datos), tarjetas: [{ tipo, datos }], contexto: ctx({ proc: null }) };
}

// "¿Qué hago con la 2304?": procedimientos enlazados por código a sus fallas abiertas,
// salvo que la frase nombre un procedimiento específico.
async function procedimientosDeLoco(fuente, loco, hallados) {
  const nombrados = hallados.filter((x) => x.tipo === 'procedimiento' && x.p >= SEGURO).map((x) => x.datos);
  const fallas = loco.fallasAbiertas ?? [];
  const todos = await fuente.procedimientos();
  const deFallas = todos.filter((p) => fallas.some((f) => f.procedimientoId === p.id));
  const procs = nombrados.length ? nombrados : deFallas;
  const sinProc = nombrados.length ? [] : fallas.filter((f) => !todos.some((p) => p.id === f.procedimientoId));
  const aviso = sinProc.length
    ? [sinDatos('Falla sin procedimiento asociado', lista(sinProc.map((f) => f.descripcion)) + '. Consulta al supervisor.')]
    : [];

  if (!procs.length) {
    return {
      voz: loco.fallasAbiertas === null ? SIN_REGISTRO_FALLAS : fallas.length ? `Las fallas de la ${loco.numero} no tienen un procedimiento asociado.` : `La ${loco.numero} no tiene fallas abiertas registradas.`,
      tarjetas: aviso,
    };
  }
  return {
    voz: `Para la ${loco.numero}: ${vozProcedimiento(procs[0])}`,
    tarjetas: [...procs.map((p) => ({ tipo: 'procedimiento', datos: p, paso: 0 })), ...aviso],
    proc: procs[0].id,
  };
}

// Apertura directa por id, para botones de la interfaz.
export async function abrir(tipo, id, { fuente, contexto = {}, ahora = new Date() }) {
  const docs = await (tipo === 'procedimiento' ? fuente.procedimientos() : fuente.componentes());
  const datos = docs.find((d) => d.id === id);
  if (!datos) return { voz: 'Ese documento no está disponible.', tarjetas: [sinDatos('Documento no disponible', `No existe ${id} en la base de conocimiento.`)], contexto };
  return respuestaConocimiento([{ tipo, datos, p: 1 }], (nuevo) => ({ ...contexto, ...nuevo, en: ahora.getTime() }));
}
