/** Estado compartilhado entre o motor de ondas e o spotlight, sem escrever variáveis CSS no :root. */
export const waveState = {
  energy: 0,
  spotOn: false,
  notify: null as (() => void) | null,
};
