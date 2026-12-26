import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import type { Character } from '@ctl/shared';
import { waitFor } from './helpers/socket-player';
import { useTestServer } from './helpers/test-server';

const server = useTestServer(fs.mkdtempSync(path.join(os.tmpdir(), 'ctl-')));

const progressOf = ({ quest, level }: Character) => ({ questIndex: quest.index, level });

test('tiến trình còn nguyên sau khi tắt và mở lại máy chủ', async () => {
  const player = await server.join('Yen Chi');
  player.isPlaying = true;
  await waitFor(() => player.game.character.quest.index >= 1, 25_000, 'xong nhiệm vụ đầu');
  player.isPlaying = false;
  const { character } = server.sessionOf(player)!;
  const progressBefore = progressOf(character);
  const expBefore = character.exp;

  const { hub } = server.running;
  await server.restart();
  expect(hub.saver.errorCount).toBe(0);
  const restored = (await server.running.characters.load(player.characterId))!;
  expect(progressOf(restored)).toEqual(progressBefore);
  expect(restored.exp).toBeGreaterThanOrEqual(expBefore);
}, 60_000);
