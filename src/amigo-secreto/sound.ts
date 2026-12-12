/**
 * Barulhinhos gerados na hora (sem arquivo de áudio): papel estalando a cada toque e um
 * "plim" quando o nome aparece. Só tocam depois de um toque, como os navegadores exigem.
 */

let audio: AudioContext | null = null;

function context(): AudioContext | null {
  try {
    if (!audio) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audio = new Ctor();
    }
    if (audio.state === "suspended") void audio.resume();
    return audio;
  } catch {
    return null;
  }
}

/** Papel amassado estalando: muitos cliques curtos de ruído, mais densos no começo. */
export function crinkle(strength = 1) {
  const ac = context();
  if (!ac) return;
  const duration = 0.2 + 0.12 * strength;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * duration), ac.sampleRate);
  const data = buffer.getChannelData(0);
  const clicks = Math.round(36 + 54 * strength);
  for (let k = 0; k < clicks; k++) {
    const start = Math.floor(Math.pow(Math.random(), 1.6) * (data.length - 400));
    const len = 24 + Math.floor(Math.random() * 260);
    const amp = (0.25 + Math.random() * 0.75) * (1 - start / data.length);
    for (let i = 0; i < len; i++) data[start + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / (len / 4));
  }
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const highpass = ac.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = 1400;
  const gain = ac.createGain();
  gain.gain.value = 0.2;
  source.connect(highpass).connect(gain).connect(ac.destination);
  source.start();
}

/** Plim-plim de sininho: três notas subindo (mi, si, mi). */
export function chime() {
  const ac = context();
  if (!ac) return;
  const t0 = ac.currentTime + 0.02;
  [1318.5, 1975.5, 2637].forEach((freq, i) => {
    const start = t0 + i * 0.09;
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.11 / (1 + i * 0.4), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + 1.2);
  });
}

export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* sem vibração neste aparelho */
  }
}
