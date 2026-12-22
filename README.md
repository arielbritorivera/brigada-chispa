# Brigada Chispa ⚡

Run & gun retro **original** para el navegador, hecho para Arielito.

El Emperador Óxido robó los juguetes del Planeta Cuerda y los convirtió en máquinas oxidadas. Ari, Luma y Tuerca cruzan diez mundos para rescatarlos.

## Jugar

**En línea:** https://arielbritorivera.github.io/brigada-chispa/

En tu computadora:

```bash
npm start      # http://localhost:5173
npm test       # simulación automática de todos los niveles y jefes
```

No tiene dependencias ni compilación: también funciona en GitHub Pages u otro hosting estático, publicando la raíz del repositorio.

## Controles

| Acción | Un jugador | Jugador 1 (dúo) | Jugador 2 (dúo) | Joystick |
|---|---|---|---|---|
| Mover y apuntar | Flechas o WASD | WASD | Flechas | Stick o cruceta |
| Disparar | J / X | F | K | X / RT |
| Saltar | K / Z / Espacio | G | L | A |
| Poder especial | L / C | H | J | B |
| Cambiar arma | I / V | R | I | Y |
| Fijar posición | Shift / U | T | O | LB / RB |
| Pausa | Esc / P | Esc / P | Esc / P | Start |

`M` silencia el juego. En celulares y tabletas, la palanca aparece donde apoyas el pulgar izquierdo y el disparo es automático (se cambia en Opciones o en Pausa).

## Contenido

- 3 héroes con atributos y poderes propios, más un personaje secreto.
- 6 armas con 3 niveles de mejora: pulso, múltiple, láser, lanzallamas, lanzacohetes y rebote.
- Potenciadores de velocidad, protección, salud y vida.
- 10 mundos con una mecánica nueva cada uno, 10 jefes con patrones distintos (el último, de tres fases) y un nivel oculto.
- 16 tipos de enemigos, escenarios destructibles, combos y puntos de control.
- Cooperativo local, joystick, táctil, historia, ranking local, 10 juguetes ocultos y 12 medallas.

## Tecnologías

JavaScript (módulos ES), Canvas 2D y Web Audio. Todo el arte y toda la música se generan por código; no se usan recursos de otros juegos.

```
src/core   entrada, audio, guardado
src/game   simulación sin DOM: mundo, jugador, enemigos, jefes, niveles
src/gfx    motor de pixel art y dibujo
src/ui     escenas y menús
tests      un bot juega cada nivel con cada héroe
```

## Herramientas de IA

Claude Code (Anthropic).
