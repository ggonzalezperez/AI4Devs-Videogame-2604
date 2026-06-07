# ⚔️ Heroes Battle

Un juego de **combate táctico por turnos en 2D**, inspirado en el sistema de batallas de
*Heroes of Might and Magic*. Dos jugadores se enfrentan en el mismo dispositivo (multijugador
**local**) comandando ejércitos de criaturas fantásticas sobre un tablero hexagonal-clásico
de 10 × 6 casillas, en un claro de bosque iluminado por la luna.

![Heroes Battle](docs/screenshot.png)

---

## 🎮 Cómo jugar

### Objetivo
Elimina **todas las unidades del ejército rival**. El último bando en pie gana la batalla.

### Los dos ejércitos

| 🔵 Alianza (Jugador 1) | 🔴 Horda (Jugador 2) |
| --- | --- |
| **Espadachines** — infantería resistente | **Orcos** — infantería pesada |
| **Arqueros** — ataque a distancia | **Ballesteros** — ataque a distancia |
| **Caballeros** — caballería de élite | **Lobos** — atacantes rápidos |

### Flujo de un turno
1. El **orden de actuación lo decide la iniciativa** de cada unidad (mayor iniciativa actúa
   antes). El turno avanza automáticamente.
2. La unidad activa se resalta con un **anillo dorado pulsante** y aparece reflejada en el
   panel **UNIDAD ACTIVA** de la derecha.
3. En tu turno puedes hacer **una** de estas acciones:
   - **Mover** → haz clic en cualquier casilla resaltada en **azul** (dentro de tu rango de
     velocidad).
   - **Atacar** → haz clic en cualquier enemigo resaltado en **rojo** (dentro de tu rango de
     ataque). Las unidades a distancia disparan proyectiles; las de cuerpo a cuerpo se lanzan
     contra el enemigo.
   - **Pasar turno** → pulsa el botón **PASAR TURNO** para no hacer nada.
4. Tras actuar, el turno pasa a la siguiente unidad por iniciativa.

### Indicadores en pantalla
- **Cabecera**: título del juego, ronda actual, unidad en turno y a qué jugador pertenece.
- **Estandartes ALIANZA / HORDA**: se iluminan para señalar **de quién es el turno**.
- **Panel inferior de equipos**: vida (barra verde→amarilla→roja), número de criaturas,
  ataque y defensa de **cada** unidad de ambos bandos en tiempo real.
- **Registro de batalla**: las últimas acciones (movimientos, daño infligido, bajas).

### 🔊 Sonido
El juego genera música y efectos **de forma procedural** (Web Audio API, sin archivos
externos): una melodía medieval en modo dórico de fondo y efectos para mover, atacar cuerpo a
cuerpo, disparar y caer en combate. El audio se activa con el **primer clic** (requisito de los
navegadores).

---

## 📊 Estadísticas de las unidades

| Unidad | Uds | Vida/ud | Ataque | Defensa | Daño | Velocidad | Iniciativa | Rango |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Espadachines** | 20 | 10 | 5 | 4 | 2–4 | 4 | 8 | 1 |
| **Arqueros**     | 12 | 7  | 4 | 2 | 2–3 | 3 | 10 | 6 |
| **Caballeros**   | 5  | 20 | 8 | 6 | 5–8 | 5 | 9 | 1 |
| **Orcos**        | 20 | 12 | 6 | 3 | 2–5 | 3 | 6 | 1 |
| **Ballesteros**  | 12 | 8  | 5 | 3 | 2–4 | 3 | 7 | 6 |
| **Lobos**        | 8  | 12 | 7 | 3 | 3–5 | 6 | 11 | 1 |

### Fórmula de daño
```
dañoBase    = nº de criaturas × aleatorio(minDamage, maxDamage)
modificador = 1 + (ataque − defensa) × 0.05
dañoFinal   = max(1, floor(dañoBase × modificador))
```
El daño se aplica primero a la criatura herida del stack y luego elimina criaturas completas,
reduciendo el contador de la unidad.

---

## 🚀 Cómo ejecutar el juego

### Opción A — jugar directamente (sin instalar nada)
El juego ya está **compilado** en la carpeta `dist/`. Solo necesitas servir la carpeta con un
servidor estático (los módulos ES no funcionan abriendo el `.html` con `file://`):

```bash
# desde la raíz del repositorio
npx serve .
# luego abre  http://localhost:3000/heroes-GGP/index.html
```

O desde el índice de juegos del repositorio (`index.html` raíz → enlace **heroes**).

### Opción B — modo desarrollo
```bash
cd heroes-GGP
npm install
npm run dev      # servidor de desarrollo con recarga en caliente
```

### Compilar de nuevo
```bash
npm run build    # genera dist/ (game.html + assets/main.js)
```

---

## 🛠️ Stack técnico

- **Motor**: [Phaser 3](https://phaser.io/) (WebGL/Canvas)
- **Lenguaje**: TypeScript (modo estricto)
- **Bundler**: Vite
- **Gráficos**: 100 % dibujados con la API de Phaser Graphics — **sin assets externos**
- **Audio**: Web Audio API procedural — **sin archivos de sonido**
- **Lienzo**: 960 × 640 px

### Arquitectura

```
heroes-GGP/
├── index.html            # redirección al juego compilado (para el lanzador)
├── dist/                 # salida compilada (incluida en el repo, lista para jugar)
│   ├── game.html
│   └── assets/main.js
├── src/
│   ├── main.ts           # arranque de Phaser
│   ├── scenes/
│   │   ├── BootScene.ts
│   │   └── BattleScene.ts    # bucle de juego, UI, animaciones, audio
│   ├── models/           # Unit, BattleState (tipos puros)
│   ├── data/             # datos de las unidades y su aspecto visual
│   ├── systems/          # TurnSystem, MovementSystem, CombatSystem, AudioSystem
│   └── objects/          # Tile, UnitSprite (criaturas animadas)
├── prompts.md            # registro de prompts usados con la IA
└── README.md             # esta guía
```

La lógica de juego (turnos, movimiento, combate) está **separada de la presentación**
(escenas y objetos visuales), de modo que las reglas son independientes de Phaser y fáciles de
testear.

---

## ✨ Características destacadas

- Criaturas **ilustradas y animadas** con Phaser Graphics (bob de reposo, embestida al atacar,
  retroceso, parpadeo al recibir daño y animación de muerte).
- **Proyectiles** para las unidades a distancia (flechas y virotes que rotan hacia el objetivo).
- Ambientación de **bosque nocturno**: luna, estrellas, silueta de arboleda y tablero de hierba.
- **Indicador de turno** claro mediante estandartes de cada bando.
- **Panel de estado de equipos** con barras de vida en vivo.
- **Música y efectos** medievales generados en tiempo real.
- **Pantalla de victoria** con el bando ganador y opción de reiniciar.

¡Que gane el mejor estratega! ⚔️
