export interface Loop {
  start(): void;
  stop(): void;
}

const MAX_DT = 0.05;

/** requestAnimationFrame loop. Pauses while the tab is hidden and clamps long frames. */
export function createLoop(tick: (dt: number, elapsed: number) => void): Loop {
  let running = false;
  let handle = 0;
  let last = 0;
  let elapsed = 0;

  const frame = (now: number): void => {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, MAX_DT);
    last = now;
    elapsed += dt;
    tick(dt, elapsed);
    handle = requestAnimationFrame(frame);
  };

  const begin = (): void => {
    cancelAnimationFrame(handle);
    last = performance.now();
    handle = requestAnimationFrame(frame);
  };

  const onVisibility = (): void => {
    if (!running) return;
    if (document.hidden) cancelAnimationFrame(handle);
    else begin();
  };

  return {
    start() {
      if (running) return;
      running = true;
      document.addEventListener("visibilitychange", onVisibility);
      begin();
    },
    stop() {
      running = false;
      cancelAnimationFrame(handle);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
