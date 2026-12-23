import { useEffect, useRef } from 'react';
import { antiguedad, describirEstado, formatoFecha } from '../nucleo/estados.js';
import { Aspecto, Placa } from './Placa.jsx';

const SEVERIDAD = {
  alta: { texto: 'Alta', aspecto: 'rojo' },
  media: { texto: 'Media', aspecto: 'ambar' },
  baja: { texto: 'Baja', aspecto: 'gris' },
};
const RESULTADO = {
  ok: { texto: 'Conforme', color: 'text-verde' },
  observado: { texto: 'Observado', color: 'text-ambar' },
  falla: { texto: 'Falla', color: 'text-rojo' },
};
const numero = new Intl.NumberFormat('es-CL');

const Fuente = ({ children }) => <p className="mt-5 border-t border-borde pt-3 text-base text-tenue">Fuente: {children}</p>;

function Vigencia({ fecha, sinHora }) {
  const a = antiguedad(fecha);
  return (
    <p className="text-lg">
      {formatoFecha(fecha, !sinHora)} <span className={a.vencida ? 'font-semibold text-ambar' : 'text-tenue'}>({a.texto}{a.vencida ? ', vencida' : ''})</span>
    </p>
  );
}

function Planos({ planos = [] }) {
  if (!planos.length) return <p className="text-lg text-tenue">Sin planos asociados.</p>;
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {planos.map((p) => {
        const texto = (
          <span className="block min-w-0 text-left">
            <span className="block font-rotulo text-2xl font-bold">{p.codigo}, hoja {p.hoja}</span>
            <span className="block text-base font-normal text-tenue">{p.titulo}{p.url ? '' : ' (sin archivo enlazado)'}</span>
          </span>
        );
        return (
          <li key={`${p.codigo}-${p.hoja}`}>
            {p.url?.startsWith('https://') ? (
              <a href={p.url} target="_blank" rel="noreferrer" className="boton w-full !justify-start border-accion py-3">{texto}</a>
            ) : (
              <div className="rounded-lg border-2 border-dashed border-borde px-5 py-3">{texto}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Estado({ datos: { loco, revision }, preguntar }) {
  const e = describirEstado(loco.estado);
  const fallas = loco.fallasAbiertas ?? [];
  return (
    <article className="tarjeta">
      <div className="flex flex-wrap items-center gap-4">
        <Placa numero={loco.numero} grande />
        <div>
          <Aspecto {...e} />
          <p className="mt-2 text-lg text-tenue">{loco.ubicacion ?? 'Ubicación no registrada'}</p>
        </div>
      </div>

      <h3 className="mt-6 font-rotulo text-2xl font-bold">{loco.fallasAbiertas === null ? 'Registro de fallas no conectado' : fallas.length ? `Fallas abiertas: ${fallas.length}` : 'Sin fallas abiertas registradas'}</h3>
      <ul className="divide-y divide-borde">
        {fallas.map((f) => {
          const s = SEVERIDAD[f.severidad] ?? { texto: f.severidad ?? 'Sin clasificar', aspecto: 'gris' };
          return (
            <li key={f.id ?? f.codigo} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <Aspecto {...s} />
              <span className="min-w-0 flex-1 basis-60 text-xl font-semibold">
                {f.descripcion}
                <span className="block text-base font-normal text-tenue">{[f.codigo, f.especialidad, `reportada ${antiguedad(f.reportada).texto}`].filter(Boolean).join(', ')}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <h3 className="mt-5 font-rotulo text-2xl font-bold">Última revisión diaria</h3>
      {revision ? <Vigencia fecha={revision.fecha} sinHora={revision.sinHora} /> : <p className="text-lg text-ambar">No hay revisiones registradas.</p>}

      <div className="mt-5 flex flex-wrap gap-3">
        <button className="boton" onClick={() => preguntar(`Última revisión de la ${loco.numero}`)}>Ver revisión</button>
        {fallas.length > 0 && <button className="boton" onClick={() => preguntar(`¿Qué hago con la ${loco.numero}?`)}>Qué hacer</button>}
      </div>
      <Fuente>Revisiones Diarias, actualizado {antiguedad(loco.actualizado).texto}</Fuente>
    </article>
  );
}

function Revision({ datos: r, preguntar }) {
  return (
    <article className="tarjeta">
      <div className="flex flex-wrap items-center gap-4">
        <Placa numero={r.locomotora} grande />
        <div>
          <h2 className="titulo">Última revisión diaria</h2>
          <Vigencia fecha={r.fecha} sinHora={r.sinHora} />
        </div>
      </div>
      {/* Antes de la lista: aquí se anotan las fallas y la lista pasa de 60 puntos. */}
      {r.observaciones && <p className="mt-5 whitespace-pre-line text-xl"><span className="text-tenue">Observaciones: </span>{r.observaciones}</p>}
      {r.alarmas && <p className="mt-5 whitespace-pre-line text-xl"><span className="text-tenue">Alarmas: </span>{r.alarmas}</p>}
      <ul className="mt-5 divide-y divide-borde">
        {(r.items ?? []).map((x) => {
          const res = RESULTADO[x.resultado] ?? { texto: x.resultado ?? 'Sin dato', color: 'text-tenue' };
          return (
            <li key={x.sistema} className="flex gap-4 py-3 text-xl">
              <span className="min-w-0 flex-1">
                {x.sistema}
                {x.nota && <span className="block text-lg text-tenue">{x.nota}</span>}
              </span>
              <span className={`font-semibold ${res.color}`}>{res.texto}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ['Horómetro', r.horometro != null ? `${numero.format(r.horometro)} h` : 'Sin dato'],
          ['Kilometraje', r.kilometraje != null ? `${numero.format(r.kilometraje)} km` : 'Sin dato'],
          ['Turno', r.turno ?? 'Sin dato'],
          ['Inspector', r.inspector ?? 'Sin dato'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-base text-tenue">{k}</dt>
            <dd className="text-xl font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5"><button className="boton" onClick={() => preguntar(`Estado de la ${r.locomotora}`)}>Ver estado</button></div>
      <Fuente>Revisiones Diarias, registro {r.id}</Fuente>
    </article>
  );
}

function Procedimiento({ datos: p, paso = 0, preguntar }) {
  const fin = paso >= p.pasos.length;
  const actual = useRef(null);
  useEffect(() => {
    if (paso > 0) actual.current?.scrollIntoView({ block: 'center' });
  }, [paso]);
  return (
    <article className="tarjeta">
      <h2 className="titulo">{p.titulo}</h2>
      <p className="text-lg text-tenue">{p.codigo}, versión {p.version ?? 'sin registrar'}</p>

      {p.advertencias?.length > 0 && (
        <div className="mt-4 rounded-lg bg-ambar p-4 text-black">
          <h3 className="font-rotulo text-2xl font-bold">Antes de comenzar</h3>
          <ul className="ml-5 list-disc text-xl font-semibold">{p.advertencias.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}

      <ol className="mt-5 space-y-2">
        {p.pasos.map((texto, i) => (
          <li
            key={texto}
            ref={i === paso ? actual : undefined}
            aria-current={i === paso ? 'step' : undefined}
            className={`flex gap-4 rounded-lg p-3 text-xl ${i === paso ? 'bg-accion font-semibold text-black' : i < paso ? 'text-tenue' : ''}`}
          >
            <span className="w-8 flex-none text-right font-rotulo text-3xl font-bold leading-7">{i + 1}</span>
            <span className="min-w-0">{texto}{i < paso && <span className="sr-only"> (leído)</span>}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex flex-wrap gap-3">
        {!fin && <button className="boton" onClick={() => preguntar('siguiente')}>Siguiente paso</button>}
        {!fin && <button className="boton" onClick={() => preguntar('repite')}>Repetir</button>}
      </div>

      {p.escalar && <p className="mt-5 text-xl font-semibold">{p.escalar}</p>}
      <h3 className="mb-2 mt-6 font-rotulo text-2xl font-bold">Planos</h3>
      <Planos planos={p.planos} />
      <Fuente>Dashboard Transap, documento {p.id}</Fuente>
    </article>
  );
}

function Componente({ datos: c, abrirDoc }) {
  return (
    <article className="tarjeta">
      <h2 className="titulo">{c.nombre}</h2>
      <p className="text-lg text-tenue">Código {c.codigo}, {c.sistema}</p>
      <p className="mt-4 text-xl">{c.funcion}</p>
      <dl className="mt-4 divide-y divide-borde text-xl">
        {[{ nombre: 'Ubicación', valor: c.ubicacion }, ...(c.especificaciones ?? [])].map((x) => (
          <div key={x.nombre} className="flex flex-wrap justify-between gap-x-6 py-3">
            <dt className="text-tenue">{x.nombre}</dt>
            <dd className="font-semibold">{x.valor ?? 'Sin dato'}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mb-2 mt-5 font-rotulo text-2xl font-bold">Planos</h3>
      <Planos planos={c.planos} />
      {c.procedimientos?.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-3">
          {c.procedimientos.map((id) => <button key={id} className="boton" onClick={() => abrirDoc('procedimiento', id)}>Procedimiento {id}</button>)}
        </div>
      )}
      <Fuente>Dashboard Transap, documento {c.id}</Fuente>
    </article>
  );
}

export function Flota({ datos, preguntar }) {
  return (
    <ul className="grid gap-4 xl:grid-cols-2">
      {datos.map((l) => (
        <li key={l.numero}>
          <button className="tarjeta flex w-full flex-wrap items-center gap-4 border-2 border-borde text-left active:bg-borde" onClick={() => preguntar(`Estado de la ${l.numero}`)}>
            <Placa numero={l.numero} />
            <span>
              <Aspecto {...describirEstado(l.estado)} />
              <span className="mt-1 block text-lg text-tenue">{l.fallasAbiertas === null ? 'Fallas no conectadas' : l.fallasAbiertas?.length ? `Fallas abiertas: ${l.fallasAbiertas.length}` : 'Sin fallas abiertas'}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Opciones({ datos, parcial, abrirDoc }) {
  return (
    <article className="tarjeta">
      <h2 className="titulo">{parcial ? 'No encontré exactamente eso' : '¿Cuál necesitas?'}</h2>
      {parcial && <p className="mt-1 text-xl text-tenue">Lo más cercano en la base de conocimiento:</p>}
      <div className="mt-4 grid gap-3">
        {datos.map((o) => (
          <button key={o.id} className="boton !justify-start py-3 text-left" onClick={() => abrirDoc(o.tipo, o.id)}>{o.titulo} <span className="font-normal text-tenue">{o.codigo}</span></button>
        ))}
      </div>
    </article>
  );
}

function SinDatos({ datos, preguntar }) {
  return (
    <article className="tarjeta border-2 border-dashed border-ambar">
      <h2 className="titulo">{datos.titulo}</h2>
      <p className="mt-2 text-xl">{datos.detalle}</p>
      {datos.sugerencias?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">{datos.sugerencias.map((s) => <button key={s} className="boton" onClick={() => preguntar(s)}>{s}</button>)}</div>
      )}
    </article>
  );
}

const VISTAS = { estado: Estado, revision: Revision, procedimiento: Procedimiento, componente: Componente, flota: Flota, opciones: Opciones, sin_datos: SinDatos };

export function Tarjeta({ tarjeta, ...acciones }) {
  const Vista = VISTAS[tarjeta.tipo];
  return Vista ? <Vista datos={tarjeta.datos} paso={tarjeta.paso} parcial={tarjeta.parcial} {...acciones} /> : null;
}
