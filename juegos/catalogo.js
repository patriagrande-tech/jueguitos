// Para sumar un juego: crear su carpeta y agregarlo acá.
// El módulo exporta montar(contenedor), que puede devolver una función de limpieza.
export const JUEGOS = [
  {
    id: 'trivia',
    nombre: 'Preguntas y respuestas',
    descripcion: 'Elegí cuánto arriesgar. Si errás, te pueden robar un punto.',
    imagen: 'iconos/icono.svg',
    cargar: () => import('./trivia/trivia.js'),
  },
];
