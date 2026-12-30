import { currentGuide, Game, nextWaypoint, noInput, recoverTravel, runCommand, TICK_SECONDS } from '@ctl/shared';
import type { CommandName, Commands, GameEvent, Guide, Input, Waypoint } from '@ctl/shared';
import { AudioEngine } from '../audio/audio-engine';
import { Controls } from '../input/controls';
import { Api } from '../network/api';
import { Link } from '../network/link';
import type { WorldScene } from '../scene/world-scene';
import type { Ui } from '../ui/ui';
import { AutoMove } from './auto-move';
import { CloudSaves, IS_SOLO_SITE } from './cloud-saves';
import { playEventSound } from './event-sounds';
import { Farming } from './farming';
import { FaultGuard } from './fault-guard';
import { soloSaves } from './solo-saves';
import type { SoloSave } from './solo-saves';
import { storage } from './storage';

const SAVE_INTERVAL_MS = 8000;
const GUIDE_INTERVAL_MS = 150;
/** Một khung hình bị đơ thì chỉ bù tối đa chừng này, kẻo máy chậm lại càng chậm. */
const MAX_FRAME_SECONDS = 0.12;
/** Độ trễ giả lập tối đa khi thử mạng bằng tham số ?lag= trên địa chỉ. */
const MAX_SIMULATED_LATENCY_MS = 1000;
/** Những sự kiện đổi tiến độ: tính lại chỉ dẫn và lưu ngay. */
const PROGRESS_EVENTS: GameEvent['type'][] = ['reward', 'level', 'secret', 'accept', 'map', 'dungeon'];
/** Bản dựng nằm cùng chỗ với máy chủ; khi phát triển thì máy chủ ở cổng riêng. */
const SERVER_URL =
  (import.meta.env.VITE_SERVER as string | undefined) ??
  (import.meta.env.DEV ? `${location.protocol}//${location.hostname}:2567` : location.origin);

interface Settings {
  music?: number;
  effects?: number;
  lowEffects?: boolean;
  /** Tên cũ của lowEffects, trong bản lưu trước 0.5. */
  fxLow?: boolean;
  calmShake?: boolean;
  calmFlash?: boolean;
}

/** Nối lõi game với hình, tiếng, giao diện và mạng. */
export class App {
  game: Game | null = null;
  readonly audio = new AudioEngine();
  readonly controls = new Controls();
  readonly api = new Api(SERVER_URL);
  /** Chỉ có ở trang chơi một mình: gửi thêm một bản nhân vật lên mạng. */
  readonly cloud = IS_SOLO_SITE ? new CloudSaves(SERVER_URL) : null;
  readonly autoMove = new AutoMove(this);
  readonly farming = new Farming(this);
  readonly faults = new FaultGuard();
  ui!: Ui;
  scene!: WorldScene;
  /** Có giá trị khi chơi mạng. */
  link: Link | null = null;
  private isConnected = false;

  guide: Guide | null = null;
  waypoint: Waypoint | null = null;
  private guideTimer = 0;
  private saveTimer = 0;

  /** Thời gian đã trôi mà chưa mô phỏng, tính bằng giây. */
  private accumulator = 0;
  /** Vị trí của khung hình giữa hai nhịp mô phỏng, 0–1, để vẽ nội suy. */
  alpha = 0;
  /** Khựng hình một thoáng khi trúng đòn nặng. Chỉ có khi chơi một mình. */
  freezeMs = 0;
  /** Ô lưu của nhân vật đang chơi một mình. */
  saveSlot = 1;
  /** Giảm bớt hiệu ứng cho máy yếu. */
  lowEffects = false;
  /** Người dễ chóng mặt, chói mắt: màn hình rung nhẹ, chớp mờ đi. */
  calmShake = false;
  calmFlash = false;

