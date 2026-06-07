import type { Unit } from "../models/Unit";

export const TILE_SIZE = 64;

export function gridToWorld(x: number, y: number): { x: number; y: number } {
  return {
    x: x * TILE_SIZE + TILE_SIZE / 2,
    y: y * TILE_SIZE + TILE_SIZE / 2
  };
}

export function worldToGrid(px: number, py: number): { x: number; y: number } {
  return {
    x: Math.floor(px / TILE_SIZE),
    y: Math.floor(py / TILE_SIZE)
  };
}

export function manhattanDistance(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
}

export function canMoveTo(
  unit: Unit,
  targetX: number,
  targetY: number,
  boardWidth: number,
  boardHeight: number,
  occupiedPositions: Array<{ x: number; y: number }>
): boolean {
  if (targetX < 0 || targetX >= boardWidth || targetY < 0 || targetY >= boardHeight) {
    return false;
  }

  const distance = manhattanDistance(unit.x, unit.y, targetX, targetY);
  if (distance === 0 || distance > unit.speed) {
    return false;
  }

  return !occupiedPositions.some((p) => p.x === targetX && p.y === targetY);
}

export function getValidMoves(
  unit: Unit,
  boardWidth: number,
  boardHeight: number,
  occupiedPositions: Array<{ x: number; y: number }>
): Array<{ x: number; y: number }> {
  const moves: Array<{ x: number; y: number }> = [];
  for (let dx = -unit.speed; dx <= unit.speed; dx++) {
    for (let dy = -unit.speed; dy <= unit.speed; dy++) {
      const tx = unit.x + dx;
      const ty = unit.y + dy;
      if (canMoveTo(unit, tx, ty, boardWidth, boardHeight, occupiedPositions)) {
        moves.push({ x: tx, y: ty });
      }
    }
  }
  return moves;
}
