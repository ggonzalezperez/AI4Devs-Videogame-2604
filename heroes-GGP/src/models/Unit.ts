export type Unit = {
  id: string;
  name: string;
  playerId: number;

  count: number;
  hpPerUnit: number;
  currentHp: number;

  attack: number;
  defense: number;
  minDamage: number;
  maxDamage: number;

  speed: number;
  initiative: number;
  range: number;

  x: number;
  y: number;

  hasActed: boolean;
  isDead: boolean;
};
