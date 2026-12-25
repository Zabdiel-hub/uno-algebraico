# UNO Algebraico

Juego de cartas para practicar factorización en 9.º año (MEP, Costa Rica). Se juega en clase con un código de sala o en casa contra un bot.

No necesita instalación ni servidor: son archivos estáticos.

## Publicar en GitHub Pages

1. Sube todos los archivos de esta carpeta a la raíz de un repositorio público.
2. En el repositorio: **Settings → Pages → Deploy from a branch → main / (root) → Save**.
3. En uno o dos minutos queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Usarlo en clase

1. Docente: **Ajustes** (arriba a la derecha) → **Crear sala de clase**. Aparece el código.
2. Estudiantes: **Jugar en clase** y escriben el código, o abren el enlace copiado.
3. **Iniciar partida** reparte a todos en mesas al azar. Los errores suenan en rojo y el informe sale al final.

La sala vive en el navegador del docente: si cierra la pestaña, la sala termina. Si un estudiante se desconecta, el sistema juega por él hasta que vuelva.

La conexión es directa entre navegadores (WebRTC, con [PeerJS](https://peerjs.com)). Algunas redes de colegio la bloquean: pruébala antes de la clase. Los nombres y resultados no se guardan en ningún servidor.

## Archivos

| Archivo | Qué hace |
|---|---|
| `cartas.js` | Banco del PDF, parser algebraico, log de validación y mazo |
| `motor.js` | Reglas como máquina de estados, vista por jugador y bot |
| `sala.js` | Sala de 30, mesas, reloj, informe, recompensas y catálogo |
| `red.js` | Conexión entre dispositivos |
| `musica.js` | Piano de fondo generado por código |
| `ui.js`, `estilos.css`, `index.html` | Interfaz |
| `pruebas.html` | Pruebas del motor: ábrela en el navegador |

## Agregar ejercicios

En `cartas.js`, dentro de `BANCO_PDF`, añade filas `N | Dificultad | expresión | factorización` bajo su color. Al abrir el juego se comprueba cada pareja; las que no son equivalentes se excluyen y aparecen al final de `pruebas.html`. La expresión lleva el color de su bloque y el resultado siempre otro color (`COLOR_RESULTADO`).

## Personajes y accesorios

`CATALOGO` en `sala.js` está vacío y documentado. Mientras tanto se entregan cápsulas con ranura y rareza, que se convierten en accesorios cuando el catálogo tenga contenido.
