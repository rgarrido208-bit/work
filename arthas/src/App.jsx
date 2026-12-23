import { useCallback, useEffect, useRef, useState } from 'react';
import { fuente } from './datos/index.js';
import { abrir, esComandoDePaso, responder } from './nucleo/responder.js';
import { despuesDeActivacion, extraerNumeros } from './nucleo/texto.js';
import { IconoDetener, IconoEnviar, IconoMicrofono } from './ui/iconos.jsx';
import { Flota, Tarjeta } from './ui/Tarjetas.jsx';
import { callar, hablar, hayVoz } from './voz/sintesis.js';
import { hayMicrofono, useReconocimiento } from './voz/useReconocimiento.js';

const EJEMPLOS = ['¿Qué hago con la 2304?', 'Última revisión de la 2302', '¿Qué hacer frente a un evento de relé de tierra?', 'Consulta técnica del componente GR'];
const VENTANA_MS = 8000; // tras decir solo "Arthas", tiempo para hacer la pregunta

// Otras hipótesis del reconocedor se usan solo si la primera no trae número;
// nunca para reemplazar un número por otro.
const elegir = (alternativas) =>
  extraerNumeros(alternativas[0]).numeros.length ? alternativas[0] : alternativas.find((a) => extraerNumeros(a).numeros.length) ?? alternativas[0];

