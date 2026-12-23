/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        // Por ancho y no por orientación: al abrir el teclado en vertical, Chrome
        // informa orientación horizontal y el diseño saltaría.
        ancho: '1000px',
        bajo: { raw: '(max-height: 520px)' }, // teclado abierto en horizontal
      },
      colors: {
        fondo: '#15191b',
        panel: '#20272a',
        borde: '#3d484c',
        tinta: '#f5f3ec',
        tenue: '#b4bfc1',
        placa: '#f8f4e3',
        accion: '#6cb8ff', // azul de bandera azul: personal trabajando en el equipo
        verde: '#4fd67e',
        ambar: '#ffc02e',
        rojo: '#ff6b5e',
        gris: '#9aa6a9',
      },
      fontFamily: {
        sans: ['Barlow', 'system-ui', 'sans-serif'],
        rotulo: ['"Barlow Condensed"', 'Barlow', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
