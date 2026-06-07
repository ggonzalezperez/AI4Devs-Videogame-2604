import type { Unit } from "../models/Unit";

export class TurnSystem {
  private units: Unit[];
  private currentIndex = 0;
  private round = 1;

  constructor(units: Unit[]) {
    this.units = [...units];
    this.sortByInitiative();
  }

  private sortByInitiative() {
    this.units.sort((a, b) => b.initiative - a.initiative);
  }

  getRound(): number {
    return this.round;
  }

  getCurrentUnit(): Unit {
    return this.units[this.currentIndex];
  }

  nextTurn(): Unit {
    this.currentIndex++;

    if (this.currentIndex >= this.units.length) {
      this.currentIndex = 0;
      this.startNewRound();
    }

    // Skip dead units that weren't removed by syncUnits
    while (this.units[this.currentIndex]?.isDead) {
      this.currentIndex++;
      if (this.currentIndex >= this.units.length) {
        this.currentIndex = 0;
        this.startNewRound();
      }
    }

    return this.getCurrentUnit();
  }

  private startNewRound() {
    this.round++;
    this.units = this.units.filter((u) => !u.isDead);
    this.units.forEach((u) => { u.hasActed = false; });
    this.sortByInitiative();
    this.currentIndex = 0;
  }

  syncUnits(units: Unit[]) {
    const currentId = this.units[this.currentIndex]?.id;

    // Refresh state from canonical array
    this.units = this.units.map((tu) => units.find((u) => u.id === tu.id) ?? tu);

    // Drop dead units (kills mid-round shift indices; fix below)
    this.units = this.units.filter((u) => !u.isDead);

    if (this.units.length === 0) return;

    // Re-anchor currentIndex — a killed unit before current shifts everything down
    const newIndex = this.units.findIndex((u) => u.id === currentId);
    this.currentIndex = newIndex !== -1
      ? newIndex
      : Math.min(this.currentIndex, this.units.length - 1);
  }
}
