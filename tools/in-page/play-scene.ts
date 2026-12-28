import { run as enterRoom } from './enter-room';
import { gameApp } from './game-window';
import { hashGameCanvas, hashText } from './pixel-hash';
import { allSceneEvents } from './scene-events';
import type { Scene, SceneScript } from '../lib/scenes';
import type { VirtualTime } from '../lib/virtual-time';

const FRAME_COUNT = 510;
const FRAME_MS = 1000 / 60;
const FRAMES_PER_PRINT = 15;
/** Lúc mọi hình đã nướng xong, bắt đầu diễn. */
const SCENE_START_MS = 20_000;

const { virtualTime } = window as unknown as { virtualTime: VirtualTime };
const sendKey = (type: 'keydown' | 'keyup', code: string) =>
  dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
const tapKey = (code: string) => {
  sendKey('keydown', code);
  sendKey('keyup', code);
};
const clickButton = (text: string) => {
  const button = [...document.querySelectorAll('button')].find(({ textContent }) => textContent?.includes(text));
  if (!button) throw new Error(`Không thấy nút "${text}"`);
  button.click();
};

async function enterGame() {
  while (!document.querySelector('.title-screen')) {
    virtualTime.frame(16);
    await virtualTime.waitReal(5);
  }
  while (virtualTime.now() < SCENE_START_MS - 1000) {
    virtualTime.frame(16);
  }
  const { scene, audio } = gameApp();
  audio.unlock = () => {}; // không phát tiếng khi kiểm tra hình
  virtualTime.takeOver(SCENE_START_MS, 7);
  virtualTime.frame(16);
  scene.clock = 0;
  clickButton('Chơi một mình');
  document.querySelector<HTMLElement>('.roster-hero .pick-btn')!.click();
}

/** Sáu con gần nhất sắp chết, vài con dính trạng thái, để cảnh có đủ hình cháy, trói, chậm và chết. */
function weakenNearestMobs() {
  const { mobs, motion } = gameApp().game!;
  const nearest = mobs
    .filter(({ state }) => state !== 'dead')
    .sort((a, b) => Math.abs(a.body.x - motion.x) - Math.abs(b.body.x - motion.x))
    .slice(0, 6);
  for (const [i, mob] of nearest.entries()) {
    mob.hp = 1 + i * 20;
  }
  nearest[1].burn.timer = 3;
  nearest[2].rootTimer = 3;
  nearest[3].slowTimer = 3;
}
function startScript({ script, dungeon = { id: 'bi_canh' } }: Pick<Scene, 'script' | 'dungeon'>) {
  const app = gameApp();
  if (script === 'dungeon') {
    if (dungeon.room === undefined) {
      app.runCommand('dungeon', [dungeon.id]);
    } else {
      enterRoom(dungeon.id, dungeon.room);
    }
    if (!app.game!.dungeonView) throw new Error(`Không vào được ${dungeon.id}`);
  }
  if (script === 'tribulation') {
    app.game!.character.exp = 1e9;
    app.runCommand('tribulation', []);
    if (!app.game!.tribulation) throw new Error('Không độ kiếp được: nhân vật phải đứng cạnh đài');
  }
  if (script === 'farm') {
    weakenNearestMobs();
  }
}

/** Chạy, nhảy hai lần, lướt, đánh, lần lượt tung sáu chiêu; lặp lại sau mỗi 140 khung. */
function pressKeysAt(frame: number) {
  const step = frame % 140;
  if (step === 5) sendKey('keydown', 'KeyD');
  if (step === 30) sendKey('keydown', 'Space');
  if (step === 34) sendKey('keyup', 'Space');
  if (step === 45) tapKey('Space');
  if (step === 60) tapKey('KeyL');
  if (step === 80) {
    sendKey('keyup', 'KeyD');
    sendKey('keydown', 'KeyJ');
  }
  if (step === 120) sendKey('keyup', 'KeyJ');
  if (frame % 25 === 12) {
    const skill = 1 + (Math.floor(frame / 25) % 6);
    tapKey('Digit' + skill);
  }
}
function act(script: SceneScript, frame: number, events: ReturnType<typeof allSceneEvents>) {
  const app = gameApp();
  if (script === 'farm') {
    if (frame === 20) tapKey('KeyT');
    return;
  }
  if (script === 'stand') {
    if (frame === 100) app.scene.speech.show(0, 'Chào đạo hữu');
    return;
  }
  pressKeysAt(frame);
  if (script === 'fly' && frame === 50) tapKey('KeyF');
  if (script === 'keys' && frame === 200) app.game!.character.hp = 5;
  if (script === 'events' && frame % 7 === 3) {
    const createEvent = events[(frame - 3) / 7];
    if (createEvent) app.scene.onEvent(createEvent());
  }
}

/** Diễn một cảnh. Trả về dấu của hình và chữ trên giao diện sau mỗi 15 khung, kèm ảnh cuối. */
export async function run(scene: Pick<Scene, 'script' | 'dungeon'>) {
  const { script } = scene;
  await enterGame();
  startScript(scene);
  const canvas = document.querySelector<HTMLCanvasElement>('#game canvas')!;
  const events = allSceneEvents();
  const frames: string[] = [];
  for (let frame = 0; frame < FRAME_COUNT; frame++) {
    act(script, frame, events);
    virtualTime.frame(FRAME_MS);
    if (frame % FRAMES_PER_PRINT === FRAMES_PER_PRINT - 1) {
      frames.push(`${hashGameCanvas(canvas)} ${hashText(document.querySelector('#ui')!.textContent)}`);
    }
    if (frame % 60 === 0) {
      await virtualTime.waitReal(0);
    }
  }
  return { frames, image: canvas.toDataURL() };
}
