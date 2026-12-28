/** Mỗi lúc chỉ cho một yêu cầu chạy; hỏng thì ghi lý do vào chỗ báo lỗi. */
export function singleFlight<T>(problem: HTMLElement, action: (value: T) => Promise<void> | void) {
  let isBusy = false;
  return async (value: T) => {
    if (isBusy) return;
    isBusy = true;
    problem.textContent = '';
    try {
      await action(value);
    } catch (error) {
      problem.textContent = (error as Error).message;
    }
    isBusy = false;
  };
}
