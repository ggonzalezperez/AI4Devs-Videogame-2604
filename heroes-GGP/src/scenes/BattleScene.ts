import Phaser from "phaser";
import type { Unit } from "../models/Unit";
import { createInitialBattleState } from "../models/BattleState";
import { TurnSystem } from "../systems/TurnSystem";
import { getValidMoves, TILE_SIZE } from "../systems/MovementSystem";
import {
  getAttackableEnemies,
  calculateDamage,
  applyDamage,
  checkWinner,
} from "../systems/CombatSystem";
import { AudioSystem } from "../systems/AudioSystem";
import { Tile } from "../objects/Tile";
import { UnitSprite } from "../objects/UnitSprite";

const BOARD_OFFSET_X = 4;
const BOARD_OFFSET_Y = 56;
const STATS_X        = 658;
const STATS_Y        = 60;
const MSG_Y          = 448;
const TEAMS_Y        = 526;   // team status panel top
const CANVAS_W       = 960;
const CANVAS_H       = 640;
const GOLD           = "#d4af37";
const GOLD_N         = 0xd4af37;

export class BattleScene extends Phaser.Scene {
  private battleState   = createInitialBattleState();
  private turnSystem!: TurnSystem;

  private tiles: Tile[][] = [];
  private unitSprites = new Map<string, UnitSprite>();

  private headerText!: Phaser.GameObjects.Text;
  private statsText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private messageLines: string[] = [];
  private passButton!: Phaser.GameObjects.Text;
  private restartButton!: Phaser.GameObjects.Text;

  private gameOver     = false;
  private isAnimating  = false;
  private musicStarted = false;

  private audio?: AudioSystem;
  private p1BannerTxt!: Phaser.GameObjects.Text;
  private p2BannerTxt!: Phaser.GameObjects.Text;
  private teamTexts    = new Map<string, Phaser.GameObjects.Text>();
  private initCounts   = new Map<string, number>();
  private teamBarsGfx!: Phaser.GameObjects.Graphics;

  constructor() {
    super("BattleScene");
  }

  create() {
    this.battleState  = createInitialBattleState();
    this.turnSystem   = new TurnSystem(this.battleState.units);
    this.gameOver     = false;
    this.isAnimating  = false;
    this.messageLines = [];
    this.unitSprites.clear();
    this.teamTexts.clear();
    this.initCounts.clear();
    this.tiles = [];

    // Snapshot initial unit counts for team-panel HP bars
    for (const u of this.battleState.units) this.initCounts.set(u.id, u.count);

    // Audio — recreate on restart, auto-resume if already unlocked
    this.audio?.destroy();
    this.audio = new AudioSystem();
    if (this.musicStarted) {
      this.audio.resume();
      this.audio.startMusic();
    } else {
      this.input.once("pointerdown", () => {
        this.musicStarted = true;
        this.audio?.resume();
        this.audio?.startMusic();
      });
    }

    this.createBackground();
    this.createBoardFrame();
    this.createBoardTiles();
    this.createUnitSprites();
    this.createUI();
    this.createPlayerBanners();
    this.createTeamPanel();
    this.refreshTurn();
  }

  // ── Forest background & board frame ───────────────────────────────────────

  private drawTree(
    gfx: Phaser.GameObjects.Graphics,
    x: number, y: number, s: number
  ) {
    const h = Math.round(72 * s);
    const w = Math.round(26 * s);
    const tk = Math.max(2, Math.round(4 * s));

    // Trunk
    gfx.fillStyle(0x261005);
    gfx.fillRect(x - tk, y - Math.round(7 * s), tk * 2, Math.round(9 * s));

    // 4 canopy tiers bottom→top
    const COLORS = [0x071507, 0x0b1e0b, 0x0f2610, 0x132e13];
    const tiers = [
      { wm: 1.00, hm: 0.28, yb: 0.00 },
      { wm: 0.78, hm: 0.26, yb: 0.20 },
      { wm: 0.60, hm: 0.24, yb: 0.37 },
      { wm: 0.42, hm: 0.22, yb: 0.53 },
    ];
    for (let i = 0; i < tiers.length; i++) {
      const { wm, hm, yb } = tiers[i];
      const tw = Math.round(w * wm);
      const th = Math.round(h * hm);
      const by = y - Math.round(h * yb);
      gfx.fillStyle(COLORS[i]);
      gfx.fillTriangle(x - tw, by, x + tw, by, x, by - th);
    }
  }

