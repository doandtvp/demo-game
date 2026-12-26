import { AutoPilot, nextPortal, noInput, portalLockReason, TILE } from '@ctl/shared';
import type { Game, Input, Prop } from '@ctl/shared';
import type { App } from './app';

/** Người chơi đẩy cần quá mức này thì coi như muốn tự đi. */
const TAKE_OVER_MOVE = 0.3;
/** Tới gần bãi quái chừng này là đủ, còn lại để người chơi tự đánh. */
const HUNT_ARRIVE_RADIUS = 60;
const ARRIVE_RADIUS = 12;
const HUNT_HANDOVER = { x: 110, y: 30 };
/** Những việc phải làm ở nhiều chỗ liên tiếp: xong chỗ này thì chạy tiếp sang chỗ sau. */
const REPEATED_PROPS: Prop['kind'][] = ['ring', 'bell', 'herb', 'cocoon'];

type Destination = { kind: 'guide' } | { kind: 'npc'; x: number; y: number };

/** Tự chạy: theo chỉ dẫn nhiệm vụ, hoặc tới người vừa được bấm vào. */
export class AutoMove {
  private destination: Destination | null = null;
  private autopilot = new AutoPilot();
  constructor(private app: App) {}

  get isActive() {
    return !!this.destination;
  }

  private start(destination: Destination) {
    this.destination = destination;
    this.replan();
  }
  stop() {
    this.destination = null;
  }
  /** Bản đồ vừa đổi: bỏ đường cũ, tính lại từ đầu. */
  replan() {
    this.autopilot = new AutoPilot();
  }

  toggle() {
    const { app } = this;
    const { game, ui } = app;
    if (!game || ui.isBlocking) return;
    if (this.isActive) return this.stop();
    app.refreshGuide();
    const { action, panel } = app.guide!;
    if (action === 'ui' && panel !== 'forge') return ui.openPanel(panel!);
    if (!app.waypoint) return ui.toast(this.explainNoWaypoint(game), 'warn');
    this.start({ kind: 'guide' });
  }

  private explainNoWaypoint(game: Game) {
    const { map } = this.app.guide!;
    const portal = map && map !== game.map.id ? nextPortal(game.character, map) : null;
    if (portal) return 'Chưa tìm được đường';
    const lockedReason = game.map.portals.map(other => portalLockReason(game, other)).find(Boolean);
    return lockedReason ?? 'Không có điểm đến';
  }

  /** Đi tới một người rồi bắt chuyện. Tọa độ tính bằng ô đất. */
  walkToNpc(x: number, y: number) {
    this.start({ kind: 'npc', x, y });
  }

  /** Người chơi vừa tự đi hay nhảy thì trả lại quyền điều khiển. */
  yieldTo(manual: Input) {
    if (this.app.controls.isMoving || Math.abs(manual.move) > TAKE_OVER_MOVE || manual.jump) {
      this.stop();
    }
  }

  /** Đầu vào cho nhịp này, null nếu đã tới nơi hoặc không đi được nữa. */
  readInput(game: Game): Input | null {
    return this.destination?.kind === 'npc' ? this.moveToNpc(game, this.destination) : this.followGuide(game);
  }

  private moveToNpc(game: Game, { x, y }: { x: number; y: number }) {
    const step = this.autopilot.step(game, x, y);
    if (step) return step;
    this.stop();
    const hasFailed = this.autopilot.failures > 0;
    if (hasFailed) {
      this.app.ui.toast('Không có đường tới đó', 'warn');
    }
    return { ...noInput(), interact: !hasFailed };
  }

  private followGuide(game: Game): Input | null {
    this.app.refreshGuide();
    const { waypoint } = this.app;
    const { action } = this.app.guide!;
    const isHunting = !waypoint?.portal && (action === 'kill' || action === 'grind');
    if (!waypoint || (isHunting && isNear(game, waypoint, HUNT_HANDOVER))) {
      this.stop();
      return null;
    }
    const step = this.autopilot.step(game, waypoint.x, waypoint.y, isHunting ? HUNT_ARRIVE_RADIUS : ARRIVE_RADIUS);
    if (step) return step;
    if (this.autopilot.failures > 0) {
      this.stop();
      this.app.ui.toast('Đoạn này phải tự tìm đường. Thử leo từ chỗ khác xem!', 'warn');
      return null;
    }
    const continuesAfter = waypoint.portal || (waypoint.prop && REPEATED_PROPS.includes(waypoint.prop.kind));
    if (!continuesAfter) {
      this.stop();
    }
    return { ...noInput(), interact: true };
  }
}

const isNear = ({ motion }: Game, target: { x: number; y: number }, range: { x: number; y: number }) =>
  Math.abs(motion.x - target.x * TILE) < range.x && Math.abs(motion.y - target.y * TILE) < range.y;
