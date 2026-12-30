/** Luồng phụ của xưởng vẽ: nhận đơn, vẽ một mạch, gửi điểm ảnh về. */
import { createTask } from './orders';
import type { Baked, BakeOrder } from './orders';

export interface WorkerRequest {
  id: number;
  order: BakeOrder;
}
export interface WorkerReply extends Omit<Baked, 'canvas'> {
  id: number;
  width: number;
  height: number;
  /** null khi không có gì để vẽ. */
  pixels: ArrayBuffer | null;
}

const worker = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(reply: WorkerReply, transfer: Transferable[]): void;
};

worker.onmessage = ({ data: { id, order } }) => {
  const task = createTask(order);
  task.step(Infinity);
  const { canvas, ...rest } = task.result();
  if (!canvas) {
    worker.postMessage({ id, width: 0, height: 0, pixels: null }, []);
    return;
  }
  const { width, height } = canvas;
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, width, height).data.buffer;
  worker.postMessage({ ...rest, id, width, height, pixels }, [pixels]);
};