export default function App() {
  const [turnos, setTurnos] = useState([]);
  const [activo, setActivo] = useState(0);
  const [flota, setFlota] = useState([]);
  const [texto, setTexto] = useState('');
  const [conVoz, setConVoz] = useState(hayVoz);
  const [manosLibres, setManosLibres] = useState(false);
  const [hablando, setHablando] = useState(false);
  const [aviso, setAviso] = useState('');
  const contexto = useRef({});
  const libre = useRef(false);
  const abiertaHasta = useRef(0);
  const pedido = useRef(0);
  const panel = useRef(null);

  const alOir = (alternativas) => {
    if (!libre.current) {
      preguntar(elegir(alternativas));
      return true;
    }
    const conNombre = alternativas.map(despuesDeActivacion).filter((x) => x !== null);
    if (conNombre.length) {
      const util = conNombre.filter(Boolean);
      if (util.length) preguntar(elegir(util));
      else {
        abiertaHasta.current = Date.now() + VENTANA_MS;
        decir('Dime.');
      }
      return true;
    }
    if (Date.now() < abiertaHasta.current || (contexto.current.proc && esComandoDePaso(alternativas[0]))) {
      preguntar(elegir(alternativas));
      return true;
    }
    return false; // conversación ajena: se ignora
  };
  const { escuchando, parcial, error, bloqueado, escuchar, detener } = useReconocimiento({ alOir });

  // Mientras habla, el micrófono está cerrado para que no se escuche a sí misma.
  const decir = useCallback(async (voz) => {
    if (conVoz) {
      setHablando(true);
      const termino = await hablar(voz);
      if (!termino) return; // otra acción tomó el control
      setHablando(false);
    }
    if (libre.current) {
      if (abiertaHasta.current > 0) abiertaHasta.current = Date.now() + VENTANA_MS;
      escuchar({ seguir: true });
    }
  }, [conVoz, escuchar]);

  const ejecutar = useCallback(async (pregunta, obtener) => {
    const mio = (pedido.current += 1);
    detener();
    callar();
    setHablando(false);
    setAviso('');
    abiertaHasta.current = 0;
    let r;
    try {
      r = await obtener();
    } catch {
      r = {
        voz: 'No pude consultar los datos.',
        tarjetas: [{ tipo: 'sin_datos', datos: { titulo: 'No se pudo consultar', detalle: 'Revisa la conexión y repite la pregunta. No se muestra información anterior para evitar confusiones.' } }],
        contexto: contexto.current,
      };
    }
    if (mio !== pedido.current) return;
    contexto.current = r.contexto;
    setTurnos((t) => (r.continua && t.length ? [{ ...t[0], ...r }, ...t.slice(1)] : [{ id: mio, pregunta, ...r }, ...t].slice(0, 20)));
    setActivo(0);
    if (!r.continua) panel.current?.scrollTo({ top: 0 });
    decir(r.voz);
  }, [decir, detener]);

  const preguntar = (q) => ejecutar(q, () => responder(q, { fuente, contexto: contexto.current }));
  const abrirDoc = (tipo, id) => ejecutar(`Abrir ${id}`, () => abrir(tipo, id, { fuente, contexto: contexto.current }));

  useEffect(() => {
    fuente.flota().then(setFlota, () => setAviso('No se pudo cargar la flota.'));
    return callar;
  }, []);

  useEffect(() => {
    if (!bloqueado) return;
    libre.current = false;
    setManosLibres(false);
  }, [bloqueado]);

  // Pantalla encendida mientras escucha en manos libres.
  useEffect(() => {
    if (!manosLibres || !navigator.wakeLock) return undefined;
    let bloqueo;
    let vigente = true;
    const pedir = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((b) => (vigente ? (bloqueo = b) : b.release()), () => {});
    };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      vigente = false;
      document.removeEventListener('visibilitychange', pedir);
      bloqueo?.release();
    };
  }, [manosLibres]);

  const tocarMicrofono = () => {
    if (escuchando && !libre.current) return detener();
    callar();
    setHablando(false);
    if (libre.current) abiertaHasta.current = Date.now() + VENTANA_MS; // el toque reemplaza a "Arthas"
    escuchar({ seguir: libre.current });
    return undefined;
  };

  const alternarManosLibres = () => {
    libre.current = !libre.current;
    setManosLibres(libre.current);
    abiertaHasta.current = 0;
    callar();
    setHablando(false);
    if (libre.current) escuchar({ seguir: true });
    else detener();
  };

  const alternarVoz = () => {
    callar();
    setHablando(false);
    setConVoz((v) => !v);
    if (libre.current && !escuchando) escuchar({ seguir: true });
  };

  const enviar = (e) => {
    e.preventDefault();
    const q = texto.trim();
    if (!q) return;
    setTexto('');
    document.activeElement?.blur();
    preguntar(q);
  };

  const actual = turnos[activo];
  const situacion = !hayMicrofono
    ? 'Este navegador no reconoce voz. Usa Chrome o escribe.'
    : error || aviso || (escuchando ? parcial || (manosLibres ? 'Di «Arthas» y tu consulta' : 'Escuchando…') : hablando ? 'Respondiendo. Toca para interrumpir.' : 'Toca y pregunta');

  return (
    <div className="flex h-full flex-col ancho:flex-row-reverse">
      <main ref={panel} className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 ancho:p-6">
        {fuente.simulada && (
          <p className="mb-4 rounded-lg border-2 border-ambar px-4 py-2 text-lg font-semibold text-ambar">Datos simulados. No usar para trabajo real.</p>
        )}

        {actual ? (
          <>
            <div className="mb-4 flex items-start gap-3">
              <p className="min-w-0 flex-1 self-center text-xl text-tenue">«{actual.pregunta}»</p>
              <button className="boton" onClick={() => { setTurnos([]); contexto.current = {}; callar(); setHablando(false); }}>Inicio</button>
            </div>
            <div className="space-y-4">
              {actual.tarjetas.map((t, i) => <Tarjeta key={`${actual.id}-${i}`} tarjeta={t} preguntar={preguntar} abrirDoc={abrirDoc} />)}
            </div>
            {turnos.length > 1 && (
              <section className="mt-8">
                <h2 className="mb-3 font-rotulo text-2xl font-bold">Consultas de esta sesión</h2>
                <div className="flex flex-wrap gap-3">
                  {turnos.map((t, i) => i !== activo && (
                    <button key={t.id} className="boton py-2 text-left" onClick={() => { setActivo(i); panel.current?.scrollTo({ top: 0 }); }}>{t.pregunta}</button>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            <h2 className="titulo mb-3">Flota</h2>
            <Flota datos={flota} preguntar={preguntar} />
            <h2 className="titulo mb-3 mt-8">Prueba preguntando</h2>
            <div className="grid gap-3 xl:grid-cols-2">
              {EJEMPLOS.map((q) => <button key={q} className="boton !justify-start py-3 text-left" onClick={() => preguntar(q)}>{q}</button>)}
            </div>
          </>
        )}
      </main>

      <aside className="flex flex-none flex-col gap-4 border-t-2 border-borde bg-panel p-4 ancho:w-[23rem] ancho:border-r-2 ancho:border-t-0 ancho:p-6">
        <header className="hidden ancho:block bajo:!hidden">
          <h1 className="font-rotulo text-5xl font-bold leading-none tracking-wide">A.R.T.H.A.S</h1>
          <p className="mt-2 text-lg leading-snug text-tenue">Asistente de Revisiones Técnicas, Historial y Averías de Sistemas</p>
        </header>

        <div className="flex min-h-0 items-center gap-5 ancho:flex-1 ancho:flex-col ancho:justify-center">
          <button
            onClick={tocarMicrofono}
            disabled={!hayMicrofono}
            aria-label={escuchando && !manosLibres ? 'Dejar de escuchar' : 'Hablar con ARTHAS'}
            className={`grid h-28 w-28 flex-none place-items-center rounded-full disabled:opacity-40 ancho:h-44 ancho:w-44 bajo:!h-20 bajo:!w-20 ${escuchando ? 'mic-escuchando bg-accion text-black' : 'bg-tinta text-black active:bg-accion'}`}
          >
            {escuchando && !manosLibres ? <IconoDetener tam={64} /> : <IconoMicrofono tam={72} />}
          </button>
          <p role="status" className={`min-w-0 flex-1 text-xl font-semibold ancho:min-h-20 bajo:!min-h-0 ancho:flex-none ancho:text-center ${error || !hayMicrofono ? 'text-ambar' : ''}`}>{situacion}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 bajo:hidden">
          <button className={`boton !px-2 ${manosLibres ? '!border-accion !bg-accion !text-black' : ''}`} aria-pressed={manosLibres} onClick={alternarManosLibres} disabled={!hayMicrofono}>Manos libres</button>
          <button className="boton !px-2" aria-pressed={conVoz} onClick={alternarVoz} disabled={!hayVoz}>{conVoz ? 'Voz activada' : 'Voz apagada'}</button>
        </div>

        <form onSubmit={enviar} className="flex gap-3">
          <label htmlFor="consulta" className="sr-only">Escribe tu consulta</label>
          <input
            id="consulta" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" enterKeyHint="send" placeholder="Escribe tu consulta"
            className="h-14 min-w-0 flex-1 rounded-lg border-2 border-borde bg-fondo px-4 text-lg text-tinta placeholder:text-tenue"
          />
          <button className="boton !px-4" aria-label="Enviar"><IconoEnviar /></button>
        </form>
      </aside>
    </div>
  );
}
