import { setTimeout as sleep } from 'node:timers/promises';
import type { CharacterStore } from '../characters/character-store';
import type { Session } from './session';

const MAX_RETRIES = 4;
const FIRST_RETRY_MS = 300;

/** Lưu nối tiếp nhau theo từng nhân vật để bản cũ không bao giờ đè bản mới. */
export class CharacterSaver {
  private pending = new Map<number, Promise<void>>();
  errorCount = 0;
  constructor(private characters: CharacterStore) {}

  save(session: Session): Promise<void> {
    const { characterId, character } = session;
    const json = JSON.stringify(character);
    if (json === session.savedJson) return this.finished(characterId);
    session.savedJson = json;
    const { level } = character;
    const saving = this.finished(characterId).then(() => this.writeWithRetry(session, json, level));
    this.pending.set(characterId, saving);
    saving.then(() => {
      if (this.pending.get(characterId) === saving) {
        this.pending.delete(characterId);
      }
    });
    return saving;
  }

  /** Chờ lần lưu đang dở của một nhân vật. */
  finished(characterId: number): Promise<void> {
    return this.pending.get(characterId) ?? Promise.resolve();
  }

  async allFinished() {
    await Promise.all(this.pending.values());
  }

  private async writeWithRetry(session: Session, json: string, level: number) {
    for (let retry = 0; ; retry++) {
      try {
        await this.characters.save(session.characterId, json, level);
        return;
      } catch (error) {
        this.errorCount++;
        console.error('[lưu]', session.characterId, (error as Error).message);
        if (retry >= MAX_RETRIES) {
          session.savedJson = ''; // lần lưu sau thử lại từ đầu
          return;
        }
        await sleep(FIRST_RETRY_MS * 2 ** retry);
      }
    }
  }
}
