import Phaser from "phaser";
import type { Unit } from "../models/Unit";
import { TILE_SIZE } from "../systems/MovementSystem";
import { UNIT_VISUALS, ACTIVE_GLOW_COLOR } from "../data/unitVisuals";

const S  = TILE_SIZE - 8; // 56
const HS = S / 2;         // 28

export class UnitSprite {
  private container: Phaser.GameObjects.Container;
  private bodyGfx: Phaser.GameObjects.Graphics;
  private glowGfx: Phaser.GameObjects.Graphics;
  private countText: Phaser.GameObjects.Text;
  private hitZone: Phaser.GameObjects.Rectangle;

  private glowTween?: Phaser.Tweens.Tween;
  private idleTween?: Phaser.Tweens.Tween;

  private offsetX: number;
  private offsetY: number;

  readonly unitId: string;

  constructor(scene: Phaser.Scene, unit: Unit, offsetX: number, offsetY: number) {
    this.unitId  = unit.id;
    this.offsetX = offsetX;
    this.offsetY = offsetY;

    const vis = UNIT_VISUALS[unit.id] ?? {
      icon: "?",
      bodyColor:   unit.playerId === 1 ? 0x1a3d6e : 0x6e1a1a,
      accentColor: unit.playerId === 1 ? 0x5599ee : 0xee4444,
      glowColor:   unit.playerId === 1 ? 0x5599ff : 0xff5555,
    };

    // ── Glow ring (active unit) ──────────────────────────────────────────────
    this.glowGfx = scene.add.graphics();
    this.buildGlow(this.glowGfx);
    this.glowGfx.setVisible(false);

    // ── Creature body ────────────────────────────────────────────────────────
    this.bodyGfx = scene.add.graphics();
    this.drawCreature(this.bodyGfx, unit.id, vis.bodyColor, vis.accentColor);

    // ── Count badge (bottom-right) ───────────────────────────────────────────
    this.countText = scene.add.text(HS - 1, HS - 1, String(unit.count), {
      fontSize: "13px",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 4,
      backgroundColor: "#00000099",
      padding: { x: 3, y: 1 },
    });
    this.countText.setOrigin(1, 1);

    // ── Hit zone ─────────────────────────────────────────────────────────────
    this.hitZone = scene.add.rectangle(0, 0, S, S, 0x000000, 0);
    this.hitZone.setInteractive();

    this.container = scene.add.container(0, 0, [
      this.glowGfx,
      this.bodyGfx,
      this.countText,
      this.hitZone,
    ]);
    this.container.setDepth(5);
    this.setPosition(unit.x, unit.y);

    // Glow pulse
    this.glowTween = scene.tweens.add({
      targets: this.glowGfx,
      alpha: { from: 0.35, to: 1 },
      duration: 620,
      yoyo: true,
      repeat: -1,
      paused: true,
    });

    // Idle bob (staggered so not all units bob in sync)
    const bobDuration = 850 + Math.floor(unit.id.charCodeAt(unit.id.length - 1) % 5) * 80;
    this.idleTween = scene.tweens.add({
      targets: this.bodyGfx,
      y: { from: -2, to: 3 },
      duration: bobDuration,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  // ── Creature drawing dispatcher ────────────────────────────────────────────

  private drawCreature(
    gfx: Phaser.GameObjects.Graphics,
    unitId: string,
    body: number,
    accent: number
  ) {
    switch (unitId) {
      case "p1_swordsman":   this.drawSwordsman(gfx, body, accent);   break;
      case "p1_archer":      this.drawArcher(gfx, body, accent);      break;
      case "p1_knight":      this.drawKnight(gfx, body, accent);      break;
      case "p2_orc":         this.drawOrc(gfx, body, accent);         break;
      case "p2_crossbowman": this.drawCrossbowman(gfx, body, accent); break;
      case "p2_wolf":        this.drawWolf(gfx, body, accent);        break;
      default:               this.drawDefault(gfx, body, accent);     break;
    }
  }

  // ── Individual creature drawings ───────────────────────────────────────────

  private drawSwordsman(gfx: Phaser.GameObjects.Graphics, body: number, accent: number) {
    const dk = this.dk(body);
    // Shadow
    gfx.fillStyle(0x000000, 0.28); gfx.fillEllipse(1, 24, 38, 8);
    // Legs
    gfx.fillStyle(dk); gfx.fillRect(2, 8, 9, 15);
    gfx.fillStyle(body); gfx.fillRect(-10, 8, 9, 15);
    gfx.fillStyle(accent, 0.45);
    gfx.fillRect(-10, 19, 9, 4); gfx.fillRect(2, 19, 9, 4);
    // Cape
    gfx.fillStyle(accent, 0.65);
    gfx.fillTriangle(-14, 0, -24, 22, -6, 22);
    // Torso
    gfx.fillStyle(body); gfx.fillRect(-13, -10, 26, 20);
    gfx.fillStyle(accent, 0.42); gfx.fillRoundedRect(-11, -9, 22, 12, 3);
    // Belt + buckle
    gfx.fillStyle(0x553311); gfx.fillRect(-13, 8, 26, 4);
    gfx.fillStyle(0xffd700, 0.85); gfx.fillRect(-3, 7, 6, 6);
    // Shield (left arm)
    gfx.fillStyle(accent); gfx.fillRoundedRect(-23, -9, 11, 17, 3);
    gfx.fillStyle(0xffd700, 0.9); gfx.fillCircle(-17, -1, 3);
    gfx.lineStyle(1, 0xffd700, 0.5); gfx.strokeRoundedRect(-23, -9, 11, 17, 3);
    // Right arm
    gfx.fillStyle(body); gfx.fillRect(13, -12, 8, 14);
    // Sword blade
    gfx.fillStyle(0xd4d4d4); gfx.fillRect(15, -32, 5, 27);
    gfx.fillStyle(0xbbbbbb); gfx.fillTriangle(15, -32, 20, -32, 17, -42);
    // Guard + grip
    gfx.fillStyle(0xffd700); gfx.fillRect(11, -7, 13, 4);
    gfx.fillStyle(0x552211); gfx.fillRect(15, -3, 5, 7);
    // Head/helmet
    gfx.fillStyle(body); gfx.fillCircle(0, -19, 11);
    gfx.fillStyle(dk); gfx.fillRect(-9, -23, 18, 8);
    gfx.lineStyle(2, accent, 0.9); gfx.lineBetween(-7, -19, 7, -19);
    // Plume
    gfx.fillStyle(accent, 0.9); gfx.fillRect(-2, -32, 4, 10);
    gfx.fillStyle(0xffffff, 0.25); gfx.fillRect(-1, -32, 2, 8);
    gfx.lineStyle(1, accent, 0.5); gfx.strokeCircle(0, -19, 11);
  }

  private drawArcher(gfx: Phaser.GameObjects.Graphics, body: number, accent: number) {
    const dk = this.dk(body);
    gfx.fillStyle(0x000000, 0.28); gfx.fillEllipse(0, 24, 32, 7);
    // Legs (kneeling)
    gfx.fillStyle(body); gfx.fillRect(-8, 6, 7, 17); gfx.fillRect(1, 6, 7, 13);
    gfx.fillStyle(accent, 0.4); gfx.fillEllipse(-4, 22, 10, 5);
    // Quiver on back
    gfx.fillStyle(dk); gfx.fillRoundedRect(-17, -14, 7, 20, 2);
    gfx.fillStyle(0xcccccc);
    gfx.fillRect(-16, -18, 2, 6); gfx.fillRect(-13, -18, 2, 6); gfx.fillRect(-10, -18, 2, 6);
    // Torso
    gfx.fillStyle(body); gfx.fillRect(-9, -10, 18, 17);
    gfx.fillStyle(accent, 0.38); gfx.fillRoundedRect(-8, -9, 16, 10, 2);
    // Bow (left side)
    gfx.lineStyle(4, 0x885533, 1);
    gfx.beginPath(); gfx.arc(-16, -3, 14, -1.22, 1.22, false); gfx.strokePath();
    // String
    const bx = Math.round(-16 + 14 * Math.cos(1.22));
    const by1 = Math.round(-3 + 14 * Math.sin(-1.22));
    const by2 = Math.round(-3 + 14 * Math.sin(1.22));
    gfx.lineStyle(1.5, 0xddddaa, 1); gfx.lineBetween(bx, by1, bx, by2);
    // Arrow nocked
    gfx.fillStyle(0xcccccc); gfx.fillRect(-14, -5, 22, 2);
    gfx.fillTriangle(-14, -4, -14, -7, -18, -5);
    // Arms
    gfx.fillStyle(body);
    gfx.fillRect(-9, -7, 6, 12);
    gfx.fillRect(6, -7, 6, 10); gfx.fillRect(9, -5, 6, 4);
    // Head + hood
    gfx.fillStyle(body); gfx.fillCircle(1, -17, 9);
    gfx.fillStyle(accent, 0.85); gfx.fillTriangle(-8, -16, 10, -16, 1, -29);
    gfx.fillStyle(dk); gfx.fillTriangle(-6, -15, 8, -15, 1, -25);
    gfx.lineStyle(1, accent, 0.5); gfx.strokeCircle(1, -17, 9);
  }

  private drawKnight(gfx: Phaser.GameObjects.Graphics, body: number, accent: number) {
    const dk = this.dk(body);
    gfx.fillStyle(0x000000, 0.32); gfx.fillEllipse(0, 25, 48, 10);
    // Legs (heavy plate)
    gfx.fillStyle(body);
    gfx.fillRect(-14, 7, 12, 17); gfx.fillRect(2, 7, 12, 17);
    gfx.fillStyle(accent, 0.38);
    gfx.fillRect(-14, 15, 12, 5); gfx.fillRect(2, 15, 12, 5);
    // Cape
    gfx.fillStyle(accent, 0.72); gfx.fillTriangle(-16, -2, -28, 23, -8, 23);
    gfx.fillStyle(this.dk(accent)); gfx.fillTriangle(-16, -2, -22, 21, -8, 21);
    // Torso
    gfx.fillStyle(body); gfx.fillRect(-16, -12, 32, 21);
    gfx.fillStyle(accent, 0.48);
    gfx.fillRoundedRect(-14, -11, 14, 13, 3); gfx.fillRoundedRect(0, -11, 14, 13, 3);
    // Cross emblem
    gfx.fillStyle(0xffd700, 0.9);
    gfx.fillRect(-3, -10, 6, 12); gfx.fillRect(-8, -6, 16, 4);
    // Left shoulder
    gfx.fillStyle(body); gfx.fillRect(-25, -10, 11, 15);
    gfx.fillStyle(accent, 0.55); gfx.fillEllipse(-19, -13, 15, 10);
    // Lance
    gfx.fillStyle(0x996633); gfx.fillRect(17, -48, 5, 56);
    gfx.fillStyle(0xd4d4d4); gfx.fillTriangle(16, -48, 22, -48, 19, -60);
    gfx.fillStyle(0xffd700); gfx.fillRect(13, -32, 14, 4);
    // Head (full helm)
    gfx.fillStyle(body); gfx.fillCircle(0, -21, 13);
    gfx.fillStyle(dk); gfx.fillRect(-11, -26, 22, 13);
    gfx.lineStyle(2, 0x000000, 0.55);
    gfx.lineBetween(-9, -20, 9, -20); gfx.lineBetween(0, -26, 0, -13);
    // Plume
    gfx.fillStyle(0xcc2222, 0.9); gfx.fillEllipse(0, -35, 8, 18);
    gfx.fillStyle(0xff5555, 0.6); gfx.fillEllipse(0, -35, 4, 14);
    gfx.lineStyle(1, accent, 0.6); gfx.strokeCircle(0, -21, 13);
  }

  private drawOrc(gfx: Phaser.GameObjects.Graphics, body: number, accent: number) {
    const dk = this.dk(body);
    gfx.fillStyle(0x000000, 0.32); gfx.fillEllipse(1, 25, 50, 10);
    // Legs (wide + stubby)
    gfx.fillStyle(body); gfx.fillRect(-15, 7, 13, 16); gfx.fillRect(2, 7, 13, 16);
    gfx.fillStyle(accent, 0.45); gfx.fillRect(-15, 15, 13, 5); gfx.fillRect(2, 15, 13, 5);
    // Loincloth
    gfx.fillStyle(0x553311); gfx.fillTriangle(-8, 7, 8, 7, 0, 18);
    // Wide torso
    gfx.fillStyle(body); gfx.fillRect(-20, -12, 40, 21);
    gfx.fillStyle(accent, 0.45);
    gfx.fillRoundedRect(-18, -11, 16, 13, 2); gfx.fillRoundedRect(2, -11, 16, 13, 2);
    // Left arm (dangling)
    gfx.fillStyle(body); gfx.fillRect(-30, -10, 11, 20);
    gfx.fillStyle(dk); gfx.fillEllipse(-25, 10, 14, 8);
    // Right arm + club (raised)
    gfx.fillStyle(body); gfx.fillRect(19, -14, 11, 22);
    gfx.fillStyle(0x553311); gfx.fillRect(21, -38, 7, 26);
    gfx.fillStyle(0x442200); gfx.fillRoundedRect(17, -53, 15, 19, 4);
    gfx.fillStyle(0x888888);
    gfx.fillTriangle(16, -51, 14, -46, 18, -51);
    gfx.fillTriangle(32, -51, 34, -46, 32, -46);
    gfx.fillTriangle(24, -54, 22, -52, 26, -52);
    // Big head
    gfx.fillStyle(body); gfx.fillCircle(0, -21, 14);
    gfx.fillStyle(dk); gfx.fillRect(-12, -29, 24, 8); // brow ridge
    // Scars
    gfx.lineStyle(1.5, 0x000000, 0.45);
    gfx.lineBetween(-7, -25, -3, -21); gfx.lineBetween(5, -25, 9, -21);
    // Tusks
    gfx.fillStyle(0xeeeebb);
    gfx.fillTriangle(-9, -12, -5, -12, -9, -5); gfx.fillTriangle(5, -12, 9, -12, 9, -5);
    // Red eyes
    gfx.fillStyle(0xff2200);
    gfx.fillCircle(-5, -23, 4); gfx.fillCircle(5, -23, 4);
    gfx.fillStyle(0x000000);
    gfx.fillCircle(-5, -23, 2); gfx.fillCircle(5, -23, 2);
    gfx.lineStyle(1, accent, 0.5); gfx.strokeCircle(0, -21, 14);
  }

  private drawCrossbowman(gfx: Phaser.GameObjects.Graphics, body: number, accent: number) {
    const dk = this.dk(body);
    gfx.fillStyle(0x000000, 0.28); gfx.fillEllipse(2, 24, 34, 7);
    // Legs
    gfx.fillStyle(body); gfx.fillRect(-9, 7, 8, 16); gfx.fillRect(1, 7, 8, 16);
    // Torso
    gfx.fillStyle(body); gfx.fillRect(-11, -10, 22, 18);
    gfx.fillStyle(accent, 0.42); gfx.fillRoundedRect(-10, -9, 20, 11, 2);
    // Arms holding crossbow
    gfx.fillStyle(body); gfx.fillRect(-10, -6, 9, 10); gfx.fillRect(9, -6, 8, 10);
    // Crossbow stock
    gfx.fillStyle(0x885522); gfx.fillRoundedRect(-1, -8, 20, 6, 2);
    gfx.fillStyle(0x553311); gfx.fillRect(13, -17, 5, 21);
    // Prod (bow arms)
    gfx.lineStyle(4, 0x664411, 1);
    gfx.lineBetween(15, -17, 7, -21); gfx.lineBetween(15, 4, 7, 8);
    // String
    gfx.lineStyle(1.5, 0xddddaa, 1); gfx.lineBetween(7, -21, 7, 8);
    // Bolt
    gfx.fillStyle(0xcccccc); gfx.fillRect(7, -6, 15, 3);
    gfx.fillTriangle(7, -5, 7, -8, 3, -6);
    // Head
    gfx.fillStyle(body); gfx.fillCircle(1, -17, 10);
    gfx.fillStyle(dk); gfx.fillRect(-10, -22, 20, 7);
    gfx.fillStyle(accent, 0.7); gfx.fillRect(-9, -23, 18, 4);
    gfx.fillStyle(0x442200); gfx.fillCircle(5, -18, 3);
    gfx.fillStyle(0x000000); gfx.fillCircle(5, -18, 1.5);
    gfx.lineStyle(1, accent, 0.5); gfx.strokeCircle(1, -17, 10);
  }

  private drawWolf(gfx: Phaser.GameObjects.Graphics, body: number, accent: number) {
    const dk = this.dk(body);
    gfx.fillStyle(0x000000, 0.28); gfx.fillEllipse(2, 25, 50, 9);
    // Tail
    gfx.fillStyle(body); gfx.fillEllipse(-20, -5, 12, 24);
    gfx.fillStyle(accent, 0.28); gfx.fillEllipse(-20, -5, 6, 18);
    // Body
    gfx.fillStyle(body); gfx.fillEllipse(2, 5, 46, 22);
    gfx.fillStyle(accent, 0.15); gfx.fillEllipse(2, 1, 38, 12);
    // 4 legs
    gfx.fillStyle(body);
    gfx.fillRect(-18, 11, 8, 14); gfx.fillRect(-7, 11, 8, 14);
    gfx.fillRect(4, 11, 8, 14);  gfx.fillRect(15, 11, 8, 14);
    gfx.fillStyle(dk);
    gfx.fillEllipse(-14, 24, 11, 5); gfx.fillEllipse(-3, 24, 11, 5);
    gfx.fillEllipse(8, 24, 11, 5);  gfx.fillEllipse(19, 24, 11, 5);
    // Neck
    gfx.fillStyle(body); gfx.fillRect(15, -9, 11, 16);
    // Head
    gfx.fillStyle(body); gfx.fillEllipse(24, -9, 22, 18);
    gfx.fillStyle(dk); gfx.fillEllipse(30, -5, 14, 10); // snout
    gfx.fillStyle(0x220000); gfx.fillEllipse(34, -7, 6, 4); // nose
    // Mouth
    gfx.fillStyle(0x880000, 0.85); gfx.fillEllipse(31, -2, 12, 6);
    gfx.fillStyle(0xffffff);
    gfx.fillTriangle(25, -3, 28, -3, 26, 0);
    gfx.fillTriangle(29, -3, 32, -3, 30, 0);
    gfx.fillTriangle(33, -3, 36, -3, 34, 0);
    // Eye
    gfx.fillStyle(0xff9900); gfx.fillCircle(18, -13, 4);
    gfx.fillStyle(0x000000); gfx.fillCircle(18, -13, 2);
    gfx.fillStyle(0xffcc44, 0.5); gfx.fillCircle(17, -14, 1.5);
    // Ears
    gfx.fillStyle(body);
    gfx.fillTriangle(14, -15, 18, -27, 22, -13);
    gfx.fillTriangle(20, -15, 24, -25, 28, -15);
    gfx.fillStyle(accent, 0.48);
    gfx.fillTriangle(15, -15, 18, -23, 21, -15);
    gfx.fillTriangle(21, -15, 24, -22, 27, -15);
    gfx.lineStyle(1, accent, 0.4); gfx.strokeEllipse(2, 5, 46, 22);
  }

  private drawDefault(gfx: Phaser.GameObjects.Graphics, body: number, accent: number) {
    gfx.fillStyle(body); gfx.fillRoundedRect(-HS, -HS, S, S, 7);
    gfx.lineStyle(2, accent, 1); gfx.strokeRoundedRect(-HS, -HS, S, S, 7);
  }

  /** Darken a packed RGB color by multiplying each channel by factor (0–1). */
  private dk(color: number, factor = 0.62): number {
    const r = Math.floor(((color >> 16) & 0xff) * factor);
    const g = Math.floor(((color >> 8)  & 0xff) * factor);
    const b = Math.floor((color         & 0xff) * factor);
    return (r << 16) | (g << 8) | b;
  }

  private buildGlow(gfx: Phaser.GameObjects.Graphics) {
    const pad = 6;
    gfx.fillStyle(ACTIVE_GLOW_COLOR, 0.07);
    gfx.fillRoundedRect(-HS - pad - 4, -HS - pad - 4, S + (pad + 4) * 2, S + (pad + 4) * 2, 14);
    gfx.fillStyle(ACTIVE_GLOW_COLOR, 0.12);
    gfx.fillRoundedRect(-HS - pad, -HS - pad, S + pad * 2, S + pad * 2, 11);
    gfx.lineStyle(3, ACTIVE_GLOW_COLOR, 1);
    gfx.strokeRoundedRect(-HS - 4, -HS - 4, S + 8, S + 8, 10);
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  setPosition(gx: number, gy: number) {
    const wx = this.offsetX + gx * TILE_SIZE + TILE_SIZE / 2;
    const wy = this.offsetY + gy * TILE_SIZE + TILE_SIZE / 2;
    this.container.setPosition(wx, wy);
  }

  getWorldPos(): { x: number; y: number } {
    return { x: this.container.x, y: this.container.y };
  }

  update(unit: Unit) {
    this.countText.setText(String(unit.count));
    this.setPosition(unit.x, unit.y);
    if (unit.isDead) this.container.setAlpha(0);
  }

  setActive(active: boolean) {
    this.glowGfx.setVisible(active);
    if (active) {
      this.glowTween?.resume();
    } else {
      this.glowTween?.pause();
      this.glowGfx.setAlpha(1);
    }
  }

  setActed(acted: boolean) {
    const a = acted ? 0.42 : 1;
    this.bodyGfx.setAlpha(a);
    this.countText.setAlpha(a + 0.12);
  }

  // ── Animations ─────────────────────────────────────────────────────────────

  /** Smooth slide to a new grid cell. */
  playMoveAnimation(gx: number, gy: number, scene: Phaser.Scene, onComplete: () => void) {
    const tx = this.offsetX + gx * TILE_SIZE + TILE_SIZE / 2;
    const ty = this.offsetY + gy * TILE_SIZE + TILE_SIZE / 2;
    scene.tweens.add({
      targets: this.container,
      x: tx, y: ty,
      duration: 300,
      ease: "Power2",
      onComplete,
    });
  }

  /**
   * Melee: lunge toward target → fire onHit at peak → recoil back → fire onComplete.
   */
  playAttackAnimation(
    targetWX: number,
    targetWY: number,
    scene: Phaser.Scene,
    onHit: () => void,
    onComplete: () => void
  ) {
    const sx = this.container.x;
    const sy = this.container.y;
    const dx = (targetWX - sx) * 0.44;
    const dy = (targetWY - sy) * 0.44;

    scene.tweens.add({
      targets: this.container,
      x: sx + dx, y: sy + dy,
      duration: 110,
      ease: "Power3",
      onComplete: () => {
        onHit();
        scene.tweens.add({
          targets: this.container,
          x: sx, y: sy,
          duration: 210,
          ease: "Power2Out",
          onComplete,
        });
      },
    });
  }

  /** Ranged: quick recoil shake, then calls onComplete for the scene to launch a projectile. */
  playRangedAnimation(scene: Phaser.Scene, onComplete: () => void) {
    const sx = this.container.x;
    scene.tweens.add({
      targets: this.container,
      x: sx - 9,
      duration: 75,
      ease: "Power2",
      yoyo: true,
      onComplete,
    });
  }

  /** Red flash + horizontal shake when hit. */
  playHitAnimation(scene: Phaser.Scene) {
    const sx = this.container.x;
    scene.tweens.add({
      targets: this.bodyGfx,
      alpha: { from: 0.1, to: 1 },
      duration: 75,
      yoyo: true,
      repeat: 1,
    });
    scene.tweens.add({
      targets: this.container,
      x: sx + 7,
      duration: 45,
      yoyo: true,
      repeat: 2,
      onComplete: () => { this.container.setX(sx); },
    });
  }

  /** Spin + shrink + fade on death. */
  playDeathAnimation(scene: Phaser.Scene, onComplete: () => void) {
    this.idleTween?.stop();
    this.glowTween?.stop();
    scene.tweens.add({
      targets: this.container,
      alpha: 0,
      scaleX: 0.05,
      scaleY: 0.05,
      angle: 110,
      duration: 500,
      ease: "Power2",
      onComplete,
    });
  }

  onPointerDown(cb: () => void) {
    type EvData = { stopPropagation: () => void };
    this.hitZone.on(
      "pointerdown",
      (_p: unknown, _lx: unknown, _ly: unknown, event: EvData) => {
        event?.stopPropagation();
        cb();
      }
    );
  }

  destroy() {
    this.glowTween?.destroy();
    this.idleTween?.destroy();
    this.container.destroy();
  }
}
