// Une dist/ en un solo HTML (dist/arthas-unico.html) para compartir una vista previa.
// La versión instalable sigue siendo dist/: un archivo suelto no puede ser PWA.
import { readFileSync, writeFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const leer = (ruta, codificacion) => readFileSync(new URL(ruta, dist), codificacion);
let html = leer('index.html', 'utf8');

const css = leer(html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1], 'utf8')
  .replace(/,url\([^)]+\.woff\) format\("woff"\)/g, '')
  .replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${leer(`assets/${f}`, 'base64')})`);
const js = leer(html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1], 'utf8').replace(/<\/script/g, '<\\/script');

html = html
  .replace(/<link rel="(icon|manifest|stylesheet)"[^>]*>/g, '')
  .replace(/<script[^>]*><\/script>/g, '')
  .replace('</head>', () => `<style>${css}</style></head>`)
  .replace('</body>', () => `<script type="module">${js}</script></body>`);
writeFileSync(new URL('arthas-unico.html', dist), html);
console.log(`dist/arthas-unico.html: ${Math.round(html.length / 1024)} KB`);
