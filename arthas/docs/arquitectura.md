# Arquitectura

## Decisión central

**La IA elige qué consultar; nunca escribe el dato.** Estados, fechas, fallas, pasos y planos llegan a la pantalla directamente desde la base de datos. Así un error de la IA puede traer la ficha equivocada, que se ve en la placa y el título, pero no puede inventar un valor dentro de ella.

```
 Tablet (PWA)
 ┌───────────────────────────────────────────────┐
 │ voz o texto                                   │
 │    │                                          │
 │    ▼                                          │
 │ Motor local (nucleo/responder.js)             │
 │    │ resuelve ──────────► tarjetas + voz      │
 │    │                         ▲                │
 │    │ no resuelve             │ mismo formato  │
 └────┼─────────────────────────┼────────────────┘
      ▼                         │
 Cloud Function "consultar" ────┘
      │  1. verifica usuario (Firebase Auth) y app (App Check)
      │  2. Claude elige una función y sus parámetros
      │  3. la función valida y lee Firestore, solo lectura
      │  4. responde con los registros tal como están guardados
      ├──► Revisión Diaria      locomotoras, revisiones
      ├──► App Mantenimiento    correctivos
      └──► Dashboard Transap    procedimientos, componentes, planos
```

## Dos niveles

| | Nivel 1: motor local | Nivel 2: IA en el servidor |
|---|---|---|
| Estado | Incluido en este MVP | Se agrega en la integración |
| Resuelve | Las consultas habituales del taller | Frases libres, sinónimos, preguntas compuestas |
| Demora | Inmediata | Segundos |
| Costo por consulta | Cero | Ver «Costo» |
| Sin internet | Con datos reales, no: lo dice en pantalla y no muestra datos viejos | No |

Cada aplicación tiene su propio proyecto de Firebase. El nivel 1 abre una conexión por proyecto y lee directo desde la tablet, sin servidor.

El motor local marca `sinResolver: true` cuando no entiende. Ese es el único punto donde se llama a la IA.

## Function calling, y RAG solo si hace falta

Las locomotoras se consultan por número exacto: es una lectura de base de datos y RAG no aporta nada. Para los procedimientos, mientras sean unos cientos de documentos con título, código y palabras clave, basta una función de búsqueda.

RAG (búsqueda vectorial en Firestore) se justifica cuando haya manuales en PDF sin estructurar o cuando la búsqueda por palabras falle seguido. Aun entonces debe servir para **encontrar** el documento, y se muestra el original.

Funciones que se declaran a la IA, todas con `strict: true` y de solo lectura:

| Función | Parámetros | Devuelve |
|---|---|---|
| `estado_locomotora` | `numero` | Ficha, fallas abiertas y última revisión |
| `ultima_revision` | `numero` | Última revisión diaria |
| `resumen_flota` | ninguno | Todas las locomotoras |
| `buscar_conocimiento` | `texto`, `tipo` | Hasta 5 títulos con su `id` |
| `abrir_documento` | `tipo`, `id` | Documento completo |

## Barreras contra datos inventados

1. **Número exacto.** El número debe haber sido dicho por el técnico o ser el de la conversación reciente. Si la IA pide otro, el servidor lo rechaza y pregunta.
2. **Nada parecido.** Una locomotora que no existe responde «No tengo registros». Nunca se ofrece la más cercana como si fuera la pedida.
3. **Plantillas.** La voz sale de los campos del registro, con las mismas funciones que ya usa `responder.js`.
4. **Coincidencia parcial se confirma.** Un documento que calza a medias se ofrece como opción; no se abre solo.
5. **Procedimientos literales.** Advertencias, pasos y versión se muestran completos, sin resumir.
6. **Origen y antigüedad.** Cada tarjeta indica su fuente. Una revisión de más de 24 h se marca vencida (`HORAS_VIGENCIA` en `estados.js`).
7. **Sin conexión no se disimula.** Si una lectura falla, se dice; no se reutiliza una respuesta anterior.

A.R.T.H.A.S informa. No autoriza el retorno a servicio ni reemplaza el bloqueo y etiquetado.

## Stack

| Pieza | Elección | Motivo |
|---|---|---|
| Interfaz | React + Vite + Tailwind | Lo mismo que ya usan los simuladores de este repositorio |
| PWA | `vite-plugin-pwa` | Instalable; la aplicación abre sin internet |
| Voz | Web Speech API | Gratis, incluida en Chrome |
| Datos | Firestore, solo lectura | Sin copias ni sincronizaciones propias |
| IA | API de Claude desde Cloud Functions | La clave queda en Secret Manager, nunca en la tablet |
| Hosting | Firebase Hosting | HTTPS y despliegue de un comando |

Cloud Functions requiere el plan Blaze de Firebase (pago por uso). El nivel 1 funciona sin él.

## Costo de la IA

Estimación con 1.500 tokens de entrada y 200 de salida por consulta, y 1.500 consultas al mes que el motor local no resuelva. Precios de diciembre de 2026.

| Modelo | Entrada / salida por millón | Por consulta | Al mes |
|---|---|---|---|
| Claude Opus 5.6 | US$ 4 / US$ 20 | US$ 0,010 | US$ 15 |
| Claude Haiku 5.5 | US$ 0,10 / US$ 0,50 | US$ 0,00025 | US$ 0,4 |

El modelo queda como variable de configuración. La forma de elegir es pasar las mismas preguntas reales del taller por ambos y comparar cuántas veces eligen la función correcta. Opus 5.6 exige que Anthropic retenga los datos 30 días: conviene validarlo con la empresa.

## Seguridad

- Usuario obligatorio (Firebase Auth) y reglas de Firestore que solo permitan leer.
- La configuración web de Firebase es pública por diseño. La protección son las reglas, no esconderla.
- Las claves de IA y las cuentas de servicio nunca van al repositorio.
