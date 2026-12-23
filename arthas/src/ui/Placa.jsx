// Placa numérica de cabina: el dato que más importa no confundir.
export function Placa({ numero, grande = false }) {
  return (
    <span
      className={`inline-block rounded-md border-4 border-black bg-placa px-3 font-rotulo font-bold tabular-nums tracking-wide text-black ring-2 ring-borde ${
        grande ? 'text-7xl leading-[1.1]' : 'text-5xl leading-[1.15]'
      }`}
    >
      {numero}
    </span>
  );
}

const FONDO = { verde: 'bg-verde', ambar: 'bg-ambar', rojo: 'bg-rojo', gris: 'bg-gris' };

// Aspecto de señal con su texto. El color nunca es la única pista.
export function Aspecto({ aspecto, texto }) {
  return (
    <span className={`inline-flex items-center rounded-md px-4 py-1.5 font-rotulo text-2xl font-bold text-black ${FONDO[aspecto]}`}>
      {texto}
    </span>
  );
}
