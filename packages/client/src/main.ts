import '@fontsource/be-vietnam-pro/vietnamese-400.css'; import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css'; import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/charm/vietnamese-700.css'; import '@fontsource/charm/latin-700.css';
import './style.css';
import * as Phaser from 'phaser';
import { App } from './app';
import { WorldScene } from './scene';
import { Ui } from './ui/ui';

const app = new App(), scene = new WorldScene();
app.scene = scene; scene.app = app; app.ui = new Ui(app);
const dpr = Math.min(2, window.devicePixelRatio || 1), size = () => ({ w: Math.round(innerWidth * dpr), h: Math.round(innerHeight * dpr) });
// chữ trong thế giới game được vẽ lên canvas nên phải chờ phông chữ sẵn sàng
await Promise.all([document.fonts.load('600 16px "Be Vietnam Pro"', 'Mộc Lão'), document.fonts.load('700 16px Charm', 'Cửu Thiên')]).catch(() => {});
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: size().w, height: size().h, backgroundColor: '#0f1a1c', pixelArt: true, roundPixels: false, banner: false,
  scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr }, audio: { noAudio: true }, input: { keyboard: false, gamepad: false }, scene,
});
addEventListener('resize', () => game.scale.resize(size().w, size().h));
game.events.once('ready', () => app.ui.title());
if (import.meta.env.DEV) Object.assign(window, { app });
