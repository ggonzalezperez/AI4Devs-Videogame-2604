# Heroes Battle — Registro de Prompts

## Descripción del juego

**Heroes Battle** es un juego de combate táctico por turnos en 2D inspirado en el sistema de batallas de _Heroes of Might and Magic_. Dos jugadores locales se enfrentan en un tablero de 10×6 casillas, cada uno con tres unidades (stacks). Las unidades actúan por orden de iniciativa. Cada turno, la unidad activa puede moverse o atacar. El juego termina cuando uno de los jugadores pierde todas sus unidades.

- **Motor**: Phaser 3  
- **Lenguaje**: TypeScript  
- **Bundler**: Vite  
- **Jugadores**: 2 locales (mismo teclado/ratón, sin red)  
- **Tablero**: 10 columnas × 6 filas  

---

## Prompt 1 — Diseño del sistema de juego

Utilizado para definir la arquitectura completa del juego:

> Desarrolla un juego 2D en **Phaser + TypeScript**, inspirado únicamente en la parte de combates tácticos por turnos de *Heroes of Might and Magic*. El juego debe centrarse exclusivamente en la batalla entre dos jugadores locales. No implementar mapa de aventura, ciudades, economía ni gestión estratégica.
>
> **Tablero**: cuadrícula rectangular de 10×6 casillas, tile de 64px.
>
> **Unidades**: 3 por jugador. Cada unidad es un stack (grupo de criaturas) con campos: id, name, playerId, count, hpPerUnit, currentHp, attack, defense, minDamage, maxDamage, speed, initiative, range, x, y, hasActed, isDead.
>
> **Sistemas separados**: TurnSystem (orden por iniciativa), MovementSystem (distancia Manhattan, validación de movimiento), CombatSystem (cálculo de daño, aplicación de bajas, condición de victoria).
>
> **Fórmula de daño**: `dañoBase = count × rand(minDamage, maxDamage)`, `modificador = 1 + (attack − defense) × 0.05`, `dañoFinal = max(1, floor(dañoBase × modificador))`.
>
> **Stack técnico**: Phaser 3 + TypeScript + Vite. Canvas 960×640.
>
> **Flujo de turno**: 1) Resaltar unidad activa. 2) Click en casilla vacía → mover. 3) Click en unidad enemiga → atacar si está en rango. 4) Botón "Pasar turno" → skip.
>
> **Victoria**: gana el jugador que deje al rival sin unidades vivas.

---

## Prompt 2 — Datos iniciales de unidades

> Define los datos iniciales de las 6 unidades (3 por jugador):
>
> **Jugador 1 (Alianza):**
> - Espadachines: 20 uds, HP 10, Atq 5, Def 4, Daño 2-4, Vel 4, Init 8, Rango 1
> - Arqueros: 12 uds, HP 7, Atq 4, Def 2, Daño 2-3, Vel 3, Init 10, Rango 6
> - Caballeros: 5 uds, HP 20, Atq 8, Def 6, Daño 5-8, Vel 5, Init 9, Rango 1
>
> **Jugador 2 (Horda):**
> - Orcos: 20 uds, HP 12, Atq 6, Def 3, Daño 2-5, Vel 3, Init 6, Rango 1
> - Ballesteros: 12 uds, HP 8, Atq 5, Def 3, Daño 2-4, Vel 3, Init 7, Rango 6
> - Lobos: 8 uds, HP 12, Atq 7, Def 3, Daño 3-5, Vel 6, Init 11, Rango 1

---

## Prompt 3 — Diseño visual HoMM-inspired

> Rediseña completamente la parte visual para que sea bonita, actual y mágica, al estilo de Heroes of Might and Magic. Sin assets externos — todo con Phaser Graphics.
>
> Requisitos:
> - **Tablero**: tablero de piedra oscura con patrón ajedrezado (dos tonos azul-gris), borde ornamentado dorado con diamantes en las esquinas.
> - **Fondo**: atmósfera de mazmorra/cosmos oscuro con estrellas y manchas nebulosas de luz mágica.
> - **Sprites de unidades**: forma de escudo redondeado con sombra, brillo metálico, borde de acento por unidad. Icono de tipo (⚔ espadachines, ↑ arqueros, ♞ caballeros, ☠ orcos, ✦ ballesteros, ▶ lobos). Badge con el contador de criaturas en dorado.
> - **Unidad activa**: anillo dorado pulsante animado (tween con yoyo).
> - **Highlights**: casillas de movimiento en azul cian translúcido con borde; casillas de ataque en rojo.
> - **UI**: cabecera oscura con texto dorado centrado; panel de estadísticas derecho con borde dorado; área de registro de batalla inferior.
> - **Pantalla de victoria**: overlay oscuro con texto "VICTORIA" en dorado, círculo de luz, y nombre del ganador.
> - **Números de daño flotantes**: texto rojo animado que sube y se desvanece al atacar, indicando también las bajas.

---

## Prompt 4 — Corrección de bug en TurnSystem

> Corrige el bug en `TurnSystem.syncUnits()`: cuando se elimina una unidad que estaba ANTES del índice actual en la cola, los índices se desplazan y `currentIndex` apunta a la unidad equivocada. La solución es guardar el ID de la unidad actual antes de filtrar, y después buscar su nueva posición con `findIndex`.

