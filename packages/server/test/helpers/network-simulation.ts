import { createCharacter, NetGame, PRIVATE_MAPS, Rng } from '@ctl/shared';
import type { Character, ClassId, MapId, Snapshot } from '@ctl/shared';
import type { Seat } from '../../src/zone/seat';
import { Zone } from '../../src/zone/zone';
import { NetBot } from './net-bot';

interface SimulatedPlayer {
  bot: NetBot;
  seat: Seat;
  zone: Zone;
  key: string;
  tick: number;
}
interface Packet {
  arrivesAt: number;
  open: () => void;
}
const TICKS_PER_MS = 0.06;

/** Nhiều khu và máy khách trong cùng tiến trình, có độ trễ và dao động, không qua socket. */
export class NetworkSimulation {
  readonly zones = new Map<MapId, Zone>();
  readonly players: SimulatedPlayer[] = [];
  private time = 0;
  private packets: Packet[] = [];
  private lastArrivals = new Map<string, number>();
  private rng = new Rng(7);
  constructor(
    private delayMs = 0,
    private jitterMs = 0,
  ) {}

  addPlayer(character: Character, partyId = ''): NetBot {
    const key = 'k' + this.players.length;
    const zone = this.zoneOf(PRIVATE_MAPS[character.map]?.map ?? character.map);
    const seat = zone.addSeat(key, this.players.length + 1, character);
    seat.game.partyId = partyId;
    const bot = new NetBot(this.createClient(key, seat));
    const player: SimulatedPlayer = { bot, seat, zone, key, tick: this.players.length * 7 };
    this.players.push(player);
    bot.serverSide = () => ({
      game: player.seat.game,
      markChanged: () => {
        player.seat.snapshots.dirty = true;
      },
    });
    bot.sendCommand = (name, ...args) =>
      this.send('lên ' + key, () => {
        player.zone.runCommand(player.seat, name, args);
      });
    return bot;
  }

  tick() {
    this.time++;
    this.openArrivedPackets();
    for (const player of this.players) {
      player.bot.stepNetwork(player.tick++);
    }
    for (const zone of [...this.zones.values()]) {
      zone.step();
    }
  }
  run(seconds: number, isReached?: () => boolean): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      this.tick();
      if (isReached?.()) return true;
    }
    return false;
  }

  // ---------- Đường truyền ----------
  /** Giao gói sau độ trễ một chiều, giữ đúng thứ tự trên từng đường như TCP. */
  private send(channel: string, open: () => void) {
    const delay = (this.delayMs + this.rng.next() * this.jitterMs) * TICKS_PER_MS;
    const arrivesAt = Math.max(this.lastArrivals.get(channel) ?? 0, this.time + delay);
    this.lastArrivals.set(channel, arrivesAt);
    this.packets.push({ arrivesAt, open });
  }
  private openArrivedPackets() {
    const arrived = this.packets.filter(packet => packet.arrivesAt <= this.time);
    if (!arrived.length) return;
    this.packets = this.packets.filter(packet => packet.arrivesAt > this.time);
    arrived.sort((a, b) => a.arrivesAt - b.arrivesAt);
    for (const packet of arrived) {
      packet.open();
    }
  }

  // ---------- Khu và máy khách ----------
  private zoneOf(mapId: MapId): Zone {
    const existing = this.zones.get(mapId);
    if (existing) return existing;
    const hooks = {
      onSnapshot: (seat: Seat, snapshot: Snapshot) => this.sendSnapshot(seat.key, snapshot),
      onLeaving: (seat: Seat, { map }: { map: MapId }) => this.movePlayer(seat, map),
    };
    const zone = new Zone(mapId, hooks, 5);
    this.zones.set(mapId, zone);
    return zone;
  }
  private playerAt(key: string) {
    return this.players.find(player => player.key === key)!;
  }
  private sendSnapshot(key: string, snapshot: Snapshot) {
    const { bot } = this.playerAt(key);
    const { netGame } = bot;
    const json = JSON.stringify(snapshot);
    this.send('xuống ' + key, () => {
      if (bot.netGame === netGame) {
        netGame.applySnapshot(JSON.parse(json));
      }
    });
  }
  private createClient(key: string, seat: Seat): NetGame {
    const character = structuredClone(seat.snapshots.fullCharacter());
    const netGame = new NetGame(character, seat.game.playerId, (firstSequence, packed, ticksLate) =>
      this.send('lên ' + key, () => {
        const player = this.playerAt(key);
        if (player.bot.netGame === netGame) {
          player.seat.receiveInputs(firstSequence, packed, ticksLate);
        }
      }),
    );
    return netGame;
  }
  private movePlayer(seat: Seat, mapId: MapId) {
    const player = this.playerAt(seat.key);
    const { partyId, character } = seat.game;
    const carried = seat.carriedState();
    player.zone.removeSeat(seat.key);
    player.zone = this.zoneOf(mapId);
    player.seat = player.zone.addSeat(seat.key, seat.characterId, character, carried);
    player.seat.game.partyId = partyId;
    player.bot.attachTo(this.createClient(seat.key, player.seat));
    player.seat.events.push(...seat.events);
  }
}

export const newCharacter = (name: string, classId: ClassId = 'kiem', seed = 1) =>
  createCharacter(name, classId, 'hoa', new Rng(seed));