  private createBackground() {
    const gfx = this.add.graphics().setDepth(-2);

    // ── Base: deep forest night ──────────────────────────────────────────────
    gfx.fillStyle(0x06100a);
    gfx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // ── Night sky in header strip ────────────────────────────────────────────
    gfx.fillStyle(0x050c1c);
    gfx.fillRect(0, 0, CANVAS_W, 56);
    // Subtle horizon glow (moonlight on treetops)
    gfx.fillStyle(0x0e2820, 0.5);
    gfx.fillRect(0, 38, CANVAS_W, 18);

    // Crescent moon (right side of header)
    gfx.fillStyle(0xeedd99, 0.82);
    gfx.fillCircle(CANVAS_W - 88, 27, 14);
    gfx.fillStyle(0x050c1c, 1);
    gfx.fillCircle(CANVAS_W - 82, 22, 12);

    // Stars (deterministic positions)
    const STARS: [number, number, number][] = [
      [28, 10, 0.55], [78, 18, 0.38], [145, 8, 0.62], [212, 14, 0.35],
      [278, 9, 0.50], [348, 20, 0.42], [415, 7, 0.58], [488, 15, 0.38],
      [552, 21, 0.44], [622, 11, 0.52], [688, 6, 0.40], [728, 17, 0.50],
      [792, 12, 0.36], [845, 22, 0.44],
    ];
    for (const [sx, sy, a] of STARS) {
      gfx.fillStyle(0xffffff, a);
      gfx.fillCircle(sx, sy, sx % 5 === 0 ? 1.4 : 0.8);
    }

    // ── Dense forest silhouette along board top edge ─────────────────────────
    gfx.fillStyle(0x091409);
    for (let x = 0; x <= CANVAS_W; x += 24) {
      const v = (Math.floor(x / 24)) % 5;
      const h = [26, 16, 22, 14, 20][v];
      gfx.fillTriangle(x, 56, x + 24, 56, x + 12, 56 - h);
    }
  }

  private createBoardFrame() {
    const bw = this.battleState.board.width  * TILE_SIZE;
    const bh = this.battleState.board.height * TILE_SIZE;
    const ox = BOARD_OFFSET_X;
    const oy = BOARD_OFFSET_Y;

    const gfx = this.add.graphics().setDepth(-1);

    // Outer stone frame
    gfx.fillStyle(0x1a1610);
    gfx.fillRect(ox - 10, oy - 10, bw + 20, bh + 20);

    gfx.fillStyle(0x24201a);
    gfx.fillRect(ox - 6, oy - 6, bw + 12, bh + 12);

    // Subtle crack lines (weathered stone)
    gfx.lineStyle(1, 0x100c06, 0.5);
    for (let i = 1; i < 5; i++) {
      const lineY = oy - 10 + i * ((bh + 20) / 5);
      gfx.lineBetween(ox - 10, lineY, ox - 4, lineY + 4);
      gfx.lineBetween(ox + bw + 4, lineY - 3, ox + bw + 10, lineY + 2);
    }

    // Moss highlight on top/left edges
    gfx.fillStyle(0x1e3a10, 0.25);
    gfx.fillRect(ox - 10, oy - 10, bw + 20, 5);
    gfx.fillRect(ox - 10, oy - 10, 5, bh + 20);

    // Gold inner border
    gfx.lineStyle(2, GOLD_N, 0.72);
    gfx.strokeRect(ox - 2, oy - 2, bw + 4, bh + 4);

    // Corner stone blocks with moss inlay
    const corners: [number, number][] = [
      [ox - 10, oy - 10], [ox + bw - 2, oy - 10],
      [ox - 10, oy + bh - 2], [ox + bw - 2, oy + bh - 2],
    ];
    for (const [cx, cy] of corners) {
      gfx.fillStyle(0x38342a);
      gfx.fillRect(cx, cy, 12, 12);
      gfx.fillStyle(0x2a4e18, 0.75); // moss
      gfx.fillRect(cx + 1, cy + 1, 5, 5);
      gfx.lineStyle(1, GOLD_N, 0.55);
      gfx.strokeRect(cx, cy, 12, 12);
    }
  }

  // ── Board ──────────────────────────────────────────────────────────────────

