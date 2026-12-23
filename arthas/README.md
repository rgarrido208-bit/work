# A.R.T.H.A.S

**A**sistente de **R**evisiones **T**écnicas, **H**istorial y **A**verías de **S**istemas. PWA de voz y texto para el taller de mantenimiento ferroviario, pensada para la Samsung Galaxy Tab S6 Lite.

> Esta versión usa **datos simulados** (`src/datos/simulados.js`). La aplicación lo avisa en pantalla. No usar para trabajo real.

- [Arquitectura e IA](docs/arquitectura.md)
- [Datos necesarios para la conexión real](docs/integracion.md)

## Desarrollo

```bash
npm install
npm run dev           # desarrollo
npm test              # pruebas del intérprete y de la traducción de datos
npm run probar:firebase   # adaptador contra el emulador (requiere Java y firebase-tools)
npm run build         # PWA instalable en dist/
npm run build:unico   # además, dist/arthas-unico.html (vista previa en un solo archivo)
```

## Estructura

```
src/
  nucleo/     Sin interfaz ni red; lo cubren las pruebas
    texto.js       Normalización, números hablados, búsqueda por palabras
    estados.js     Estados, vigencia de la revisión, fechas
    responder.js   Interpreta la consulta y arma { voz, tarjetas, contexto }
  datos/
    index.js       Contrato de datos (5 funciones). Aquí se elige la fuente
    firebase.js    Adaptador de solo lectura para los datos reales (aún no activado)
    traducir.js    Campos de las aplicaciones del taller -> contrato
    simulados.js   Datos de ejemplo
  voz/
    useReconocimiento.js   Micrófono y manos libres
    sintesis.js            Respuesta hablada
  ui/         Tarjetas, placa numérica, iconos
  App.jsx     Pantalla y coordinación entre voz y respuestas
```

## Instalar en la tablet

El micrófono y la instalación exigen HTTPS. Con Firebase Hosting:

```bash
npm run build
```

```bash
npx firebase-tools deploy --only hosting --project TU_PROYECTO
```

`firebase.json` ya apunta a `dist/`. Publica en el sitio por defecto del proyecto: si ahí vive otra aplicación, crea antes un sitio aparte y agrega su nombre como `"site"` en `firebase.json`, o la reemplazará.

1. Abre la dirección en **Chrome** (Samsung Internet no garantiza el dictado).
2. Menú ⋮ > **Agregar a pantalla principal** > **Instalar**.
3. Toca el micrófono y acepta el permiso.
4. Si la voz no suena en español: Ajustes > Administración general > Texto a voz, e instala el paquete de español.

## Límites conocidos

- El dictado de Chrome en Android usa los servidores de Google: **sin internet no hay dictado**. Escribir y tocar siguen funcionando; con datos reales, consultar también exige conexión.
- En manos libres, Android puede emitir un tono cada vez que el micrófono se reabre. Es del sistema y la web no puede quitarlo. Si molesta, usa el botón de micrófono.
- En ambiente ruidoso, un micrófono Bluetooth de solapa o vincha mejora mucho el reconocimiento.
