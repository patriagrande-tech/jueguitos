# Jueguitos

Juegos para compartir en un mismo celular. Es una página estática: no necesita servidor, cuentas ni compilación. Se puede instalar en el teléfono ("Agregar a pantalla de inicio") y, después de la primera visita, funciona sin conexión.

**Jugar:** https://patriagrande-tech.github.io/jueguitos/

## Preguntas y respuestas

- De 1 a 6 jugadores, por turnos.
- En cada turno se elige la dificultad: fácil (1 punto), media (2) o difícil (3). El tema sale al azar.
- Si alguien erra o se queda sin tiempo, la persona siguiente puede robar 1 punto.
- Las preguntas que ya salieron se evitan en las partidas siguientes.

## Misiones secretas

Para dos personas, a lo largo del día. Cada una tiene tres misiones ocultas (1, 2 y 3 puntos) que intenta cumplir con disimulo. Acusar bien suma 1; acusar mal resta 1. Las misiones están en `juegos/misiones/misiones.json`: `{otro}` se reemplaza por el nombre de la otra persona y `lugar` (`casa` o `salida`) es opcional.

## Caso policial

Cooperativo. Se leen pistas, algunas abren otras, y al final se acusa. **Los archivos de `juegos/caso/casos/` contienen las soluciones.** Para sumar un caso, crear `<id>.json` con el mismo formato y agregarlo en `juegos/caso/casos.js` y en `sw.js`. `requiere` lista las pistas que hay que ver antes; en `preguntas`, la primera opción es la correcta.

## Agregar preguntas

Están en `juegos/trivia/preguntas/`, un archivo por tema. **La primera opción es siempre la correcta**; el juego las mezcla. `dato` es opcional y se muestra después de responder.

```json
{"nivel":2,"pregunta":"¿Cuál es la capital de Australia?","opciones":["Canberra","Sídney","Melbourne","Perth"],"dato":"Se construyó como capital."}
```

Para un tema nuevo, además del archivo hay que sumarlo en `juegos/trivia/categorias.js` y en la lista de `sw.js`.

## Agregar un juego

1. Crear `juegos/<id>/<id>.js` con una función `montar(contenedor)`. Puede devolver otra función para limpiar al salir.
2. Agregarlo en `juegos/catalogo.js`.
3. Enlazar su CSS en `index.html`, con los estilos dentro de `.<id>`. Las piezas comunes están en `css/base.css`.
4. Sumar sus archivos a la lista de `sw.js`.

## Desarrollo

Con Node 22 o superior, sin instalar dependencias:

```
npm start   # http://localhost:8080
npm test    # reglas del juego y formato de las preguntas
```
