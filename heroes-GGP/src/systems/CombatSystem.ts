import type { Unit } from "../models/Unit";
import { manhattanDistance } from "./MovementSystem";

export function isInRange(attacker: Unit, defender: Unit): boolean {
  const dist = manhattanDistance(attacker.x, attacker.y, defender.x, defender.y);
  if (attacker.range === 1) {
    return dist === 1;
  }
  return dist <= attacker.range;
}

export function getAttackableEnemies(
  attacker: Unit,
  allUnits: Unit[]
): Unit[] {
  return allUnits.filter(
    (u) => !u.isDead && u.playerId !== attacker.playerId && isInRange(attacker, u)
  );
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function calculateDamage(attacker: Unit, defender: Unit): number {
  const perCreatureDamage = randInt(attacker.minDamage, attacker.maxDamage);
  const baseDamage = attacker.count * perCreatureDamage;
  const modifier = 1 + (attacker.attack - defender.defense) * 0.05;
  return Math.max(1, Math.floor(baseDamage * modifier));
}

export function applyDamage(defender: Unit, damage: number): Unit {
  let totalHp = (defender.count - 1) * defender.hpPerUnit + defender.currentHp;
  totalHp -= damage;

  if (totalHp <= 0) {
    return { ...defender, count: 0, currentHp: 0, isDead: true };
  }

  const newCount = Math.ceil(totalHp / defender.hpPerUnit);
  let newCurrentHp = totalHp % defender.hpPerUnit;
  if (newCurrentHp === 0) newCurrentHp = defender.hpPerUnit;

  return { ...defender, count: newCount, currentHp: newCurrentHp };
}

export function checkWinner(units: Unit[]): number | null {
  const p1Alive = units.some((u) => u.playerId === 1 && !u.isDead);
  const p2Alive = units.some((u) => u.playerId === 2 && !u.isDead);

  if (!p1Alive) return 2;
  if (!p2Alive) return 1;
  return null;
}
