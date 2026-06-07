import Phaser from "phaser";
import { TILE_SIZE } from "../systems/MovementSystem";

export type TileState = "normal" | "move" | "attack";

// Forest clearing — grass earth tones
const TILE_EVEN  = 0x527634;
const TILE_ODD   = 0x3d5a26;
const TILE_EDGE  = 0x28401a;

export class Tile {
  private highlightGfx: Phaser.GameObjects.Graphics;
  private hitZone: Phaser.GameObjects.Rectangle;
  private readonly px: number;
  private readonly py: number;
  readonly gridX: number;
  readonly gridY: number;

  constructor(
    scene: Phaser.Scene,
    gridX: number,
    gridY: number,
    offsetX: number,
    offsetY: number
  ) {
    this.gridX = gridX;
    this.gridY = gridY;
    this.px = offsetX + gridX * TILE_SIZE;
    this.py = offsetY + gridY * TILE_SIZE;

    // Background (checkerboard)
    const base = scene.add.graphics();
    const isEven = (gridX + gridY) % 2 === 0;
    base.fillStyle(isEven ? TILE_EVEN : TILE_ODD);
    base.fillRect(this.px, this.py, TILE_SIZE, TILE_SIZE);

    // Subtle inner bevel — lighter top/left edge
    base.fillStyle(0xffffff, 0.07);
    base.fillRect(this.px, this.py, TILE_SIZE, 1);
    base.fillRect(this.px, this.py, 1, TILE_SIZE);

    // Tile border
    base.lineStyle(1, TILE_EDGE, 0.7);
    base.strokeRect(this.px, this.py, TILE_SIZE, TILE_SIZE);
    base.setDepth(0);

    // Overlay for move/attack highlights
    this.highlightGfx = scene.add.graphics();
    this.highlightGfx.setDepth(1);

    // Invisible hit zone (full tile)
    this.hitZone = scene.add.rectangle(
      this.px + TILE_SIZE / 2,
      this.py + TILE_SIZE / 2,
      TILE_SIZE,
      TILE_SIZE,
      0x000000,
      0
    );
    this.hitZone.setDepth(1);
  }

  setState(state: TileState) {
    this.highlightGfx.clear();
    if (state === "normal") return;

    const color = state === "move" ? 0x00aaff : 0xff2222;
    const alpha  = state === "move" ? 0.22    : 0.28;

    this.highlightGfx.fillStyle(color, alpha);
    this.highlightGfx.fillRect(this.px + 1, this.py + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    this.highlightGfx.lineStyle(2, color, state === "move" ? 0.75 : 0.85);
    this.highlightGfx.strokeRect(this.px + 1, this.py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }

  setInteractive(callback: (gx: number, gy: number) => void) {
    this.hitZone.setInteractive();
    this.hitZone.on("pointerdown", () => callback(this.gridX, this.gridY));
    this.hitZone.on("pointerover", () => {
      this.highlightGfx.setAlpha(0.8);
    });
    this.hitZone.on("pointerout", () => {
      this.highlightGfx.setAlpha(1);
    });
  }
}
