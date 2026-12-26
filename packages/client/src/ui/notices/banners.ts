import { h } from '../dom';

const SHOW_MS = 2100;
/** Còn biểu ngữ khác đang chờ thì biểu ngữ này nhường chỗ sớm hơn. */
const SHOW_MS_WHEN_BUSY = 1300;
const GAP_MS = 260;

export type BannerKind = 'map' | 'success' | 'level' | 'realm' | 'failure' | 'leader' | 'farm';
interface Banner {
  title: string;
  subtitle: string;
  kind: BannerKind;
}

/** Biểu ngữ lớn giữa màn hình, hiện lần lượt từng cái. */
export class Banners {
  readonly element = h('div.banner');
  private queue: Banner[] = [];
  private current: Banner | null = null;

  show(title: string, subtitle: string, kind: BannerKind) {
    const banner = { title, subtitle, kind };
    if (kind === 'map') {
      // đi qua nhiều vùng liên tiếp thì chỉ báo vùng cuối
      this.queue = this.queue.filter(waiting => waiting.kind !== 'map');
      if (this.current?.kind === 'map') {
        this.render(banner);
        return;
      }
    }
    this.queue.push(banner);
    if (!this.current) {
      this.showNext();
    }
  }

  private render({ title, subtitle }: Banner) {
    this.element.replaceChildren(h('b', {}, title), h('span', {}, subtitle));
  }

  private showNext() {
    this.current = this.queue.shift() ?? null;
    if (!this.current) return;
    this.element.className = 'banner on ' + this.current.kind;
    this.render(this.current);
    setTimeout(() => this.hide(), this.queue.length ? SHOW_MS_WHEN_BUSY : SHOW_MS);
  }

  private hide() {
    this.element.className = 'banner';
    setTimeout(() => this.showNext(), GAP_MS);
  }
}