---

## Prompt 5 — Multijugador local

> Cambia el multijugador para que sea **local** (dos jugadores en el mismo teclado/ratón,
> por turnos en la misma pantalla), sin componente de red. Ajusta el diseño del juego en
> consecuencia para mantenerlo simple.

---

## Prompt 6 — Criaturas ilustradas estilo HoMM

> Rediseña las unidades para que parezcan **criaturas reales** dibujadas, al estilo de
> *Heroes of Might and Magic* (no simples escudos con iconos). Cada tipo debe tener su propia
> ilustración hecha con Phaser Graphics: espadachín, arquero, caballero (Alianza) y orco,
> ballestero, lobo (Horda), con su paleta de color y un contador de criaturas.

---

## Prompt 7 — Animaciones de combate

> Mejora los componentes del juego para que estén **animados** y para que, **cuando luchen,
> hagan la acción de luchar**:
> - Movimiento de reposo (idle bob) y anillo dorado pulsante en la unidad activa.
> - Al atacar cuerpo a cuerpo: embestida hacia el objetivo y retroceso.
> - A distancia: retroceso de disparo y **proyectil** (flecha/virote) que viaja y rota hacia
>   el enemigo.
> - Al recibir daño: parpadeo y sacudida. Al morir: animación de caída/desvanecimiento.
> - Números de daño flotantes indicando también las bajas.

---

## Prompt 8 — Ambientación de bosque

> El tablero y la interfaz deben ser **más bonitos y claros**, con un **fondo de bosque**:
> cielo nocturno con luna y estrellas, siluetas de arboleda, tablero con casillas de hierba
> (claro del bosque) y marco de piedra con musgo. Mantén el panel de estadísticas y el
> registro de batalla legibles sobre la ambientación.

---

## Prompt 9 — Título, turno, música y panel de equipos

> Añade los siguientes elementos:
> - **Nombre del juego** visible (HEROES BATTLE) en la cabecera.
> - **Indicador claro del jugador en turno** (estandartes ALIANZA/HORDA que se iluminan),
>   porque antes no se sabía qué jugador estaba jugando.
> - **Música de fondo tipo MIDI medieval** generada de forma procedural (Web Audio API,
>   sin archivos), y **efectos de sonido** al mover, atacar y morir.
> - **Panel inferior de estado de equipos** que muestre, para cada unidad de ambos bandos,
>   su vida (barra), cantidad, ataque y defensa en tiempo real.

---

## Proceso de desarrollo

1. **Arquitectura**: se definió una estructura modular separando modelos (`Unit`, `BattleState`), sistemas de lógica (`TurnSystem`, `MovementSystem`, `CombatSystem`) y objetos visuales (`Tile`, `UnitSprite`).

2. **Implementación base**: se creó el proyecto Vite+TypeScript, se implementaron todos los sistemas de juego, y se verificó que el tablero, las unidades y el flujo de turnos funcionaban correctamente.

3. **Rediseño visual**: se reemplazaron los sprites rectangulares por **criaturas
   ilustradas** con Phaser Graphics (espadachín, arquero, caballero, orco, ballestero, lobo),
   con paleta propia, contador de criaturas y anillo dorado pulsante para la unidad activa.

4. **Animaciones de combate**: idle bob, embestida cuerpo a cuerpo, retroceso, proyectiles
   (flechas/virotes) para unidades a distancia, parpadeo/sacudida al recibir daño, animación
   de muerte y números de daño flotantes. Un flag `isAnimating` bloquea la entrada durante
   las animaciones para evitar acciones simultáneas.

5. **Ambientación de bosque**: fondo de bosque nocturno (luna, estrellas, arboleda), tablero
   de hierba y marco de piedra con musgo, manteniendo legibles el panel de estadísticas y el
   registro de batalla.

6. **Identidad, audio e interfaz de estado**: título del juego, estandartes de turno
   ALIANZA/HORDA, **música y efectos procedurales** con Web Audio API (melodía medieval en
   modo dórico, sonidos de mover/atacar/morir) y panel inferior con el estado de vida, ataque
   y defensa de cada unidad de ambos equipos.

7. **Corrección de bugs**: se corrigió un bug en `TurnSystem.syncUnits()` que causaba saltos
   incorrectos de turno cuando una unidad moría en mitad de una ronda, y se ajustó la ruta de
   los assets (`base: "./"`) para que el juego funcione al abrirse desde el índice del repo.

8. **Build para producción**: el juego se compila con Vite y el output (`dist/`) se incluye
   en el repositorio para que sea jugable directamente sin servidor de desarrollo.

---

## Cómo jugar

- Abre `index.html` en el navegador (o `dist/game.html` directamente).
- El turno avanza automáticamente por orden de **iniciativa** (mayor va primero).
- La unidad activa se resalta con un **borde dorado pulsante**.
- **Mover**: haz click en cualquier casilla **azul** (dentro del rango de velocidad).
- **Atacar**: haz click en cualquier unidad enemiga resaltada en **rojo** (dentro del rango de ataque).
- **Pasar turno**: pulsa el botón **PASAR TURNO** para que la unidad no haga nada.
- Gana el jugador que **elimine todas las unidades enemigas**.
