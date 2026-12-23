import { useCallback, useEffect, useRef, useState } from 'react';

const Reconocedor = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;
export const hayMicrofono = Boolean(Reconocedor);

const ERRORES = {
  'not-allowed': 'El micrófono está bloqueado. Actívalo en los permisos del sitio en Chrome.',
  'service-not-allowed': 'Este navegador no permite reconocimiento de voz. Usa Chrome.',
  'audio-capture': 'No se detecta micrófono.',
  network: 'El dictado necesita internet. Puedes escribir la consulta.',
  'language-not-supported': 'El español no está disponible para dictado en este equipo.',
};
const DEFINITIVOS = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported']);

// Una frase por sesión (continuous = false): en Chrome para Android el modo
// continuo repite resultados. El manos libres se logra reiniciando la sesión.
export function useReconocimiento({ alOir }) {
  const [escuchando, setEscuchando] = useState(false);
  const [parcial, setParcial] = useState('');
  const [error, setError] = useState('');
  const [bloqueado, setBloqueado] = useState(false);
  const sesion = useRef(null);
  const continuo = useRef(false);
  const espera = useRef(0);
  const fallos = useRef(0);
  const oyente = useRef(alOir);
  oyente.current = alOir;

  const detener = useCallback(() => {
    continuo.current = false;
    clearTimeout(espera.current);
    const r = sesion.current;
    sesion.current = null;
    r?.abort();
    setEscuchando(false);
    setParcial('');
  }, []);

  const escuchar = useCallback(({ seguir = false } = {}) => {
    if (!Reconocedor) return;
    clearTimeout(espera.current);
    sesion.current?.abort();
    continuo.current = seguir;
    setError('');
    setBloqueado(false);
    setParcial('');

    const r = new Reconocedor();
    r.lang = 'es-CL';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 4;
    let alternativas = [];

    r.onresult = (e) => {
      const ultimo = e.results[e.results.length - 1];
      setParcial(ultimo[0].transcript);
      if (ultimo.isFinal) alternativas = Array.from(ultimo, (a) => a.transcript.trim()).filter(Boolean);
    };
    r.onerror = (e) => {
      if (sesion.current !== r) return;
      if (ERRORES[e.error]) setError(ERRORES[e.error]);
      if (DEFINITIVOS.has(e.error)) {
        continuo.current = false;
        setBloqueado(true);
      }
      if (e.error === 'network') fallos.current += 1;
      else if (e.error === 'no-speech' && !continuo.current) setError('No escuché nada. Toca el micrófono y habla cerca de la tablet.');
    };
    r.onend = () => {
      if (sesion.current !== r) return; // reemplazada o detenida a propósito
      sesion.current = null;
      setEscuchando(false);
      setParcial('');
      if (alternativas.length) fallos.current = 0;
      const atendido = alternativas.length > 0 && oyente.current(alternativas);
      // Si la frase no era para ARTHAS, sigue atento. Con red caída, espera cada vez más.
      if (!atendido && continuo.current) {
        espera.current = setTimeout(() => escuchar({ seguir: true }), Math.min(300 * 2 ** fallos.current, 20_000));
      }
    };

    sesion.current = r;
    try {
      r.start();
      setEscuchando(true);
    } catch {
      sesion.current = null;
      setError('No se pudo abrir el micrófono. Inténtalo de nuevo.');
    }
  }, []);

  useEffect(() => detener, [detener]);

  return { escuchando, parcial, error, bloqueado, escuchar, detener };
}
