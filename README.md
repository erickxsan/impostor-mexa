# El Impostor Mexa

Juego de fiesta para **3 a 16 personas con un solo celular**. Abre `index.html` en un navegador moderno. No requiere servidor ni compilación. Las tipografías de Google Fonts son opcionales y el juego funciona sin conexión.

[Versión publicada en GitHub Pages](https://erickxsan.github.io/impostor-mexa/)

## Cómo jugar

1. Ajusten el número de personas e impostores. Los impostores siempre son minoría. Pueden escribir nombres, activar la ayuda y elegir las categorías.
2. Pulsen **Repartir cartas**. Entreguen el celular a la persona indicada. Cada quien toca su carta en privado y pulsa **Tapar y pasar** antes de entregar el celular. Tocar la carta otra vez solo la tapa, sin cambiar de turno.
3. Quienes son inocentes ven la misma palabra. Quienes son impostores improvisan. Con la ayuda activada reciben la categoría y una pista. Sin ella solo ven su rol.
4. Den una pista por persona en el orden indicado, sin decir la palabra secreta. Después pueden iniciar el reloj de 2, 3 o 5 minutos para discutir.
5. Pulsen **Ir a votar**. Voten en voz alta y marquen en el celular a tantas personas como impostores haya. Si hay empate, vuelvan a votar entre quienes empataron.
6. Pulsen **Revelar resultado**. Si descubrieron a todos los impostores, gana el pueblo. Si se escapó alguno, ganan los impostores.

## Palabras y ajustes

Hay 288 palabras con pista, 24 por categoría. Comida, Bebidas, Lugares, Cosas, Fiestas, Personajes de barrio, Expresiones, Animales, Dulcería, Recreo, En casa y Juegos.

Cada ronda sortea una categoría entre las seleccionadas. Dentro de cada categoría se agotan las 24 palabras antes de barajar de nuevo. El historial dura hasta recargar la página.

El navegador guarda nombres y ajustes localmente si permite almacenamiento. Recargar descarta la partida. Al cambiar de pestaña se tapa la carta y el reloj de discusión sigue corriendo si estaba iniciado.

## Pruebas

Solo las pruebas requieren Node.js, `playwright-core` y sus navegadores Chromium y WebKit. Si ya están disponibles, ejecuta `node --test tests/juego.test.cjs` desde la carpeta del proyecto.

Para preparar un entorno de pruebas aparte en PowerShell, si hace falta:

```powershell
$entorno = Join-Path $env:TEMP 'impostor-mexa-tests'
npm install --prefix $entorno playwright-core@1.62.1
$env:NODE_PATH = Join-Path $entorno 'node_modules'
node (Join-Path $env:NODE_PATH 'playwright-core\cli.js') install chromium webkit
node --test tests/juego.test.cjs
```

Las pruebas bloquean las fuentes externas por defecto. Con `$env:FUENTES = '1'` se permite la carga de fuentes web y se informa cuáles se cargaron.
