// Web Audio sound engine - all sounds synthesized, no files needed
let ctx: AudioContext | null = null;
let musicTimer: number | null = null;
let musicOn = true;

function ac(): AudioContext {
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMusicOn(on: boolean) {
  musicOn = on;
  if (on) startMusic(); else stopMusic();
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, delay = 0, slideTo?: number) {
  const a = ac();
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  coin: () => { tone(880, 0.08, 'square', 0.15); tone(1320, 0.2, 'square', 0.15, 0.08); },
  jump: () => tone(300, 0.25, 'sine', 0.25, 0, 700),
  crash: () => { tone(150, 0.3, 'sawtooth', 0.3, 0, 60); tone(90, 0.4, 'square', 0.2, 0.05, 40); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.12)); },
  lose: () => { [400, 340, 280, 200].forEach((f, i) => tone(f, 0.25, 'sawtooth', 0.15, i * 0.14)); },
  tap: () => tone(600, 0.06, 'sine', 0.12),
  gift: () => { [784, 988, 1175].forEach((f, i) => tone(f, 0.2, 'sine', 0.18, i * 0.1)); },
};

// Cheerful looping synth melody
const MELODY = [523, 0, 659, 0, 784, 659, 0, 523, 0, 587, 659, 0, 523, 0, 392, 0];
const BASS = [131, 0, 0, 0, 196, 0, 0, 0, 165, 0, 0, 0, 196, 0, 0, 0];

export function startMusic() {
  if (musicTimer !== null || !musicOn) return;
  const a = ac();
  let step = 0;
  const play = () => {
    if (!musicOn) return;
    const m = MELODY[step % MELODY.length];
    const b = BASS[step % BASS.length];
    if (m) tone(m, 0.22, 'triangle', 0.06);
    if (b) tone(b, 0.4, 'sine', 0.09);
    step++;
  };
  play();
  musicTimer = window.setInterval(play, 250);
}

export function stopMusic() {
  if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; }
}

export function isMusicOn() { return musicOn; }
