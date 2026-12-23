# Conexión con los datos reales

Este repositorio es **público**. No subas aquí datos reales, claves ni archivos de cuenta de servicio.

## Dónde vive cada dato

| Dato | Aplicación | Colección |
|---|---|---|
| Locomotoras | Revisión Diaria y Pauta MT | `equipos` (`tipo` = `Locomotora`) |
| Revisiones diarias | Revisión Diaria y Pauta MT | `revisionDiaria` |
| Fallas abiertas | App Mantenimiento ZCN | `comentariosCorrectivo` |
| Procedimientos, componentes | Dashboard Transap | Archivos JSON, **no** están en Firestore |

Son **proyectos de Firebase distintos**. La versión anterior de este documento decía que compartían uno; al revisar el código se comprobó que no.

## Cómo se traducen los campos

Lo hace `src/datos/traducir.js`. Lo que no existe queda vacío; lo que no se reconoce se muestra como se escribió.

| A.R.T.H.A.S | Origen | Nota |
|---|---|---|
| `numero` | `equipos.codigo` | `LOC-D2304`, `D-2304` y `2304` son `2304`. Exacto o nada |
| `estado` | `equipos.estado` | Se muestra «Sin clasificar» hasta decidir si es confiable (ver decisiones) |
| `ubicacion` | `equipos.ubicacion` | Taller asignado, no posición actual |
| `actualizado` | no existe | |
| `fecha` | `cabecera.fecha` + `finRevision` o `inicioRevision` | Nunca posterior a `createdAt`: de noche el formulario propone el día siguiente. Sin hora escrita, se muestra solo el día |
| `inspector` | `revisorNombre` | |
| `turno` | no existe | |
| `horometro`, `kilometraje` | `cabecera.*` | Texto a número; vacío no es cero |
| `items` | `checklist`, `cabecera.nivelCombustible`, `revisionEstadoFechaHoraMMI` | «Ok» es conforme. «Full» o «66 V» se muestran tal cual, ni buenos ni malos. Vacío es «Sin dato» |
| `observaciones` | `observaciones` | Aquí se anotan las fallas: se leen en voz alta |
| `alarmas` | `alarmasQTron` | |
| `fallasAbiertas` | `comentariosCorrectivo` con `estado` distinto de `finalizado` | Sin código, severidad ni procedimiento: esos campos no existen |

No se copian firmas ni fotos.

## Activar la conexión

1. Crea `arthas/.env.local` a partir de `.env.example`. Git lo ignora.
2. En el proyecto de Revisión Diaria crea este índice (Consola de Firebase > Firestore > Índices > Compuesto). No modifica datos ni la aplicación:

   | Colección | Campo 1 | Campo 2 |
   |---|---|---|
   | `revisionDiaria` | `cabecera.locomotora` ascendente | `cabecera.fecha` descendente |

3. Cambia la última línea de `src/datos/index.js` como indica su encabezado. El aviso «Datos simulados» desaparece solo.
4. Compara en la tablet cada locomotora con su registro original antes de usarla en el taller.

El emulador no exige índices, así que el paso 2 solo se comprueba con la base real.

**Solo lectura.** El adaptador no importa funciones de escritura y una prueba lo vigila. Para que además lo garantice el servidor, A.R.T.H.A.S debe entrar con una cuenta propia y las reglas de Firestore deben negarle escribir.

## Contrato de procedimientos y componentes

Los marcados con * son imprescindibles.

### Procedimiento

```json
{
  "id": "PROC-014",
  "codigo": "PROC-014",
  "tipo": "evento",
  "version": "3",
  "titulo": "Actuación de relé de tierra",
  "palabrasClave": ["ground relay", "GR", "falla a tierra"],
  "advertencias": ["…"],
  "pasos": ["…", "…"],
  "escalar": "…",
  "planos": [{ "codigo": "EL-014", "hoja": 3, "titulo": "…", "url": "https://…" }]
}
```

`titulo`*, `pasos`*. `palabrasClave` es lo que más mejora la búsqueda: incluye cómo se nombra la falla **hablando** en el taller. Si los procedimientos están en PDF o Word, envía uno de ejemplo.

### Componente

```json
{
  "id": "COMP-GR",
  "codigo": "GR",
  "nombre": "Relé de tierra",
  "sistema": "Protección eléctrica",
  "ubicacion": "…",
  "funcion": "…",
  "palabrasClave": ["ground relay"],
  "especificaciones": [{ "nombre": "…", "valor": "…" }],
  "planos": [{ "codigo": "EL-014", "hoja": 3, "titulo": "…", "url": "https://…" }],
  "procedimientos": ["PROC-014"]
}
```

`codigo`*, `nombre`*, `ubicacion`*.

## Decisiones del taller

1. ¿Alguien actualiza el campo **Estado del equipo** en Maestros? Si no, A.R.T.H.A.S no debe decir que una locomotora está operativa.
2. ¿Un correctivo pendiente o en curso equivale a una falla abierta?
3. ¿Desde cuántas horas una revisión diaria está vencida? Hoy: 24.
4. ¿Quién puede consultar: cualquiera con la tablet, o cada técnico con su usuario?
5. ¿La D-2302 es QTRON o NFORCE? Sus procedimientos no se cargan hasta confirmarlo.
6. Diez preguntas reales, escritas como las dirían en el taller. Pasan a ser pruebas automáticas.
