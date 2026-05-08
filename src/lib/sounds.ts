// Lightweight WebAudio chime utilities — no external mp3 needed.
function tone(freq: number, duration: number, type: OscillatorType = "sine", gain = 0.15, delay = 0) {
  try {
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
    if (!Ctx) return;
    const ctx: AudioContext = (tone as any)._ctx || ((tone as any)._ctx = new Ctx());
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(ctx.destination);
    const t0 = ctx.currentTime + delay;
    osc.start(t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.stop(t0 + duration + 0.05);
  } catch (e) {
    // ignore — audio may be blocked
  }
}

export function playSuccessSound() {
  // Cheerful upward arpeggio C5 -> E5 -> G5
  tone(523.25, 0.18, "triangle", 0.18, 0);
  tone(659.25, 0.18, "triangle", 0.18, 0.12);
  tone(783.99, 0.32, "triangle", 0.2, 0.24);
}

export function playNotifySound() {
  // Two-tone notification ping
  tone(880, 0.12, "sine", 0.15, 0);
  tone(1318.51, 0.18, "sine", 0.15, 0.1);
}