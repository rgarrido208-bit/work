// Contrato de datos. La interfaz y el motor solo conocen estas cinco funciones.
// Datos reales: firebase.js ya cumple esta forma. Para activarlo (ver
// docs/integracion.md) se cambia la última línea por estas dos:
//   import { fuenteFirebase } from './firebase.js';
//   export const fuente = fuenteFirebase();
//
//   locomotora(numero)      -> locomotora | null
//   ultimaRevision(numero)  -> revisión más reciente | null
//   flota()                 -> locomotora[]
//   procedimientos()        -> procedimiento[]
//   componentes()           -> componente[]

import { COMPONENTES, LOCOMOTORAS, PROCEDIMIENTOS, REVISIONES } from './simulados.js';

export const fuenteSimulada = {
  simulada: true,
  async locomotora(numero) {
    return LOCOMOTORAS.find((l) => l.numero === numero) ?? null;
  },
  async ultimaRevision(numero) {
    return REVISIONES.filter((r) => r.locomotora === numero).sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null;
  },
  async flota() {
    return LOCOMOTORAS;
  },
  async procedimientos() {
    return PROCEDIMIENTOS;
  },
  async componentes() {
    return COMPONENTES;
  },
};

export const fuente = fuenteSimulada;