  private createBoardTiles() {
    const { width, height } = this.battleState.board;
    this.tiles = [];
    for (let y = 0; y < height; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < width; x++) {
        const tile = new Tile(this, x, y, BOARD_OFFSET_X, BOARD_OFFSET_Y);
        tile.setInteractive((gx, gy) => this.onTileClick(gx, gy));
        this.tiles[y][x] = tile;
      }
    }
  }

  // ── Units ──────────────────────────────────────────────────────────────────

  private createUnitSprites() {
    for (const unit of this.battleState.units) {
      const sprite = new UnitSprite(this, unit, BOARD_OFFSET_X, BOARD_OFFSET_Y);
      sprite.onPointerDown(() => this.onUnitClick(unit.id));
      this.unitSprites.set(unit.id, sprite);
    }
  }

  private getUnit(id: string): Unit | undefined {
    return this.battleState.units.find((u) => u.id === id);
  }

  private updateUnit(updated: Unit) {
    const idx = this.battleState.units.findIndex((u) => u.id === updated.id);
    if (idx !== -1) this.battleState.units[idx] = updated;
  }

  // ── UI (forest-themed) ────────────────────────────────────────────────────

  private createUI() {
    // ── Header bar — night-sky strip ───────────────────────────────────────
    const hdrBg = this.add.graphics().setDepth(10);
    hdrBg.fillStyle(0x060e1e);
    hdrBg.fillRect(0, 0, CANVAS_W, 52);
    hdrBg.fillStyle(0x0d2a14, 0.55);
    hdrBg.fillRect(0, 36, CANVAS_W, 16);
    hdrBg.lineStyle(2, GOLD_N, 0.65);
    hdrBg.lineBetween(0, 52, CANVAS_W, 52);
    hdrBg.lineStyle(1, 0x2a5a1a, 0.5);
    hdrBg.lineBetween(8, 48, CANVAS_W - 8, 48);
    hdrBg.fillStyle(0x2a7a1a, 0.7);
    hdrBg.fillTriangle(8, 50, 14, 50, 11, 44);
    hdrBg.fillTriangle(CANVAS_W - 8, 50, CANVAS_W - 14, 50, CANVAS_W - 11, 44);

    // Game title (top strip)
    this.add.text(CANVAS_W / 2, 10, "✦  HEROES  BATTLE  ✦", {
      fontSize: "10px",
      fontStyle: "bold",
      color: GOLD,
      stroke: "#050c1c",
      strokeThickness: 3,
      letterSpacing: 3,
    }).setOrigin(0.5, 0).setDepth(11);

    // Turn info (lower strip, below title)
    this.headerText = this.add.text(CANVAS_W / 2, 37, "", {
      fontSize: "15px",
      fontStyle: "bold",
      color: GOLD,
      stroke: "#050c1c",
      strokeThickness: 3,
    });
    this.headerText.setOrigin(0.5, 0.5).setDepth(11);

    // ── Right stats panel — dark forest floor with wood border ─────────────
    const panelW = CANVAS_W - STATS_X + 8;
    const panelX = STATS_X - 8;
    const panelH = 388;

    const panelBg = this.add.graphics().setDepth(10);
    // Forest floor base
    panelBg.fillStyle(0x0b1a0a);
    panelBg.fillRect(panelX, BOARD_OFFSET_Y - 2, panelW, panelH);

    // Tree silhouettes in the lower 40% of the panel (behind the text area)
    const treePosPanel: [number, number, number][] = [
      [666, 428, 0.48], [692, 438, 0.42], [718, 432, 0.50], [748, 440, 0.44],
      [778, 430, 0.46], [808, 438, 0.43], [838, 432, 0.50], [868, 436, 0.45],
      [900, 428, 0.47], [932, 440, 0.44], [952, 432, 0.40],
    ];
    for (const [tx, ty, ts] of treePosPanel) {
      this.drawTree(panelBg, tx, ty, ts);
    }

    // Fog band at bottom of panel (over trees, below text)
    panelBg.fillStyle(0x0b1a0a, 0.55);
    panelBg.fillRect(panelX, BOARD_OFFSET_Y + 280, panelW, 108);

    // Parchment-style text area (top 280px of panel)
    panelBg.fillStyle(0x0d200c, 0.8);
    panelBg.fillRect(panelX + 4, BOARD_OFFSET_Y + 2, panelW - 8, 276);

    // Wood border logs (left, top, right, bottom)
    const WD = 0x281405;
    panelBg.fillStyle(WD);
    panelBg.fillRect(panelX, BOARD_OFFSET_Y - 2, 5, panelH);        // left
    panelBg.fillRect(panelX, BOARD_OFFSET_Y - 2, panelW, 5);        // top
    panelBg.fillRect(CANVAS_W - 6, BOARD_OFFSET_Y - 2, 6, panelH); // right
    panelBg.fillRect(panelX, BOARD_OFFSET_Y + panelH - 6, panelW, 6); // bottom
    // Gold line inset
    panelBg.lineStyle(1.5, GOLD_N, 0.65);
    panelBg.strokeRect(panelX, BOARD_OFFSET_Y - 2, panelW, panelH);
    // Panel header separator
    panelBg.lineStyle(1, GOLD_N, 0.35);
    panelBg.lineBetween(panelX + 4, BOARD_OFFSET_Y + 24, CANVAS_W - 8, BOARD_OFFSET_Y + 24);

    this.add.text(STATS_X + 142, STATS_Y - 4, "⚔  UNIDAD ACTIVA  ⚔", {
      fontSize: "10px",
      fontStyle: "bold",
      color: GOLD,
      letterSpacing: 1,
    }).setOrigin(0.5, 0).setDepth(11);

    this.statsText = this.add.text(STATS_X, STATS_Y + 22, "", {
      fontSize: "13px",
      color: "#aacca0",
      lineSpacing: 4,
      wordWrap: { width: 292 },
    }).setDepth(11);

    // ── Bottom battle log — forest ground ─────────────────────────────────
    const msgBg = this.add.graphics().setDepth(10);
    msgBg.fillStyle(0x09130a);
    msgBg.fillRect(0, MSG_Y - 6, CANVAS_W, TEAMS_Y - MSG_Y + 6);
    // Grass-line texture at top
    msgBg.fillStyle(0x1c3a12, 0.45);
    msgBg.fillRect(0, MSG_Y - 6, CANVAS_W, 5);
    // Root lines
    msgBg.lineStyle(1, 0x1a2e10, 0.45);
    for (let rx = 20; rx < CANVAS_W; rx += 90) {
      msgBg.lineBetween(rx, MSG_Y - 2, rx + 30, MSG_Y + 16);
      msgBg.lineBetween(rx + 30, MSG_Y + 16, rx + 40, MSG_Y + 8);
    }
    // Gold top divider
    msgBg.lineStyle(2, GOLD_N, 0.45);
    msgBg.lineBetween(0, MSG_Y - 6, CANVAS_W, MSG_Y - 6);
    // Log text backdrop
    msgBg.fillStyle(0x0c1a0b, 0.7);
    msgBg.fillRect(4, MSG_Y + 6, CANVAS_W - 8, TEAMS_Y - MSG_Y - 20);

    // "Registro de batalla" label
    this.add.text(14, MSG_Y - 3, "⚔  REGISTRO DE BATALLA", {
      fontSize: "9px",
      fontStyle: "bold",
      color: GOLD,
      letterSpacing: 1,
    }).setDepth(11);

    this.messageText = this.add.text(14, MSG_Y + 12, "", {
      fontSize: "13px",
      color: "#88aa80",
      lineSpacing: 4,
      wordWrap: { width: CANVAS_W - 200 },
    }).setDepth(11);

    // ── Pass Turn button ───────────────────────────────────────────────────
    this.passButton = this.add
      .text(CANVAS_W - 18, MSG_Y + 62, "⚔  PASAR TURNO  ⚔", {
        fontSize: "14px",
        fontStyle: "bold",
        color: "#1a1200",
        backgroundColor: GOLD,
        padding: { x: 14, y: 9 },
      })
      .setOrigin(1, 0.5)
      .setDepth(11)
      .setInteractive({ useHandCursor: true });

    this.passButton.on("pointerdown", () => this.onPassTurn());
    this.passButton.on("pointerover", () =>
      this.passButton.setStyle({ color: "#ffffff", backgroundColor: "#886600" })
    );
    this.passButton.on("pointerout", () =>
      this.passButton.setStyle({ color: "#1a1200", backgroundColor: GOLD })
    );

    // ── Restart button (hidden) ────────────────────────────────────────────
    this.restartButton = this.add
      .text(CANVAS_W / 2, CANVAS_H / 2 + 70, "✦  REINICIAR PARTIDA  ✦", {
        fontSize: "18px",
        fontStyle: "bold",
        color: "#44ee88",
        backgroundColor: "#00200a",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setDepth(25)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    this.restartButton.on("pointerdown", () => this.scene.restart());
    this.restartButton.on("pointerover", () =>
      this.restartButton.setStyle({ color: "#ffffff" })
    );
    this.restartButton.on("pointerout", () =>
      this.restartButton.setStyle({ color: "#44ee88" })
    );
  }

  private log(msg: string) {
    this.messageLines.push(msg);
    if (this.messageLines.length > 3) this.messageLines.shift();
    this.messageText.setText(this.messageLines.join("\n"));
  }

  // ── Player banners ─────────────────────────────────────────────────────────

  private createPlayerBanners() {
    // Player 1 — Alianza (left of header)
    this.p1BannerTxt = this.add.text(110, 26, "⚔  ALIANZA", {
      fontSize: "11px", fontStyle: "bold",
      color: "#4488ff",
      stroke: "#000000", strokeThickness: 3,
      backgroundColor: "#001040",
      padding: { x: 9, y: 5 },
    }).setOrigin(0.5).setDepth(12);

    // Player 2 — Horda (right of header)
    this.p2BannerTxt = this.add.text(CANVAS_W - 110, 26, "HORDA  ☠", {
      fontSize: "11px", fontStyle: "bold",
      color: "#ff4444",
      stroke: "#000000", strokeThickness: 3,
      backgroundColor: "#3a0000",
      padding: { x: 9, y: 5 },
    }).setOrigin(0.5).setDepth(12);
  }

  private updatePlayerBanners(playerId: number) {
    this.p1BannerTxt.setStyle({
      color:           playerId === 1 ? "#aaccff" : "#334466",
      backgroundColor: playerId === 1 ? "#003090" : "#000a1a",
    });
    this.p2BannerTxt.setStyle({
      color:           playerId === 2 ? "#ff9999" : "#553333",
      backgroundColor: playerId === 2 ? "#7a0000" : "#190000",
    });
  }

  // ── Team status panel ─────────────────────────────────────────────────────

  private createTeamPanel() {
    const Y = TEAMS_Y;
    const H = CANVAS_H - Y;

    // Background
    const bg = this.add.graphics().setDepth(10);
    bg.fillStyle(0x060d06);
    bg.fillRect(0, Y, CANVAS_W, H);
    bg.lineStyle(2, GOLD_N, 0.6);
    bg.lineBetween(0, Y, CANVAS_W, Y);
    bg.lineStyle(1, 0x1e3a14, 0.5);
    bg.lineBetween(CANVAS_W / 2, Y + 2, CANVAS_W / 2, CANVAS_H - 2);

    // Section labels
    this.add.text(CANVAS_W / 4, Y + 6, "⚔  ALIANZA", {
      fontSize: "10px", fontStyle: "bold",
      color: "#4488ff", stroke: "#000", strokeThickness: 2,
    }).setOrigin(0.5, 0).setDepth(11);

    this.add.text((CANVAS_W / 4) * 3, Y + 6, "HORDA  ☠", {
      fontSize: "10px", fontStyle: "bold",
      color: "#ff4444", stroke: "#000", strokeThickness: 2,
    }).setOrigin(0.5, 0).setDepth(11);

    // HP bars (redrawn on each update)
    this.teamBarsGfx = this.add.graphics().setDepth(11);

    // Text labels per unit
    const UW = (CANVAS_W / 2) / 3;   // 160px per unit slot
    const p1Units = this.battleState.units.filter((u) => u.playerId === 1);
    const p2Units = this.battleState.units.filter((u) => u.playerId === 2);

    const makeTexts = (units: Unit[], baseX: number) => {
      for (let i = 0; i < units.length; i++) {
        const u   = units[i];
        const cx  = baseX + i * UW + UW / 2;
        const nameT = this.add.text(cx, Y + 22, u.name, {
          fontSize: "10px", fontStyle: "bold",
          color: u.playerId === 1 ? "#7aabff" : "#ff8888",
          stroke: "#000", strokeThickness: 2,
        }).setOrigin(0.5, 0).setDepth(12);
        this.teamTexts.set(`${u.id}_name`, nameT);

        const statT = this.add.text(cx, Y + 64, "", {
          fontSize: "9px", color: "#99bb99", align: "center",
        }).setOrigin(0.5, 0).setDepth(12);
        this.teamTexts.set(`${u.id}_stat`, statT);
      }
    };

    makeTexts(p1Units, 0);
    makeTexts(p2Units, CANVAS_W / 2);

    this.updateTeamPanel();
  }

  private updateTeamPanel() {
    if (!this.teamBarsGfx) return;
    this.teamBarsGfx.clear();

    const UW  = (CANVAS_W / 2) / 3;
    const Y   = TEAMS_Y;
    const barH = 8;

    const drawUnitSlot = (u: Unit, idx: number, baseX: number) => {
      const cx  = baseX + idx * UW;
      const barX = cx + 10;
      const barY = Y + 52;
      const barW = UW - 20;

      const initC = this.initCounts.get(u.id) ?? u.count;
      const frac  = u.isDead ? 0 : u.count / initC;
      const hpMax = initC * u.hpPerUnit;
      const hpCur = u.isDead ? 0 : (u.count - 1) * u.hpPerUnit + u.currentHp;

      // Bar track
      this.teamBarsGfx.fillStyle(0x1a1a1a, 0.9);
      this.teamBarsGfx.fillRect(barX, barY, barW, barH);
      // Bar fill (green → yellow → red based on fraction)
      const col = u.isDead ? 0x333333
        : frac > 0.5 ? 0x44cc44
        : frac > 0.25 ? 0xddaa22
        : 0xdd2222;
      this.teamBarsGfx.fillStyle(col, u.isDead ? 0.3 : 0.9);
      this.teamBarsGfx.fillRect(barX, barY, Math.round(barW * frac), barH);
      // Bar border
      this.teamBarsGfx.lineStyle(1, 0x666644, 0.6);
      this.teamBarsGfx.strokeRect(barX, barY, barW, barH);

      // Update stat text
      const statT = this.teamTexts.get(`${u.id}_stat`);
      if (statT) {
        if (u.isDead) {
          statT.setText("✝ Derrotado").setStyle({ color: "#555544" });
        } else {
          statT.setText(`×${u.count}  ${hpCur}/${hpMax}hp\nATQ:${u.attack}  DEF:${u.defense}`);
        }
      }
      // Dim name if dead
      this.teamTexts.get(`${u.id}_name`)?.setAlpha(u.isDead ? 0.3 : 1);
    };

    const p1Units = this.battleState.units.filter((u) => u.playerId === 1);
    const p2Units = this.battleState.units.filter((u) => u.playerId === 2);
    p1Units.forEach((u, i) => drawUnitSlot(u, i, 0));
    p2Units.forEach((u, i) => drawUnitSlot(u, i, CANVAS_W / 2));
  }

  private updateHeader() {
    const active = this.turnSystem.getCurrentUnit();
    const round  = this.turnSystem.getRound();
    const pName  = active.playerId === 1 ? "Jugador 1 — Alianza" : "Jugador 2 — Horda";
    this.headerText.setText(`Ronda ${round}  ·  ${active.name} (${active.count})  ·  ${pName}`);
  }

  private updateStats(unit: Unit) {
    const hpLeft = (unit.count - 1) * unit.hpPerUnit + unit.currentHp;
    const hpMax  = unit.count * unit.hpPerUnit;
    const rangeStr = unit.range === 1 ? "Cuerpo a cuerpo" : `${unit.range} casillas`;
    this.statsText.setText(
      `${unit.name}\n` +
      `Jugador: ${unit.playerId}\n` +
      `─────────────────\n` +
      `Cantidad:  ${unit.count}\n` +
      `Vida:      ${hpLeft} / ${hpMax}\n` +
      `Ataque:    ${unit.attack}\n` +
      `Defensa:   ${unit.defense}\n` +
      `Daño:      ${unit.minDamage}–${unit.maxDamage}\n` +
      `Velocidad: ${unit.speed}\n` +
      `Iniciativa:${unit.initiative}\n` +
      `Rango:     ${rangeStr}`
    );
  }

  // ── Turn flow ──────────────────────────────────────────────────────────────

  private refreshTurn() {
    if (this.gameOver) return;
    const active = this.turnSystem.getCurrentUnit();
    this.clearHighlights();
    this.highlightUnit(active);
    this.highlightValidActions(active);
    this.updateHeader();
    this.updateStats(active);
    this.updateAllSprites();
    this.updatePlayerBanners(active.playerId);
    this.updateTeamPanel();
  }

  private highlightUnit(active: Unit) {
    this.unitSprites.forEach((s, id) => {
      const u = this.getUnit(id);
      s.setActive(id === active.id);
      s.setActed(u?.hasActed ?? false);
    });
  }

  private highlightValidActions(unit: Unit) {
    const { width, height } = this.battleState.board;
    const occupied = this.battleState.units.filter((u) => !u.isDead).map((u) => ({ x: u.x, y: u.y }));
    const moves = getValidMoves(unit, width, height, occupied);
    for (const m of moves) this.tiles[m.y][m.x].setState("move");
    const attackable = getAttackableEnemies(unit, this.battleState.units);
    for (const e of attackable) if (!e.isDead) this.tiles[e.y][e.x].setState("attack");
  }

  private clearHighlights() {
    for (const row of this.tiles)
      for (const tile of row) tile.setState("normal");
  }

  private updateAllSprites() {
    for (const [id, sprite] of this.unitSprites) {
      const unit = this.getUnit(id);
      if (unit) sprite.update(unit);
    }
  }

  // ── Floating damage number ─────────────────────────────────────────────────

  private spawnDamageNumber(unit: Unit, damage: number, killed: number) {
    const wx = BOARD_OFFSET_X + unit.x * TILE_SIZE + TILE_SIZE / 2;
    const wy = BOARD_OFFSET_Y + unit.y * TILE_SIZE;
    const label = killed > 0 ? `-${damage}  (${killed}✝)` : `-${damage}`;
    const txt = this.add.text(wx, wy, label, {
      fontSize: "20px",
      fontStyle: "bold",
      color: "#ff4444",
      stroke: "#000000",
      strokeThickness: 4,
    });
    txt.setOrigin(0.5, 1).setDepth(30);
    this.tweens.add({
      targets: txt,
      y: wy - 60,
      alpha: 0,
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 1100,
      ease: "Power2",
      onComplete: () => txt.destroy(),
    });
  }

  // ── Click handlers ─────────────────────────────────────────────────────────

  private onTileClick(gx: number, gy: number) {
    if (this.gameOver || this.isAnimating) return;
    const active = this.turnSystem.getCurrentUnit();
    if (active.hasActed) return;

    // Check for enemy at tile
    const target = this.battleState.units.find(
      (u) => !u.isDead && u.x === gx && u.y === gy && u.playerId !== active.playerId
    );
    if (target) { this.tryAttack(active, target); return; }

    // Try move
    const { width, height } = this.battleState.board;
    const occupied = this.battleState.units.filter((u) => !u.isDead).map((u) => ({ x: u.x, y: u.y }));
    const validMoves = getValidMoves(active, width, height, occupied);
    if (validMoves.some((m) => m.x === gx && m.y === gy)) {
      this.performMove(active, gx, gy);
    }
  }

  private onUnitClick(unitId: string) {
    if (this.gameOver || this.isAnimating) return;
    const active = this.turnSystem.getCurrentUnit();
    if (active.hasActed) return;
    const target = this.getUnit(unitId);
    if (!target || target.isDead) return;
    if (target.playerId !== active.playerId) this.tryAttack(active, target);
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  private performMove(unit: Unit, gx: number, gy: number) {
    this.isAnimating = true;
    this.audio?.playMove();
    this.log(`${unit.name} se mueve a (${gx}, ${gy}).`);
    const sprite = this.unitSprites.get(unit.id);
    const finish = () => {
      this.updateUnit({ ...unit, x: gx, y: gy, hasActed: true });
      this.isAnimating = false;
      this.advanceTurn();
    };
    if (sprite) sprite.playMoveAnimation(gx, gy, this, finish);
    else finish();
  }

  private tryAttack(attacker: Unit, defender: Unit) {
    const attackable = getAttackableEnemies(attacker, this.battleState.units);
    if (!attackable.some((u) => u.id === defender.id)) {
      this.log(`${defender.name} está fuera de rango.`);
      return;
    }

    this.isAnimating = true;
    const isRanged        = attacker.range > 1;
    if (isRanged) this.audio?.playRangedAttack();
    else          this.audio?.playMeleeAttack();
    const damage          = calculateDamage(attacker, defender);
    const updatedDefender = applyDamage(defender, damage);
    const killed          = defender.count - updatedDefender.count;

    const attackerSprite  = this.unitSprites.get(attacker.id);
    const defenderSprite  = this.unitSprites.get(defender.id);

    const finalize = () => {
      const killMsg = killed > 0 ? ` (${killed} bajas)` : "";
      this.log(`${attacker.name} inflige ${damage} daño a ${defender.name}.${killMsg}`);
      if (updatedDefender.isDead) this.log(`¡${defender.name} han caído!`);

      this.updateUnit(updatedDefender);
      this.updateUnit({ ...attacker, hasActed: true });

      const winner = checkWinner(this.battleState.units);

      if (updatedDefender.isDead && defenderSprite) {
        this.audio?.playDeath();
        defenderSprite.playDeathAnimation(this, () => {
          this.isAnimating = false;
          if (winner !== null) this.endGame(winner);
          else this.advanceTurn();
        });
      } else {
        defenderSprite?.playHitAnimation(this);
        this.time.delayedCall(200, () => {
          this.isAnimating = false;
          if (winner !== null) this.endGame(winner);
          else this.advanceTurn();
        });
      }
    };

    const onImpact = () => {
      this.spawnDamageNumber(defender, damage, killed);
      finalize();
    };

    if (isRanged) {
      const attPos = attackerSprite?.getWorldPos() ?? { x: 0, y: 0 };
      const defPos = defenderSprite?.getWorldPos() ?? { x: 0, y: 0 };
      if (attackerSprite) {
        attackerSprite.playRangedAnimation(this, () => {
          this.spawnProjectile(attPos.x, attPos.y, defPos.x, defPos.y, attacker.id, onImpact);
        });
      } else {
        this.spawnProjectile(attPos.x, attPos.y, defPos.x, defPos.y, attacker.id, onImpact);
      }
    } else {
      const defPos = defenderSprite?.getWorldPos() ?? { x: 0, y: 0 };
      if (attackerSprite) {
        attackerSprite.playAttackAnimation(defPos.x, defPos.y, this, onImpact, () => {});
      } else {
        onImpact();
      }
    }
  }

  private spawnProjectile(
    x1: number, y1: number,
    x2: number, y2: number,
    unitId: string,
    onComplete: () => void
  ) {
    const isArrow = unitId === "p1_archer";
    const proj = this.add.graphics().setDepth(15);

    if (isArrow) {
      proj.fillStyle(0xddcc88, 1);
      proj.fillRect(-10, -1, 20, 2);       // shaft
      proj.fillTriangle(-10, -1, -10, -4, -15, 0); // head (left = forward before rotation)
      proj.fillStyle(0xaaaa66, 0.8);
      proj.fillRect(8, -1, 4, 2);          // fletching
    } else {
      proj.fillStyle(0xaaaaaa, 1);
      proj.fillRect(-8, -1, 16, 2);
      proj.fillTriangle(-8, -1, -8, -3, -12, 0);
    }

    proj.setPosition(x1, y1);
    proj.setRotation(Math.atan2(y2 - y1, x2 - x1));

    this.tweens.add({
      targets: proj,
      x: x2, y: y2,
      duration: 280,
      ease: "Linear",
      onComplete: () => { proj.destroy(); onComplete(); },
    });
  }

  private onPassTurn() {
    if (this.gameOver || this.isAnimating) return;
    const active = this.turnSystem.getCurrentUnit();
    this.log(`${active.name} aguarda.`);
    this.updateUnit({ ...active, hasActed: true });
    this.advanceTurn();
  }

  private advanceTurn() {
    this.turnSystem.syncUnits(this.battleState.units);
    this.turnSystem.nextTurn();
    this.refreshTurn();
  }

  // ── Victory ────────────────────────────────────────────────────────────────

  private endGame(winner: number) {
    this.gameOver = true;
    this.clearHighlights();
    this.updateAllSprites();

    const pName = winner === 1 ? "Alianza (Azul)" : "Horda (Rojo)";

    // Dark overlay
    this.add.rectangle(CANVAS_W / 2, CANVAS_H / 2, CANVAS_W, CANVAS_H, 0x000000, 0.72)
      .setDepth(20);

    // Glow backdrop
    const gfx = this.add.graphics().setDepth(21);
    gfx.fillStyle(GOLD_N, 0.07);
    gfx.fillCircle(CANVAS_W / 2, CANVAS_H / 2, 240);
    gfx.lineStyle(2, GOLD_N, 0.5);
    gfx.strokeCircle(CANVAS_W / 2, CANVAS_H / 2, 230);

    this.add.text(CANVAS_W / 2, CANVAS_H / 2 - 70, "⚔  VICTORIA  ⚔", {
      fontSize: "52px",
      fontStyle: "bold",
      color: GOLD,
      stroke: "#000000",
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(22);

    this.add.text(CANVAS_W / 2, CANVAS_H / 2, pName, {
      fontSize: "26px",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(22);

    this.add.text(CANVAS_W / 2, CANVAS_H / 2 + 38, "ha conquistado el campo de batalla", {
      fontSize: "16px",
      color: "#aaaacc",
    }).setOrigin(0.5).setDepth(22);

    this.passButton.setVisible(false);
    this.restartButton.setVisible(true);
  }
}
