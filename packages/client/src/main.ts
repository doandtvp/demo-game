import '@fontsource/charm/latin-700.css';
import '@fontsource/charm/vietnamese-700.css';
import '@fontsource/grenze/latin-500.css';
import '@fontsource/grenze/latin-700.css';
import '@fontsource/grenze/latin-ext-500.css';
import '@fontsource/grenze/latin-ext-700.css';
import '@fontsource/grenze/vietnamese-500.css';
import '@fontsource/grenze/vietnamese-700.css';
import * as Phaser from 'phaser';
import { App } from './app/app';
import { WorldScene } from './scene/world-scene';
import './styles/index.css';
import { Ui } from './ui/ui';

/** Màn hình nét hơn mức này thì vẽ thêm cũng không thấy đẹp hơn, chỉ tốn máy. */
const MAX_PIXEL_RATIO = 2;
const pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
const canvasSize = () => ({
  width: Math.round(innerWidth * pixelRatio),
  height: Math.round(innerHeight * pixelRatio),
});

/** Chữ trong thế giới game được vẽ lên canvas nên phải chờ phông chữ sẵn sàng. */
const loadFonts = () =>
  Promise.all([
    document.fonts.load('700 16px Grenze', 'Mộc Lão'),
    document.fonts.load('500 16px Grenze', 'Mộc Lão'),
    document.fonts.load('700 16px Charm', 'Cửu Thiên'),
  ]).catch(() => {});

const app = new App();
app.scene = new WorldScene();
app.scene.app = app;
app.ui = new Ui(app);

await loadFonts();
const phaser = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  ...canvasSize(),
  backgroundColor: '#0f1a1c',
  pixelArt: true,
  roundPixels: false,
  banner: false,
  scale: { mode: Phaser.Scale.NONE, zoom: 1 / pixelRatio },
  audio: { noAudio: true },
  input: { keyboard: false, gamepad: false },
  scene: app.scene,
});
addEventListener('resize', () => {
  const { width, height } = canvasSize();
  phaser.scale.resize(width, height);
});
phaser.events.once('ready', () => app.ui.showTitle());

// để thử nghiệm và cho các công cụ trong tools/ điều khiển
if (import.meta.env.DEV) {
  Object.assign(window, { app });
}
