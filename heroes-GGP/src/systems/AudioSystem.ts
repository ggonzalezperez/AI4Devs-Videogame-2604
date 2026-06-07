/** Procedural medieval audio — no external files needed. */
export class AudioSystem {
  private ctx: AudioContext;
  private musicGain: GainNode;
  private sfxGain: GainNode;
  private droneOscs: OscillatorNode[] = [];
  private melodyLoop?: ReturnType<typeof setTimeout>;

  constructor() {
    this.ctx = new AudioContext();

    const master = this.ctx.createGain();
    master.gain.value = 0.5;
    master.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.32;
    this.musicGain.connect(master);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.7;
    this.sfxGain.connect(master);
  }

  resume(): void {
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  startMusic(): void {
    // Perfect-fifth drone: D2 + A2 (medieval atmosphere)
    for (const freq of [73.42, 110.0]) {
      const osc = this.ctx.createOscillator();
      const g   = this.ctx.createGain();
      osc.type          = "sine";
      osc.frequency.value = freq;
      g.gain.value      = 0.055;
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start();
      this.droneOscs.push(osc);
    }
    this.loopMelody();
  }

  private loopMelody(): void {
    // D Dorian modal melody (medieval/fantasy feel)
    const [D4, E4, F4, G4, A4, B4, C5, D5] =
      [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];

    const notes: [number, number][] = [
      // Phrase 1 — ascending
      [D4, 0.30], [E4, 0.30], [F4, 0.30], [G4, 0.55],
      [A4, 0.30], [G4, 0.30], [F4, 0.30], [E4, 0.55],
      // Phrase 2 — higher register
      [A4, 0.30], [B4, 0.30], [C5, 0.30], [B4, 0.30],
      [A4, 0.55], [G4, 0.30], [F4, 0.30], [D4, 0.85],
      // Phrase 3 — ornamental
      [F4, 0.30], [G4, 0.30], [A4, 0.55],
      [G4, 0.30], [F4, 0.30], [E4, 0.30], [D4, 0.85],
      // Phrase 4 — descending resolution
      [D5, 0.30], [C5, 0.30], [B4, 0.30], [A4, 0.30],
      [G4, 0.30], [A4, 0.30], [D4, 0.30], [D4, 0.85],
    ];

    let t = this.ctx.currentTime + 0.05;
    for (const [freq, dur] of notes) {
      this.schedNote(freq, t, dur * 0.88);
      t += dur;
    }

    const total = notes.reduce((s, [, d]) => s + d, 0);
    this.melodyLoop = setTimeout(() => this.loopMelody(), (total - 0.35) * 1000);
  }

  private schedNote(freq: number, start: number, dur: number): void {
    const osc = this.ctx.createOscillator();
    const g   = this.ctx.createGain();
    osc.type          = "triangle";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.46, start + 0.025);
    g.gain.setValueAtTime(0.36, start + dur * 0.75);
    g.gain.linearRampToValueAtTime(0, start + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  // ── Sound effects ──────────────────────────────────────────────────────────

  playMeleeAttack(): void {
    const t = this.ctx.currentTime;
    // Metal clash: three detuned sawtooths decay quickly
    for (const [freq, vol] of [[310, 0.34], [480, 0.24], [660, 0.16]] as [number, number][]) {
      const osc = this.ctx.createOscillator();
      const g   = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.22, t + 0.18);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.25);
    }
    this.noise(t, 0.07, 0.5);
  }

  playRangedAttack(): void {
    const t   = this.ctx.currentTime;
    const dur = 0.32;
    // Whoosh: bandpass-filtered noise sweep
    const buf = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bpf = this.ctx.createBiquadFilter();
    bpf.type = "bandpass";
    bpf.frequency.setValueAtTime(2400, t);
    bpf.frequency.exponentialRampToValueAtTime(350, t + dur);
    bpf.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bpf); bpf.connect(g); g.connect(this.sfxGain);
    src.start(t);
    // Delayed impact thud (matches projectile travel time)
    setTimeout(() => {
      const t2  = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g2  = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(200, t2);
      osc.frequency.exponentialRampToValueAtTime(55, t2 + 0.14);
      g2.gain.setValueAtTime(0.5, t2);
      g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.16);
      osc.connect(g2); g2.connect(this.sfxGain);
      osc.start(t2); osc.stop(t2 + 0.2);
    }, 280);
  }

  playMove(): void {
    const t = this.ctx.currentTime;
    // Two rhythmic footstep thumps
    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const g   = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155, t + i * 0.13);
      osc.frequency.exponentialRampToValueAtTime(56, t + i * 0.13 + 0.09);
      g.gain.setValueAtTime(0.3, t + i * 0.13);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.13 + 0.11);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t + i * 0.13); osc.stop(t + i * 0.13 + 0.14);
    }
  }

  playDeath(): void {
    const t   = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g   = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(68, t + 0.52);
    g.gain.setValueAtTime(0.48, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.6);
    this.noise(t, 0.3, 0.28);
  }

  private noise(start: number, dur: number, vol: number): void {
    const buf = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * vol;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(g); g.connect(this.sfxGain);
    src.start(start);
  }

  destroy(): void {
    clearTimeout(this.melodyLoop);
    for (const o of this.droneOscs) try { o.stop(); } catch { /* already stopped */ }
    void this.ctx.close();
  }
}
