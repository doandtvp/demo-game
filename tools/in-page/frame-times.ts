import { gameApp } from './game-window';

const FRAME_COUNT = 480;

/** Đo khoảng cách giữa các khung hình liên tiếp. */
export function run() {
  return new Promise(resolve => {
    const gaps: number[] = [];
    let previous = performance.now();
    const onFrame = (now: number) => {
      gaps.push(now - previous);
      previous = now;
      if (gaps.length < FRAME_COUNT) {
        requestAnimationFrame(onFrame);
        return;
      }
      gaps.sort((a, b) => a - b);
      const at = (ratio: number) => Number(gaps[Math.floor((gaps.length - 1) * ratio)].toFixed(1));
      resolve({
        median: at(0.5),
        p95: at(0.95),
        p99: at(0.99),
        worst: at(1),
        objectCount: gameApp().scene.children.length,
      });
    };
    requestAnimationFrame(onFrame);
  });
}
