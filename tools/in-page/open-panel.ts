import type { PanelId } from '../../packages/client/src/ui/panels/panel';
import { gameApp } from './game-window';

export const run = (panel: PanelId) => gameApp().ui.openPanel(panel);
