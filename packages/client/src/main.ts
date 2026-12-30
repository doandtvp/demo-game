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
import { soloSaves } from './app/solo-saves';
import { pixelRatioFor } from './scene/view-scale';
import { WorldScene } from './scene/world-scene';
import './styles/index.css';
import { Ui } from './ui/ui';

const screenSize = () => {
  const deviceRatio = window.devicePixelRatio || 1;
  const pixelRatio = pixelRatioFor(innerWidth, innerHeight, deviceRatio);
  return {
    width: Math.round(innerWidth * pixelRatio),
    height: Math.round(innerHeight * pixelRatio),
    pixelRatio,
    // vẽ nét hơn màn hình thì phải thu lại cho mịn, giữ hạt vuông lúc thu là hạt to hạt nhỏ
    rendering: pixelRatio > deviceRatio ? 'auto' : 'pixelated',
  };
};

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
const { width, height, pixelRatio, rendering } = screenSize();
const phaser = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width,
  height,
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
  const screen = screenSize();
  phaser.scale.setZoom(1 / screen.pixelRatio);
  phaser.scale.resize(screen.width, screen.height);
  phaser.canvas.style.imageRendering = screen.rendering;
});
phaser.events.once('ready', () => {
  phaser.canvas.style.imageRendering = rendering;
  app.ui.showTitle();
  // trong lúc người chơi còn chọn nhân vật thì vẽ sẵn nơi họ sắp vào
  app.scene.landscape.prefetch(soloSaves.list()[0]?.character.map ?? 'thanh_van');
});

// để thử nghiệm và cho các công cụ trong tools/ điều khiển
if (import.meta.env.DEV) {
  Object.assign(window, { app });
}
