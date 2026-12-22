# Brigada Chispa
Objective: original browser run & gun with 10 levels, for the user's son. Branch: feat/game. Delivery: ask-on-risk. Runner: `npm test`.

## Specs
- S1 "Videojuego 2D de desplazamiento lateral (Run & Gun)", "pixel art de 8 o 16 bits", "universo originales", "Jugable desde el navegador".
- S2 "Mínimo 3 personajes seleccionables" with different abilities, attributes, looks; animations "movimiento, salto, disparo, daño y muerte".
- S3 "Correr, saltar y agacharse", "Disparar en múltiples direcciones", "Plataformas y obstáculos", "Sistema de colisiones", "Tres vidas por partida", "Invulnerabilidad temporal al recibir daño", "Checkpoints".
- S4 Weapons: "Disparo convencional", "Disparo múltiple", "Láser", "Lanzallamas", "Lanzacohetes"; power-ups "velocidad, protección y vidas adicionales".
- S5 10 levels, each with its own setting and new mechanic: Selva, Ciudad destruida (enemigos desde edificios), Cavernas (plataformas móviles), Base militar (trampas y torretas), Desierto (vehículos), Montaña nevada (resbaladizas), Fábrica (cintas), Laboratorio (mutantes), Nave (gravedad reducida), Fortaleza final.
- S6 "Mínimo 8 tipos de enemigos"; ground, flying, ranged; "Un jefe al final de cada nivel", each with a different pattern; "El jefe final debe tener al menos tres fases".
- S7 Title, character select, instructions, HUD "con vidas, arma, puntuación y nivel", pause, Game Over, victory, "Ranking local".
- S8 Retro music; SFX "disparos, explosiones, saltos y daño"; boss music; mute.
- S9 "No se permite copiar personajes, mapas, música ni recursos originales"; "completamente funcional y poder terminarse".
- S10 Extras: "Multijugador cooperativo local", joystick, mobile, "Escenarios destructibles", "Secretos y niveles ocultos", "logros", "Cinemáticas e historia", "Código Konami con alguna sorpresa original".

## Tasks
- [x] T1 Core, simulation, levels, bosses + headless tests (S1-S6) - inline - c136090
- [x] T2 Pixel art, audio, rendering (S1, S2, S8) - inline - c9a1c63
- [x] T3 Scenes, touch, co-op, extras, browser check, README (S7, S10) - inline - c9a1c63

## Log
- L1 (2026-12-21) User: "Hola tengo este proyecto que hare para mi hijo Arielito vamos a ver que podemos hacer que quede profesional y moderno" + the contest brief quoted in S1-S10.
- Decision: vanilla ES modules, canvas, all art and sound generated in code; simulation is DOM-free so tests can play every level.
- Evidence: `npm test` 21/21; a bot finishes all 10 levels and the hidden one with ari, luma and tuerca. Headless Chrome: 60 fps, no page errors; menus, co-op, game over, name entry, secret round trip, ending and touch exercised.
- Bug found by the bot: respawn clamped to the camera could place the player over a pit; fixed with a regression test.
- Pending: human playtest (difficulty, sound by ear), physical gamepad, real phones. Hosting and GitHub push are the user's decision.
- Review assessment: medium, under_budget, no review due. Risk: none.
