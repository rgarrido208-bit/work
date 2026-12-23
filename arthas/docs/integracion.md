# Datos necesarios para la conexión real

Este repositorio es **público**. No subas aquí datos reales, claves ni archivos de cuenta de servicio.

## Qué enviar

Por cada proyecto, **Revisiones Diarias** y **Dashboard Transap**:

1. **Dónde vive:** repositorio o archivo principal, y la dirección si está publicado.
2. **Tipo de base:** Firestore, Realtime Database o archivos JSON.
3. **`projectId` de Firebase.** Interesa saber si ambos usan **el mismo proyecto**.
4. **Nombres de colecciones**, con subcolecciones si hay.
5. **Dos documentos de ejemplo por colección**, copiados tal cual (cambia nombres de personas).
6. **Reglas de seguridad actuales** (`firestore.rules`).
7. **Cómo inician sesión los usuarios**, si inician.

El `projectId` compartido cambia el diseño: una sesión de Firebase Auth vale para un solo proyecto. Si son dos, la tablet no puede leer ambos con un mismo usuario, y el segundo se lee desde la Cloud Function con una cuenta de servicio de solo lectura (rol `roles/datastore.viewer`).

No hace falta cambiar tus colecciones: el adaptador traduce tus campos a los de abajo.

## Qué campos usa A.R.T.H.A.S

Los marcados con * son imprescindibles. El resto se muestra si existe.

### Locomotora

```json
{
  "numero": "2304",
  "estado": "operativa_con_restriccion",
  "ubicacion": "Taller, foso 1",
  "actualizado": "2026-12-23T08:10:00-03:00",
  "fallasAbiertas": [
    {
      "codigo": "GR-01",
      "descripcion": "Actuación repetida de relé de tierra",
      "severidad": "alta",
      "reportada": "2026-12-23T02:00:00-03:00",
      "procedimientoId": "PROC-014"
    }
  ]
}
```

`numero`*, `estado`*, `descripcion`* de cada falla. Estados reconocidos: `operativa`, `operativa_con_restriccion`, `detenida`. Envía **todos los valores** que usas hoy para mapearlos; uno desconocido se muestra como «Sin clasificar», nunca como operativa.

### Revisión diaria

```json
{
  "id": "abc123",
  "locomotora": "2304",
  "fecha": "2026-12-23T08:10:00-03:00",
  "inspector": "…",
  "turno": "Día",
  "horometro": 38712,
  "kilometraje": 765180,
  "items": [
    { "sistema": "Sistema eléctrico", "resultado": "falla", "nota": "…" }
  ],
  "observaciones": "…"
}
```

`locomotora`*, `fecha`*, `items`*. Resultados reconocidos: `ok`, `observado`, `falla`.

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

1. ¿Desde cuántas horas una revisión diaria está vencida? Hoy: 24.
2. ¿Qué enlaza una falla con su procedimiento? ¿Un código, o solo el texto?
3. ¿Quién puede consultar: cualquiera con la tablet, o cada técnico con su usuario?
4. Diez preguntas reales, escritas como las dirían en el taller. Pasan a ser pruebas automáticas.

## Pasos de la integración

1. Escribir `src/datos/firebase.js` con las cinco funciones descritas en `src/datos/index.js`.
2. Probar contra tus documentos de ejemplo, no contra producción.
3. Ajustar reglas de Firestore a solo lectura con usuario.
4. Cambiar la última línea de `src/datos/index.js`. El aviso «Datos simulados» desaparece solo.
5. Validar en la tablet con las diez preguntas reales, comparando cada respuesta con el registro original.
6. Agregar la Cloud Function con IA para lo que el motor local no resuelva.
