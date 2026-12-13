// Adjust the WebGL buffer only. HUD, touch coordinates and photos stay at native resolution.
export function frameBudget() {
  let samples = 0,
    elapsed = 0,
    scale = 100,
    stable = 0,
    size = '';
  return (dt, width, height) => {
    const key = width + ':' + height;
    if (size !== key) {
      size = key;
      scale = 100;
      samples = elapsed = stable = 0;
    }
    // Ignore sleep, modal throttling, shader compilation and opening the tab.
    if (dt <= 0 || dt >= 0.12) return scale / 100;
    elapsed += dt;
    if (++samples === 36) {
      const fps = samples / elapsed;
      const floor = fps < 29 ? 68 : 84;
      if (fps < (width >= 820 ? 48 : 32) && scale > floor) {
        scale = Math.max(floor, scale - 8);
        stable = 0;
      } else if (fps > 57 && scale < 100) {
        if (++stable >= 9) {
          scale += 8;
          stable = 0;
        }
      } else stable = 0;
      samples = elapsed = 0;
    }
    return scale / 100;
  };
}
