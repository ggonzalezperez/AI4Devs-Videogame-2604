// Visual config per unit: icon (Unicode), body color, accent color
export type UnitVisual = {
  icon: string;
  bodyColor: number;
  accentColor: number;
  glowColor: number;
};

export const UNIT_VISUALS: Record<string, UnitVisual> = {
  p1_swordsman: { icon: "⚔",  bodyColor: 0x1a3d6e, accentColor: 0x5599ee, glowColor: 0x5599ff },
  p1_archer:    { icon: "↑",  bodyColor: 0x0d4a4a, accentColor: 0x22aaaa, glowColor: 0x33cccc },
  p1_knight:    { icon: "♞",  bodyColor: 0x3a1a6e, accentColor: 0x9955ee, glowColor: 0xaa77ff },
  p2_orc:       { icon: "☠",  bodyColor: 0x6e1a1a, accentColor: 0xee4444, glowColor: 0xff5555 },
  p2_crossbowman: { icon: "✦", bodyColor: 0x5a2a00, accentColor: 0xdd7722, glowColor: 0xff9933 },
  p2_wolf:      { icon: "▶",  bodyColor: 0x2a0a3a, accentColor: 0xaa44cc, glowColor: 0xcc55ee },
};

export const ACTIVE_GLOW_COLOR = 0xffd700;
