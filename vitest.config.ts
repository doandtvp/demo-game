import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // test mô phỏng nhiều giờ chơi nên thời gian chạy tùy máy; hạn này chỉ để chặn vòng lặp vô tận
    testTimeout: 60_000,
  },
});
