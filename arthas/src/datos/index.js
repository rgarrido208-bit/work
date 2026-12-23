// Contrato de datos. La interfaz y el motor solo conocen estas cinco funciones.
// Para pasar a datos reales se escribe otro objeto con la misma forma (ver
// docs/integracion.md) y se cambia la última línea. Nada más debería cambiar.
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
