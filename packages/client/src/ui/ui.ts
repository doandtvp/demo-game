import type { Commands, GameEvent, NpcId } from '@ctl/shared';
import type { App } from '../app/app';
import { PANEL_OF_KEY } from '../input/controls';
import type { UiKey } from '../input/controls';
import { Cards } from './cards';
import { DialogBox } from './dialog-box';
import { h } from './dom';
import { Hud } from './hud/hud';
import { ModalLayer } from './modal-layer';
import { Banners } from './notices/banners';
import { showEventNotice } from './notices/event-notices';
import { Toasts } from './notices/toasts';
import type { PanelId } from './panels/panel';
import { renderPanelFrame } from './panels/panel-frame';
import { createPanels } from './panels/panels';
import { applyHudSkin } from './hud-skin';
import { applySkin } from './skin';
import { Social } from './social/social';
import { TitleScreen } from './title/title-screen';

const VEIL_MS = 700;

/** Giao diện phủ trên cảnh: ghép các phần lại và giữ luật mỗi lúc chỉ mở một thứ. */
export class Ui {
  readonly modal = new ModalLayer();
  readonly toasts = new Toasts();
  readonly banners = new Banners();
  readonly hud: Hud;
  readonly panels: ReturnType<typeof createPanels>;
  readonly social: Social;
  readonly cards: Cards;
  private title: TitleScreen;
  private dialog: DialogBox;
  private root = document.getElementById('ui')!;
  private frameRequest = 0;
  /** Các thẻ và hội thoại chờ tới lượt. */
  private modalQueue: (() => void)[] = [];
  activePanel: PanelId | null = null;

  constructor(public app: App) {
    applySkin();
    applyHudSkin();
    this.hud = new Hud(this);
    this.panels = createPanels(this);
    this.social = new Social(this);
    this.cards = new Cards(this);
    this.title = new TitleScreen(this);
    this.dialog = new DialogBox(this);
    this.root.append(
      this.hud.element,
      this.toasts.element,
      this.banners.element,
      this.modal.element,
      this.modal.leavingLayer,
    );
    this.modal.onToggle(isOpen => this.hud.setBehindModal(isOpen));
    if (app.cloud) {
      app.cloud.onTaken = () => this.toast('Máy khác vừa chơi nhân vật này. Rời game rồi vào lại để chọn bản', 'warn');
    }
    app.controls.onUiKey = key => this.onKey(key);
    app.controls.onEnter = () => {
      if (!app.link) return false;
      this.social.openChat();
      return true;
    };
  }

  /** Có thứ đang che màn hình: phím bấm thuộc về nó, chơi một mình thì thế giới dừng lại. */
  get isBlocking() {
    return this.title.isOpen || this.dialog.isOpen || !!this.activePanel || this.cards.isOpen;
  }

  // ---------- Phím ----------
  private onKey(key: UiKey) {
    if (this.title.isOpen) return;
    if (this.dialog.isOpen || this.cards.isOpen) {
      if (key !== 'interact' && key !== 'escape') return;
      if (this.dialog.isOpen) {
        this.dialog.advance();
      } else {
        this.cards.close();
      }
      return;
    }
    if (key === 'escape') return this.activePanel ? this.closePanel() : this.openPanel('settings');
    if (key === 'autoMove') return this.app.autoMove.toggle();
    if (key === 'farm') return this.activePanel ? undefined : this.app.farming.toggle();
    if (key !== 'interact') return this.togglePanel(PANEL_OF_KEY[key]);
  }

  // ---------- Vào game ----------
  showTitle() {
    this.title.open();
  }

  enterGame(start?: () => void) {
    this.modal.fadeOut();
    const veil = h('div.veil');
    this.root.append(veil);
    setTimeout(() => veil.remove(), VEIL_MS);
    this.hud.build();
    start?.();
    this.app.refreshGuide();
    cancelAnimationFrame(this.frameRequest);
    const updateEveryFrame = () => {
      this.app.faults.run(() => {
        if (this.app.game) {
          this.hud.update(this.app.game);
          this.social.update(this.app.game);
        }
      });
      this.frameRequest = requestAnimationFrame(updateEveryFrame);
    };
    updateEveryFrame();
  }

  // ---------- Báo tin ----------
  toast(text: string, kind = '', icon?: string) {
    this.toasts.show(text, kind, icon);
  }
  onEvent(event: GameEvent) {
    showEventNotice(this, event);
  }
  /** Gửi một lệnh, bị từ chối thì báo lý do. */
  runAndReport<Name extends 'dungeon' | 'tribulation'>(command: Name, args: Commands[Name][0]) {
    this.app.runCommand(command, args, refusal => {
      if (refusal) {
        this.toast(refusal, 'warn');
      }
    });
  }

  // ---------- Hàng chờ thẻ và hội thoại ----------
  queueModal(show: () => void) {
    this.modalQueue.push(show);
  }
  showNextModal() {
    if (!this.isBlocking) {
      this.modalQueue.shift()?.();
    }
  }
  openDialog(npc: NpcId) {
    if (this.dialog.isOpen || this.cards.isOpen) return;
    this.activePanel = null;
    this.app.autoMove.stop();
    this.dialog.open(npc);
  }

  // ---------- Bảng ----------
  openPanel(panel: PanelId) {
    if (this.dialog.isOpen || this.cards.isOpen) return;
    const isSwitching = !!this.activePanel;
    this.activePanel = panel;
    this.panels[panel].open();
    this.app.autoMove.stop();
    this.app.audio.play('open');
    this.showPanel();
    if (isSwitching) {
      this.modal.content?.classList.add('switching');
    }
  }

  /** Bấm lần nữa vào nút hoặc phím của bảng đang mở thì đóng lại. */
  togglePanel(panel: PanelId) {
    const { game, link } = this.app;
    if (this.activePanel === panel) return this.closePanel();
    if (!game || game.tribulation || game.deadTimer > 0) return;
    if (panel !== 'friends') return this.openPanel(panel);
    if (link) {
      void this.social.openPanel();
    }
  }

  /** Vẽ lại bảng đang mở, giữ nguyên chỗ đang cuộn. */
  renderPanel() {
    if (!this.activePanel) return;
    const scrollTop = this.scrollArea?.scrollTop ?? 0;
    this.showPanel();
    this.modal.content!.classList.add('no-animation');
    if (this.scrollArea) {
      this.scrollArea.scrollTop = scrollTop;
    }
  }
  private get scrollArea() {
    return this.modal.element.querySelector('.panel-body');
  }
  private showPanel() {
    const panel = this.activePanel!;
    this.modal.show(renderPanelFrame(this, panel, this.panels[panel].render()));
    this.app.refreshGuide();
  }

  closePanel() {
    this.activePanel = null;
    this.modal.fadeOut();
    this.app.save();
    this.app.refreshGuide();
    this.showNextModal();
  }
}
