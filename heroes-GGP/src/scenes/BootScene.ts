import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    // No external assets — all visuals are drawn via Phaser Graphics
  }

  create() {
    this.scene.start("BattleScene");
  }
}
