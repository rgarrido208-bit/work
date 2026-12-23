// Normalización de texto y lectura de números hablados en español.
// Regla de seguridad: un número de locomotora se acepta exacto o no se acepta.
// Nunca se aproxima al "más parecido" de la flota.

export function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)[.,](?=\d{3}\b)/g, '$1') // 2.304 -> 2304
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s-+|-+\s/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Variantes con que el reconocedor de voz suele transcribir "Arthas".
const ACTIVACION = /\b(?:arthas|artas|hartas|harthas|arzas|artaz|artax|artha|arta)\b/g;

// Devuelve lo dicho después de la última mención a "Arthas", o null si no se nombró.
export function despuesDeActivacion(texto) {
  const limpio = normalizar(texto);
  let fin = null;
  for (const m of limpio.matchAll(ACTIVACION)) fin = m.index + m[0].length;
  return fin === null ? null : limpio.slice(fin).trim();
}

const UNIDADES = {
  cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
};
const FIJOS = {
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23,
  veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
};
const DECENAS = { veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const CENTENAS = {
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500,
  seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900,
};

// Lee un número desde la posición i: { valor, largo } o null.
function leerNumero(p, i) {
  const inicio = i;
  let valor = 0;
  let leido = false;

  if (p[i] === 'mil') {
    valor = 1000; i += 1; leido = true;
  } else if (p[i] in UNIDADES && p[i + 1] === 'mil') {
    valor = UNIDADES[p[i]] * 1000; i += 2; leido = true;
  }
  if (p[i] in CENTENAS) {
    valor += CENTENAS[p[i]]; i += 1; leido = true;
  }
  if (p[i] in FIJOS) {
    valor += FIJOS[p[i]]; i += 1; leido = true;
  } else if (p[i] in DECENAS) {
    valor += DECENAS[p[i]]; i += 1; leido = true;
    if (p[i] === 'y' && UNIDADES[p[i + 1]] > 0) {
      valor += UNIDADES[p[i + 1]]; i += 2;
    }
  } else if (p[i] in UNIDADES && !(leido && UNIDADES[p[i]] === 0)) {
    valor += UNIDADES[p[i]]; i += 1; leido = true;
  }
  return leido ? { valor, largo: i - inicio } : null;
}

// Convierte palabras numéricas a dígitos, palabra por palabra.
function aDigitos(palabras) {
  const salida = [];
  for (let i = 0; i < palabras.length; ) {
    const n = leerNumero(palabras, i);
    if (n) {
      salida.push(String(n.valor));
      i += n.largo;
    } else {
      salida.push(palabras[i]);
      i += 1;
    }
  }
  return salida;
}

// Extrae números de 4 cifras: "2304", "2.304", "23 04", "2 3 0 4", "2300 4",
// "dos mil trescientos cuatro", "veintitrés cero cuatro".
// `resto` son las demás palabras, para buscar en la base de conocimiento.
export function extraerNumeros(texto) {
  const p = aDigitos(normalizar(texto).split(' '));
  const esNum = (t) => /^\d+$/.test(t ?? '');
  const numeros = [];
  const resto = [];

  for (let i = 0; i < p.length; ) {
    if (!esNum(p[i])) {
      resto.push(p[i]);
      i += 1;
      continue;
    }
    // Bloque de cifras contiguas; se resuelve completo o se descarta completo.
    let j = i;
    while (esNum(p[j])) j += 1;
    const bloque = p.slice(i, j);
    i = j;

    if (bloque.every((t) => t.length === 4)) numeros.push(...bloque);
    else if (bloque.length === 2 && /^\d\d00$/.test(bloque[0]) && bloque[1].length <= 2) {
      numeros.push(String(Number(bloque[0]) + Number(bloque[1])));
    } else if (bloque.join('').length === 4) numeros.push(bloque.join(''));
    else resto.push(...bloque);
  }
  return { numeros: [...new Set(numeros)], resto };
}

const VACIAS = new Set(
  ('a al ante como con cual cuales de del desde dime dame dar datos debo decir donde e el ella en es esa ese esta este ' +
    'estan frente ha hacer hago hacemos hay informacion la las lo los me mi mostrar muestra muestrame necesito o para por ' +
    'que quiero referencia se ser si sobre su tengo tiene tipo tecnica tecnico un una uno ver y ' +
    'consulta procedimiento procedimientos protocolo evento eventos falla fallas problema tarea ' +
    'componente componentes pieza plano planos codigo locomotora locomotoras maquina estado revision diaria ultima ultimo').split(' '),
);

const raiz = (t) => (t.length > 4 ? t.replace(/(es|s)$/, '') : t);

export const palabrasUtiles = (palabras) => palabras.filter((t) => t && !VACIAS.has(t)).map(raiz);

const coincide = (a, b) => a === b || (Math.min(a.length, b.length) >= 5 && (a.startsWith(b) || b.startsWith(a)));

// Proporción de palabras de la consulta que aparecen en el documento (0 a 1).
export function puntaje(consulta, camposDoc) {
  if (!consulta.length) return 0;
  const doc = normalizar(camposDoc.join(' ')).split(' ').map(raiz);
  return consulta.filter((q) => doc.some((d) => coincide(q, d))).length / consulta.length;
}
