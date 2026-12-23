// Salida de voz con SpeechSynthesis, con los cuidados que pide Chrome en Android:
// frases cortas (las largas se cortan), voces que cargan tarde y "onend" que a
// veces no llega.

const sintesis = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
export const hayVoz = Boolean(sintesis && window.SpeechSynthesisUtterance);

const PREFERENCIA = ['es-cl', 'es-us', 'es-419', 'es-mx', 'es-ar', 'es-es'];
let turno = 0;
let enCurso = []; // referencia viva: si el navegador la recolecta, se pierde onend

function elegirVoz() {
  const voces = sintesis.getVoices().map((v) => [v, v.lang.toLowerCase().replace('_', '-')]);
  for (const idioma of PREFERENCIA) {
    const hallada = voces.find(([, l]) => l === idioma);
    if (hallada) return hallada[0];
  }
  return voces.find(([, l]) => l.startsWith('es'))?.[0] ?? null;
}
if (hayVoz) sintesis.getVoices(); // inicia la carga

const pronunciable = (t) =>
  t.replace(/ ?°C/g, ' grados').replace(/(\d) V\b/g, '$1 volts').replace(/(\d) A\b/g, '$1 amperes').replace(/km\/h/g, 'kilómetros por hora');

const enFrases = (t) => pronunciable(t).match(/[^.!?:]+[.!?:]*/g)?.map((f) => f.trim()).filter(Boolean) ?? [];

export function callar() {
  turno += 1;
  enCurso = [];
  if (hayVoz) sintesis.cancel();
}

// Resuelve true si terminó de hablar, false si fue interrumpida.
export async function hablar(texto) {
  if (!hayVoz) return true;
  callar();
  const mio = turno;
  const voz = elegirVoz();
  for (const frase of enFrases(texto)) {
    if (mio !== turno) return false;
    await new Promise((listo) => {
      const u = new SpeechSynthesisUtterance(frase);
      u.lang = voz?.lang.replace('_', '-') ?? 'es-US';
      if (voz) u.voice = voz;
      const limite = setTimeout(listo, 3000 + frase.length * 120);
      u.onend = u.onerror = () => {
        clearTimeout(limite);
        listo();
      };
      enCurso.push(u);
      sintesis.speak(u);
    });
  }
  return mio === turno;
}
