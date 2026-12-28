import { AutoFarm, parseFarmOptions, TICK_SECONDS } from '@ctl/shared';
import type { FarmOptions, Game, Input } from '@ctl/shared';
import { describeFarmResult } from '../ui/farm-report';
import type { App } from './app';
import { BackgroundRunner } from './background-runner';
import { storage } from './storage';

/** Người chơi tự bấm phím thì máy nhường quyền thêm chừng này giây. */
const MANUAL_CONTROL_SECONDS = 1.2;
const TAKE_OVER_MOVE = 0.3;
/** Treo ngắn hơn mức này thì không cần báo thành quả. */
const MIN_SECONDS_TO_REPORT = 20;

/** Treo máy: bật tắt, tùy chọn và chia quyền điều khiển giữa máy với người chơi. */
export class Farming {
  farm: AutoFarm | null = null;
  readonly options: FarmOptions = parseFarmOptions(storage.readJson('farmOptions'));
  /** Còn bao lâu nữa thì trả lại quyền cho máy. */
  private manualTimer = 0;
  private background: BackgroundRunner;

  constructor(private app: App) {
    this.background = new BackgroundRunner(app);
  }

  get isPlayerInControl() {
    return this.manualTimer > 0;
  }
  get isInBackground() {
    return this.background.isRunning;
  }

  toggle() {
    if (this.farm) {
      this.stop();
    } else {
      this.start();
    }
  }

  private start() {
    const { app } = this;
    const { game, ui, audio } = app;
    if (!game) return;
    const refusal = game.deadTimer > 0 ? 'Đang trọng thương' : AutoFarm.refusalReason(game);
    if (refusal) {
      audio.play('warn');
      return ui.toast(refusal, 'warn');
    }
    app.autoMove.stop();
    this.farm = new AutoFarm(game, this.options);
    this.manualTimer = 0;
    audio.play('accept');
    ui.toast('Bắt đầu treo máy', 'quest');
    this.background.refresh();
  }

  stop() {
    const { farm } = this;
    if (!farm) return;
    this.farm = null;
    this.manualTimer = 0;
    this.report(farm);
    this.background.refresh();
  }

  private report(farm: AutoFarm) {
    const { ui } = this.app;
    if (farm.stopReason) {
      ui.toast(farm.stopReason, 'warn');
    }
    if (farm.time > MIN_SECONDS_TO_REPORT) {
      ui.banners.show('Dừng treo máy', describeFarmResult(farm), 'farm');
    } else if (!farm.stopReason) {
      ui.toast('Đã dừng treo máy');
    }
  }

  changeOptions(changes: Partial<FarmOptions>) {
    // sửa ngay trên đối tượng cũ vì lượt treo đang chạy cũng đọc từ đó
    Object.assign(this.options, changes);
    storage.writeJson('farmOptions', this.options);
    if ('stayNearby' in changes && this.app.game) {
      this.farm?.setHome(this.app.game);
    }
  }

  /** Sang bản đồ khác thì săn quanh chỗ mới. */
  onWorldChange(game: Game) {
    if (this.farm && this.farm.home.map !== game.map.id) {
      this.farm.setHome(game);
    }
  }

  /** Người chơi được ưu tiên, rồi tới tự chạy theo nhiệm vụ, sau cùng mới là máy săn quái. */
  readInput(game: Game, farm: AutoFarm, manual: Input, isManual: boolean): Input {
    const { autoMove } = this.app;
    if (isManual || Math.abs(manual.move) > TAKE_OVER_MOVE) {
      this.manualTimer = MANUAL_CONTROL_SECONDS;
      autoMove.stop();
      return manual;
    }
    if (this.manualTimer > 0) {
      this.manualTimer -= TICK_SECONDS;
      if (this.manualTimer <= 0) {
        farm.setHome(game);
      }
      return manual;
    }
    if (autoMove.isActive) {
      const step = autoMove.readInput(game);
      if (step) return step;
      if (!autoMove.isActive) {
        farm.setHome(game);
      }
      return manual;
    }
    const step = farm.step(game, TICK_SECONDS);
    this.doChores(game, farm);
    return {
      ...step,
      interact: manual.interact,
      drinkHp: step.drinkHp || manual.drinkHp,
      drinkMp: step.drinkMp || manual.drinkMp,
    };
  }

  /** Mặc đồ tốt hơn, phân giải đồ thừa, hoặc dừng hẳn khi máy thấy không treo tiếp được. */
  private doChores(game: Game, farm: AutoFarm) {
    const chore = farm.nextChore(game);
    if (farm.stopReason) return this.stop();
    if (!chore) return;
    this.app.runCommand(chore, [], result => {
      if (typeof result === 'object') {
        this.app.ui.toast(`Phân giải ${result.count} món đồ thừa, +${result.stones} tinh thạch`);
      } else if (result) {
        this.app.ui.toast('Đã mặc đồ tốt hơn');
      }
    });
  }
}
