import type { App } from '../../packages/client/src/app/app';

/** Khi phát triển, game để sẵn `app` trên window cho các công cụ điều khiển. */
export const gameApp = () => (window as unknown as { app: App }).app;
