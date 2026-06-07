import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { BattleScene } from "./scenes/BattleScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 960,
  height: 640,
  backgroundColor: "#0a0a0a",
  parent: "game",
  scene: [BootScene, BattleScene],
  pixelArt: true,
  antialias: false
};

new Phaser.Game(config);
