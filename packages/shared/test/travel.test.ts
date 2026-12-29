import { describe, expect, it } from 'vitest';
import { Game, recoverTravel, travel } from '../src';
import { newCharacter } from './helpers/test-games';

describe('độn thổ', () => {
  it('mở bảng làm thế giới dừng thì linh khí vẫn hồi đúng số giây đã báo', () => {
    const game = new Game({ ...newCharacter(), visitedMaps: ['thanh_van', 'linh_dien'] }, 1);
    expect(travel(game, 'linh_dien')).toBeNull();
    const seconds = Number(/chờ (\d+) giây/.exec(travel(game, 'thanh_van')!)![1]);

    recoverTravel(game, seconds - 1);
    expect(travel(game, 'thanh_van')).toBe('Linh khí chưa hồi, chờ 1 giây');
    recoverTravel(game, 5);
    expect(travel(game, 'thanh_van')).toBeNull();
  });
});