  constructor() {
    this.loadSettings();
    for (const type of ['pointerdown', 'keydown']) {
      addEventListener(type, () => this.audio.unlock());
    }
    const saveBeforeLeaving = () => {
      this.save();
      void this.cloud?.upload();
    };
    addEventListener('beforeunload', saveBeforeLeaving);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        saveBeforeLeaving();
      }
    });
    this.controls.isEnabled = () => !!this.game && !this.ui.isBlocking;
  }

  // ---------- Vào và rời game ----------
  start({ slot, character }: SoloSave) {
    this.game = new Game(character);
    this.game.onMobFault = this.faults.report;
    this.saveSlot = slot;
    this.autoMove.stop();
    this.farming.farm = null;
    this.resetClock();
    this.cloud?.follow({ slot, character: this.game.character });
    this.save();
    this.scene.invalidateMap();
    this.flushEvents();
  }

  /** Chơi mạng: nối vào khu bằng nhân vật đã chọn. Xong khi đã đứng trong game. */
  async join(characterId: number) {
    const { social } = this.ui;
    this.link = new Link(
      this.api,
      characterId,
      {
        onGame: game => this.onWorldChange(game),
        onState: (state, reason) => {
          this.isConnected = state === 'on';
          if (!this.isConnected) {
            this.controls.clear();
          }
          social.onLinkState(state, reason);
        },
        onChat: message => social.onChat(message),
        onParty: party => social.onPartyChange(party),
        onInvite: invite => social.onInvite(invite),
        onInfo: text => social.onInfo(text),
      },
      readSimulatedLatency(),
    );
    try {
      await this.link.start();
    } catch (error) {
      this.link = null;
      this.game = null;
      throw error;
    }
  }

  /** Máy chủ giao một thế giới mới: vừa vào, vừa sang khu khác hoặc vừa nối lại. */
  private onWorldChange(game: Game) {
    this.game = game;
    this.resetClock();
    this.farming.onWorldChange(game);
    this.autoMove.replan();
    this.scene.invalidateMap();
    this.refreshGuide();
  }

  /** Về màn mở đầu. */
  async quit() {
    this.save();
    await this.link?.leave();
    location.reload();
  }
  /** Trang có lưu trên mạng thì chỉ bỏ nhân vật khỏi máy này, nhập mã riêng là lấy lại được. */
  deleteCharacter() {
    this.game = null;
    this.cloud?.forget(this.saveSlot);
    soloSaves.remove(this.saveSlot);
    location.reload();
  }

  // ---------- Lưu ----------
  /** Chơi mạng thì máy chủ giữ nhân vật, trình duyệt không lưu gì. */
  save() {
    if (this.game && !this.link) {
      soloSaves.write({ slot: this.saveSlot, character: this.game.character });
      this.cloud?.onSaved();
    }
  }
  private loadSettings() {
    const saved = storage.readJson<Settings>('settings') ?? {};
    this.audio.setVolume(saved.music ?? 0.5, saved.effects ?? 0.7);
    this.lowEffects = saved.lowEffects ?? saved.fxLow ?? false;
    this.calmShake = saved.calmShake ?? false;
    this.calmFlash = saved.calmFlash ?? false;
  }
  saveSettings() {
    const { musicVolume: music, effectsVolume: effects } = this.audio;
    const { lowEffects, calmShake, calmFlash } = this;
    storage.writeJson('settings', { music, effects, lowEffects, calmShake, calmFlash } satisfies Settings);
  }
  setLowEffects(isLow: boolean) {
    this.lowEffects = isLow;
    this.scene.setLowEffects(isLow);
    this.saveSettings();
  }

  // ---------- Lệnh và sự kiện ----------
  /** Mọi thao tác trên bảng đi qua đây: chơi một mình thì làm ngay, chơi mạng thì nhờ máy chủ. */
  runCommand<K extends CommandName>(name: K, args: Commands[K][0], then: (result: Commands[K][1]) => void = () => {}) {
    if (!this.game) return;
    const succeed = (result: Commands[K][1]) => {
      this.flushEvents();
      then(result);
    };
    const fail = ({ message }: Error) => {
      this.audio.play('warn');
      this.ui.toast(message[0].toUpperCase() + message.slice(1), 'warn');
    };
    if (this.link) {
      this.link.runCommand(name, ...args).then(succeed, fail);
      return;
    }
    let result: Commands[K][1];
    try {
      result = runCommand(this.game, name, args) as Commands[K][1];
    } catch (error) {
      return fail(error as Error);
    }
    succeed(result);
  }

  /** Đưa ngay các sự kiện đang chờ ra hình, tiếng và giao diện. */
  private flushEvents() {
    const { game } = this;
    if (!game) return;
    const events = game.drainEvents();
    this.farming.farm?.recordGains(events);
    for (const event of events) {
      // hình hay tiếng của một sự kiện hỏng thì các sự kiện sau vẫn phải tới nơi, nhất là thẻ thưởng
      this.faults.run(() => this.showEvent(game, event));
    }
    if (events.some(event => PROGRESS_EVENTS.includes(event.type))) {
      this.refreshGuide();
      this.save();
    }
  }

  private showEvent(game: Game, event: GameEvent) {
    if (event.type === 'map') {
      this.audio.mood = game.dungeonView?.scenery ?? game.map.theme;
    }
    if (!this.farming.isInBackground) {
      this.scene.onEvent(event);
      playEventSound(this.audio, event, game);
    }
    this.ui.onEvent(event);
  }

  refreshGuide() {
    const { game } = this;
    if (!game) return;
    this.guide = currentGuide(game);
    this.waypoint = game.tribulation ? null : nextWaypoint(game, this.guide, this.waypoint);
  }

  // ---------- Vòng lặp ----------
  resetClock() {
    this.accumulator = 0;
  }

  update(ms: number) {
    if (!this.farming.isInBackground) {
      this.audio.scheduleMusic();
    }
    if (!this.game) return;
    if (this.link) {
      this.updateOnline(this.game, ms);
    } else {
      this.updateSolo(this.game, ms);
    }
  }

  /** Chơi một mình: mở bảng hoặc khựng hình thì thế giới dừng. */
  private updateSolo(game: Game, ms: number) {
    if (this.freezeMs > 0) {
      this.freezeMs -= ms;
      return;
    }
    if (this.ui.isBlocking) {
      this.controls.clear();
      recoverTravel(game, ms / 1000);
      this.flushEvents();
      return;
    }
    this.simulate(ms, () => {
      game.tick(this.readInput(game));
      this.flushEvents();
      return !this.ui.isBlocking && this.freezeMs <= 0;
    });
    this.saveTimer += ms;
    if (this.saveTimer > SAVE_INTERVAL_MS) {
      this.saveTimer = 0;
      this.save();
    }
  }

  /** Thế giới chung không dừng khi mở bảng: lúc đó nhân vật chỉ đứng yên. */
  private updateOnline(game: Game, ms: number) {
    this.freezeMs = 0;
    if (!this.isConnected) {
      this.resetClock();
      this.flushEvents();
      return;
    }
    this.simulate(ms, () => {
      const isBusy = this.ui.isBlocking || this.ui.social.isTyping;
      if (isBusy) {
        this.controls.clear();
      }
      game.tick(isBusy ? noInput() : this.readInput(game));
      this.flushEvents();
      return this.game === game;
    });
  }

  /** Chạy đủ số nhịp cho quãng thời gian vừa trôi. `tick` trả về false thì dừng sớm. */
  private simulate(ms: number, tick: () => boolean) {
    this.accumulator = Math.min(MAX_FRAME_SECONDS, this.accumulator + ms / 1000);
    while (this.accumulator >= TICK_SECONDS) {
      this.accumulator -= TICK_SECONDS;
      if (!tick()) break;
    }
    this.alpha = this.accumulator / TICK_SECONDS;
    this.guideTimer -= ms;
    if (this.guideTimer <= 0) {
      this.guideTimer = GUIDE_INTERVAL_MS;
      this.refreshGuide();
    }
  }

  private readInput(game: Game): Input {
    // phải hỏi trước: đọc xong thì các phím vừa bấm hết hiệu lực
    const { isManual } = this.controls;
    const manual = this.controls.readInput(game.motion.flying);
    const { farm } = this.farming;
    if (farm) return this.farming.readInput(game, farm, manual, isManual);
    this.autoMove.yieldTo(manual);
    return (this.autoMove.isActive && this.autoMove.readInput(game)) || manual;
  }
}

const readSimulatedLatency = () => {
  const requested = Number(new URLSearchParams(location.search).get('lag')) || 0;
  return Math.max(0, Math.min(MAX_SIMULATED_LATENCY_MS, requested));
};
