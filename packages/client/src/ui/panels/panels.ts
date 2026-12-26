import type { Ui } from '../ui';
import { AltarPanel } from './altar-panel';
import { BagPanel } from './bag-panel';
import { BountyPanel } from './bounty-panel';
import { FarmPanel } from './farm-panel';
import { ForgePanel } from './forge-panel';
import { FriendsPanel } from './friends-panel';
import { MapPanel } from './map-panel';
import type { Panel, PanelId } from './panel';
import { QuestsPanel } from './quests-panel';
import { SettingsPanel } from './settings-panel';
import { ShopPanel } from './shop-panel';
import { SkillsPanel } from './skills-panel';
import { StatsPanel } from './stats-panel';

/** Mỗi bảng một file. Thêm bảng mới: viết lớp kế thừa Panel, thêm mã vào PanelId rồi khai ở đây. */
export const createPanels = (ui: Ui) =>
  ({
    bag: new BagPanel(ui),
    stats: new StatsPanel(ui),
    skills: new SkillsPanel(ui),
    quests: new QuestsPanel(ui),
    map: new MapPanel(ui),
    forge: new ForgePanel(ui),
    shop: new ShopPanel(ui),
    board: new BountyPanel(ui),
    altar: new AltarPanel(ui),
    settings: new SettingsPanel(ui),
    friends: new FriendsPanel(ui),
    farm: new FarmPanel(ui),
  }) satisfies Record<PanelId, Panel>;
