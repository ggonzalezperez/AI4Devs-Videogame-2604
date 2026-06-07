import type { Unit } from "./Unit";
import { initialUnits } from "../data/units";

export type BattleState = {
  round: number;
  currentTurnIndex: number;
  units: Unit[];
  board: {
    width: number;
    height: number;
    tileSize: number;
    obstacles: Array<{ x: number; y: number }>;
  };
  winnerPlayerId: number | null;
};

export function createInitialBattleState(): BattleState {
  return {
    round: 1,
    currentTurnIndex: 0,
    units: initialUnits.map((u) => ({ ...u })),
    board: {
      width: 10,
      height: 6,
      tileSize: 64,
      obstacles: []
    },
    winnerPlayerId: null
  };
}
