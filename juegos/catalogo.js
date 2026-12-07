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
  {
    id: 'misiones',
    nombre: 'Misiones secretas',
    descripcion: 'De a dos y para todo el día. Cumplí las tuyas sin que te descubran.',
    imagen: 'iconos/misiones.svg',
    cargar: () => import('./misiones/misiones.js'),
  },
  {
    id: 'caso',
    nombre: 'Caso policial',
    descripcion: 'Investiguen en equipo, crucen coartadas y acusen.',
    imagen: 'iconos/caso.svg',
    cargar: () => import('./caso/caso.js'),
  },
];
